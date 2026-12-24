// ============================================================================
// 《方舟动物园》Ark Nova — 可插拔世界观主题与扩展包注册表 (Pack / Theme Registry)
// 支持共存切换：
//   1. 现代自然方舟版 (real_world) + 可选叠加《海洋世界与现代野化》扩展包 (marineExpansion)
//   2. 霍格沃茨魔法世界《神奇动物在哪里》全转换模式 (wizarding)
// ============================================================================

import {
  CONTINENTS,
  CATEGORIES,
  UNIVERSITIES,
  ACTION_DEFS,
  BUILDING_CATALOG,
  BUILDING_SHAPES,
  ZOO_MAPS,
  ANIMAL_CARDS,
  SPONSOR_CARDS,
  BASE_CONSERVATION_PROJECTS,
  DECK_CONSERVATION_PROJECTS,
  FINAL_SCORING_CARDS
} from './data.js';
import {
  MARINE_MAP_C,
  WIZARDING_MAPS,
  MAP_ID_ALIASES
} from './maps.js';

export { MARINE_MAP_C, WIZARDING_MAPS, MAP_ID_ALIASES };

// ============================================================================
// 一、《海洋世界与现代野化》真实世界扩展包数据 (Marine Worlds Expansion)
// ============================================================================

export const MARINE_EXTRA_CATEGORIES = {
  sea:  { id: 'sea',  name: '海洋生物', color: '#0284c7', bg: '#e0f2fe', icon: '🐋' },
  reef: { id: 'reef', name: '珊瑚礁',   color: '#ea580c', bg: '#ffedd5', icon: '🪸' }
};

export const MARINE_EXTRA_BUILDINGS = [
  {
    type: 'aquarium_small',
    name: '珊瑚礁水族馆',
    size: 2,
    cost: 4,
    reqLvl2: false,
    reqWaterAdj: 1,
    capacity: 2,
    icon: '🐠',
    desc: '限建1座(2格，需邻接水域💧)，共提供 2 格海水舱位容纳小型海洋/珊瑚礁生物！'
  },
  {
    type: 'aquarium_dome',
    name: '深海穹顶水族馆',
    size: 5,
    cost: 10,
    reqLvl2: true,
    reqWaterAdj: 1,
    capacity: 5,
    icon: '🐋',
    desc: '【需建造II级】限建1座(5格，需邻接水域💧)，共提供 5 格海水舱位容纳多只海洋生物！'
  }
];

export const MARINE_EXTRA_SHAPES = {
  aquarium_small: [[[0, 0], [1, 0]]],
  aquarium_dome:  [[[0, 0], [0, -1], [0, 1], [-1, 0], [-1, 1]]]
};

export const MARINE_ANIMALS = [
  {
    id: 'mar_501', type: 'animal', number: 501,
    name: '大白鲨', latin: 'Carcharodon carcharias',
    cost: 20, size: 4, seaSlots: 3, water: 2, rock: 0, wave: true,
    continent: 'australia', category: 'sea', extraTags: ['predator'],
    prereqTags: ['sea'], reqPartner: null, reqAnimLvl2: true,
    appeal: 9, conservation: 1, rep: 0,
    ability: { id: 'shark_attack', title: '深海掠食', desc: '从收藏夹声望触及范围内捕食弃置 1 张动物牌并补牌，立即获得 +2 💰 及该动物一半的基础魅力（向下取整，至少+1）！（海浪🌊）' },
    photoUrl: './assets/cards_marine/mar_501.jpg',
    palette: ['#0369a1', '#0f172a', '#e0f2fe']
  },
  {
    id: 'mar_502', type: 'animal', number: 502,
    name: '虎鲸', latin: 'Orcinus orca',
    cost: 24, size: 5, seaSlots: 4, water: 2, rock: 0, wave: true,
    continent: 'americas', category: 'sea', extraTags: ['predator'],
    prereqTags: ['sea'], reqPartner: null, reqAnimLvl2: true,
    appeal: 10, conservation: 1, rep: 1,
    ability: { id: 'shark_attack', title: '虎鲸围猎', desc: '从收藏夹声望触及范围内捕食弃置 1 张动物牌并补牌，立即获得 +2 💰 及该动物一半的基础魅力（向下取整，至少+1）！（海浪🌊）' },
    photoUrl: './assets/cards_marine/mar_502.jpg',
    palette: ['#0f172a', '#0284c7', '#f8fafc']
  },
  {
    id: 'mar_503', type: 'animal', number: 503,
    name: '宽吻海豚', latin: 'Tursiops truncatus',
    cost: 14, size: 3, seaSlots: 2, water: 1, rock: 0, wave: true,
    continent: 'europe', category: 'sea', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 1,
    ability: { id: 'multiplier', action: 'cards', title: '声呐共振 ×2', desc: '在你的【卡牌】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards_marine/mar_503.jpg',
    palette: ['#0ea5e9', '#0369a1', '#e0f2fe']
  },
  {
    id: 'mar_504', type: 'animal', number: 504,
    name: '绿海龟', latin: 'Chelonia mydas',
    cost: 12, size: 2, seaSlots: 2, water: 1, rock: 0, reef: true, wave: true,
    continent: 'australia', category: 'sea', extraTags: ['reptile', 'reef'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 1, rep: 0,
    reefEffect: { type: 'appeal', val: 1, label: '+1 魅力' },
    ability: { id: 'mark', title: '洄游信标', desc: '附带珊瑚礁共振(+1🎟️)；并在收藏夹 1 张动物牌上放置追踪标记：若其从 1 号位淘汰将直接免费飞入你手牌；若被他人拿走/打出你获 +2 💰！' },
    photoUrl: './assets/cards_marine/mar_504.jpg',
    palette: ['#0d9488', '#15803d', '#ccfbf1']
  },
  {
    id: 'mar_505', type: 'animal', number: 505,
    name: '双吻前口蝠鲼', latin: 'Mobula birostris',
    cost: 16, size: 3, seaSlots: 2, water: 1, rock: 0, reef: true,
    continent: 'asia', category: 'sea', extraTags: ['reef'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 1, rep: 0,
    reefEffect: { type: 'coins', val: 2, label: '+2 金币' },
    ability: { id: 'mark', title: '蝠鲼信标', desc: '附带珊瑚礁共振(+2💰)；并在收藏夹 1 张动物牌上放置追踪标记：若其从 1 号位淘汰将直接免费飞入你手牌；若被他人拿走/打出你获 +2 💰！' },
    photoUrl: './assets/cards_marine/mar_505.jpg',
    palette: ['#0369a1', '#0f172a', '#bae6fd']
  },
  {
    id: 'mar_506', type: 'animal', number: 506,
    name: '儒艮', latin: 'Dugong dugon',
    cost: 13, size: 3, seaSlots: 2, water: 1, rock: 0, flock: true,
    continent: 'asia', category: 'sea', extraTags: ['herbivore'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 1, rep: 0,
    ability: { id: 'sprint', val: 2, title: '海草漫游 2', desc: '从牌库抽 2 张牌，保留 1 张加入手牌。' },
    photoUrl: './assets/cards_marine/mar_506.jpg',
    palette: ['#0f766e', '#57534e', '#ccfbf1']
  },
  {
    id: 'mar_507', type: 'animal', number: 507,
    name: '眼斑小丑鱼群', latin: 'Amphiprion ocellaris',
    cost: 7, size: 1, seaSlots: 1, water: 1, rock: 0, reef: true, wave: true,
    continent: 'australia', category: 'sea', extraTags: ['reef'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    reefEffect: { type: 'coins', val: 2, label: '+2 金币' },
    ability: { id: 'venom', val: 1, title: '海葵毒刺 1', desc: '附带珊瑚礁共振(+2💰)；并对所有魅力 ≥ 5 且魅力领先于你的对手，在其最左侧 1 张行动卡上放置【毒液】标记（回合末未使用则损失 2 💰，单人局补偿 +2 💰）。' },
    photoUrl: './assets/cards_marine/mar_507.jpg',
    palette: ['#ea580c', '#0284c7', '#ffedd5']
  },
  {
    id: 'mar_508', type: 'animal', number: 508,
    name: '叶海龙', latin: 'Phycodurus eques',
    cost: 9, size: 1, seaSlots: 1, water: 1, rock: 0, reef: true,
    continent: 'australia', category: 'sea', extraTags: ['reef'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 1,
    reefEffect: { type: 'appeal', val: 1, label: '+1 魅力' },
    ability: { id: 'symbiosis', title: '生态共生', desc: '附带珊瑚礁共振(+1🎟️)；并选择你园区内已入驻的另 1 只带入场技能的动物，立即复制并再次触发其技能！' },
    photoUrl: './assets/cards_marine/mar_508.jpg',
    palette: ['#ca8a04', '#0d9488', '#fef9c3']
  },
  {
    id: 'mar_509', type: 'animal', number: 509,
    name: '大西洋海鹦', latin: 'Fratercula arctica',
    cost: 10, size: 2, aviarySlots: 1, seaSlots: 1, water: 1, rock: 1, wave: true,
    continent: 'europe', category: 'bird', extraTags: ['sea'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 1,
    ability: { id: 'pilfering', title: '海崖窃鱼', desc: '指定 1 名魅力≥5且在魅力或保护轨领先你的对手：由其选择支付给你 5 💰，或让你随机抽取其 1 张手牌（单人模式获得 5 💰）。' },
    photoUrl: './assets/cards_marine/mar_509.jpg',
    palette: ['#0f172a', '#ea580c', '#e0f2fe']
  },
  {
    id: 'mar_510', type: 'animal', number: 510,
    name: '北海灰海豹', latin: 'Halichoerus grypus',
    cost: 12, size: 3, seaSlots: 2, water: 1, rock: 0,
    continent: 'europe', category: 'sea', extraTags: ['predator'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 1,
    ability: { id: 'posturing', val: 1, title: '礁岸炫耀', desc: '立即在园区合法空位免费建造 1 座凉亭（+1 🎟️ 魅力）或报刊亭！' },
    photoUrl: './assets/cards_marine/mar_510.jpg',
    palette: ['#64748b', '#0369a1', '#e2e8f0']
  },
  {
    id: 'mar_511', type: 'animal', number: 511,
    name: '欧洲野牛', latin: 'Bison bonasus',
    cost: 15, size: 4, water: 0, rock: 0, flock: true,
    continent: 'europe', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 1, rep: 0,
    ability: { id: 'pack', val: 'europe', title: '欧洲野化复兴', desc: '你的动物园中每有 1 个欧洲标识（含本卡），额外获得 +1 🎟️ 魅力（最多+4）。' },
    photoUrl: './assets/cards_marine/mar_511.jpg',
    palette: ['#78350f', '#15803d', '#fef3c7']
  },
  {
    id: 'mar_512', type: 'animal', number: 512,
    name: '加州海獭', latin: 'Enhydra lutris',
    cost: 11, size: 2, seaSlots: 1, water: 1, rock: 0, wave: true,
    continent: 'americas', category: 'sea', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 1,
    ability: { id: 'multiplier', action: 'sponsors', title: '巧手双工 ×2', desc: '在你的【赞助商】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards_marine/mar_512.jpg',
    palette: ['#78350f', '#0284c7', '#fde68a']
  },
  {
    id: 'mar_513', type: 'animal', number: 513,
    name: '巨型太平洋章鱼', latin: 'Enteroctopus dofleini',
    cost: 14, size: 2, seaSlots: 2, water: 1, rock: 0, reef: true,
    continent: 'americas', category: 'sea', extraTags: ['reef'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 1,
    reefEffect: { type: 'draw', val: 1, label: '抽 1 张牌' },
    ability: { id: 'constriction', title: '巨腕缠绕', desc: '附带珊瑚礁共振(抽1牌)；并对所有魅力 ≥ 5 且在魅力轨或保护轨领先于你的对手，按领先轨数(1~2)在最右侧高槽位行动卡上放置【缠绕】标记（强度 -2，休息清空；单人局补偿 +2 💰）。' },
    photoUrl: './assets/cards_marine/mar_513.jpg',
    palette: ['#b91c1c', '#0369a1', '#fee2e2']
  },
  {
    id: 'mar_514', type: 'animal', number: 514,
    name: '蓝环章鱼', latin: 'Hapalochlaena lunulata',
    cost: 8, size: 1, seaSlots: 1, water: 1, rock: 0, reef: true,
    continent: 'australia', category: 'sea', extraTags: ['reef'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    reefEffect: { type: 'xtoken_or_coin', val: 2, label: '+2 金币' },
    ability: { id: 'venom', val: 2, title: '剧毒蓝环 2', desc: '附带珊瑚礁共振(+2💰)；并对所有魅力 ≥ 5 且魅力领先于你的对手，在其最左侧 2 张行动卡上放置【毒液】标记（回合末未使用则损失 2 💰，使用或休息时清空；单人局补偿 +2 💰）。' },
    photoUrl: './assets/cards_marine/mar_514.jpg',
    palette: ['#ca8a04', '#1d4ed8', '#fef08a']
  },
  {
    id: 'mar_515', type: 'animal', number: 515,
    name: '抹香鲸', latin: 'Physeter macrocephalus',
    cost: 25, size: 5, seaSlots: 4, water: 2, rock: 0,
    continent: 'africa', category: 'sea', extraTags: ['predator'],
    prereqTags: ['sea'], reqPartner: null, reqAnimLvl2: true,
    appeal: 10, conservation: 2, rep: 0,
    ability: { id: 'hypnosis', val: 3, title: '深渊声波 3', desc: '指定 1 名魅力≥5且魅力高于你的对手：借用其 1~3 号槽中的 1 张行动卡立即执行 1 次行动，并将其该行动卡滑回 1 号位（单人模式补偿 +2 ✖️ 标记）。' },
    photoUrl: './assets/cards_marine/mar_515.jpg',
    palette: ['#1e293b', '#0369a1', '#bae6fd']
  },
  {
    id: 'mar_516', type: 'animal', number: 516,
    name: '海洋翻车鱼', latin: 'Mola mola',
    cost: 12, size: 2, seaSlots: 2, water: 1, rock: 0, wave: true,
    continent: 'europe', category: 'sea', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 0,
    ability: { id: 'symbiosis', title: '远洋共生', desc: '选择你园区内已入驻的另 1 只带入场技能的动物，立即复制并再次触发其技能！' },
    photoUrl: './assets/cards_marine/mar_516.jpg',
    palette: ['#475569', '#0ea5e9', '#f1f5f9']
  },
  {
    id: 'mar_517', type: 'animal', number: 517,
    name: '地中海僧海豹', latin: 'Monachus monachus',
    cost: 14, size: 3, seaSlots: 2, water: 1, rock: 1,
    continent: 'europe', category: 'sea', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 1, rep: 1,
    ability: { id: 'snapping', val: 1, title: '海洞截胡 1', desc: '无视声望范围限制，立即从中央收藏夹任意 1~6 号槽位免费拿取 1 张牌加入手牌。' },
    photoUrl: './assets/cards_marine/mar_517.jpg',
    palette: ['#57534e', '#0284c7', '#e0f2fe']
  },
  {
    id: 'mar_518', type: 'animal', number: 518,
    name: '日本高脚蟹', latin: 'Macrocheira kaempferi',
    cost: 10, size: 2, seaSlots: 1, water: 1, rock: 0, reef: true,
    continent: 'asia', category: 'sea', extraTags: ['reef'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 0,
    reefEffect: { type: 'appeal', val: 1, label: '+1 魅力' },
    ability: { id: 'constriction', title: '深海钳锁', desc: '附带珊瑚礁共振(+1🎟️)；并对所有魅力 ≥ 5 且在魅力轨或保护轨领先于你的对手，按领先轨数(1~2)在最右侧高槽位行动卡上放置【缠绕】标记（强度 -2，休息清空；单人局补偿 +2 💰）。' },
    photoUrl: './assets/cards_marine/mar_518.jpg',
    palette: ['#dc2626', '#0369a1', '#fee2e2']
  }
];

export const MARINE_SPONSORS = [
  {
    id: 'msp_251', type: 'sponsor', number: 251, wave: true,
    name: '深海科考船', en: 'Research Vessel', level: 4,
    tags: ['sea', 'science'], prereqTags: [],
    appeal: 1, conservation: 1, rep: 1,
    incomeText: '被动：每当你打出海洋生物🐋时，获得 +2 💰 与 +1 🎟️ 魅力！',
    effectText: '提供海洋🐋与科研🔬标识各 1 个，立即获得 +1 🛡️、+1 🎟️、+1 📖。',
    passive: 'sea_research_boost',
    photoUrl: './assets/cards_marine/msp_251.jpg',
    palette: ['#0369a1', '#0f172a', '#e0f2fe']
  },
  {
    id: 'msp_252', type: 'sponsor', number: 252,
    name: '珊瑚礁人工育苗站', en: 'Coral Reef Nursery', level: 3,
    tags: ['reef', 'sea'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '每次休息阶段：你每有 1 个珊瑚礁标识，额外获得 +1 💰（保底 +2💰）。',
    effectText: '提供珊瑚礁🪸与海洋🐋标识各 1 个，立即获得 +2 🎟️ 与 +1 📖。',
    passive: 'reef_income',
    incomeCoins: 2,
    photoUrl: './assets/cards_marine/msp_252.jpg',
    palette: ['#ea580c', '#0284c7', '#ffedd5']
  },
  {
    id: 'msp_253', type: 'sponsor', number: 253,
    name: 'AI 红外生态监测网', en: 'AI Wildlife Telemetry', level: 3,
    tags: ['science'], prereqTags: [],
    appeal: 0, conservation: 1, rep: 1,
    incomeText: '每次休息阶段：免费从牌库抽 1 张牌并获得 +2 💰。',
    effectText: '提供 1 个科研标识 🔬，立即获得 +1 🛡️ 保护点与 +1 📖 声望。',
    incomeCoins: 2, incomeDraw: 1,
    photoUrl: './assets/cards_marine/msp_253.jpg',
    palette: ['#0f766e', '#1e293b', '#ccfbf1']
  },
  {
    id: 'msp_254', type: 'sponsor', number: 254,
    name: '全球野生动物基因库', en: 'Global Wildlife Biobank', level: 5,
    tags: ['science', 'europe'], prereqTags: ['science'],
    appeal: 0, conservation: 2, rep: 1,
    incomeText: '终局时：若你拥有 ≥ 4 个科研标识，额外获得 +2 🛡️ 保护点数！',
    effectText: '提供科研🔬与欧洲🏛️标识，立即获得 +2 🛡️ 保护点数与 +1 📖 声望！',
    endGameCheck: { tag: 'science', count: 4, conservation: 2 },
    photoUrl: './assets/cards_marine/msp_254.jpg',
    palette: ['#1d4ed8', '#334155', '#dbeafe']
  },
  {
    id: 'msp_255', type: 'sponsor', number: 255, wave: true,
    name: '海洋塑料拦截舰队', en: 'Ocean Cleanup Fleet', level: 3,
    tags: ['water', 'sea'], prereqTags: [],
    appeal: 2, conservation: 1, rep: 0,
    incomeText: '每次休息阶段：获得 +3 💰 环保基金补贴。',
    effectText: '提供水域💧与海洋🐋标识，立即获得 +1 🛡️ 保护点与 +2 🎟️ 魅力。',
    incomeCoins: 3,
    photoUrl: './assets/cards_marine/msp_255.jpg',
    palette: ['#0284c7', '#0f766e', '#e0f2fe']
  },
  {
    id: 'msp_256', type: 'sponsor', number: 256,
    name: '国家公园野化走廊', en: 'Wildlife Overpass', level: 4,
    tags: ['europe', 'herbivore'], prereqTags: [],
    appeal: 2, conservation: 1, rep: 0,
    incomeText: '被动：每当你建造围栏时费用减免 -2 💰（与地质工程队可叠加）！',
    effectText: '提供欧洲🏛️与食草🌿标识，立即获得 +1 🛡️ 保护点与 +2 🎟️ 魅力。',
    passive: 'build_discount_2',
    photoUrl: './assets/cards_marine/msp_256.jpg',
    palette: ['#15803d', '#1e40af', '#dcfce7']
  },
  {
    id: 'msp_257', type: 'sponsor', number: 257,
    name: '自然纪录片制片厂', en: 'Documentary Studio', level: 2,
    tags: [], prereqTags: [],
    appeal: 2, conservation: 0, rep: 2,
    incomeText: '每次休息阶段：获得 +2 💰 版权收益。',
    effectText: '立即获得 +2 🎟️ 魅力与 +2 📖 声望！',
    incomeCoins: 2,
    photoUrl: './assets/cards_marine/msp_257.jpg',
    palette: ['#b45309', '#1e293b', '#fef3c7']
  },
  {
    id: 'msp_258', type: 'sponsor', number: 258,
    name: '极地冰芯气象站', en: 'Polar Ice Station', level: 4,
    tags: ['science', 'water'], prereqTags: [],
    appeal: 1, conservation: 1, rep: 1,
    incomeText: '每次休息阶段：获得 +3 💰 与 +1 📖 声望。',
    effectText: '立即获得 +1 🛡️ 保护点、+1 🎟️ 魅力与 +1 ✖️ 标记。',
    immediateXTokens: 1,
    incomeCoins: 3, incomeRep: 1,
    photoUrl: './assets/cards_marine/msp_258.jpg',
    palette: ['#0284c7', '#e2e8f0', '#f8fafc']
  },
  {
    id: 'msp_259', type: 'sponsor', number: 259,
    name: '海岸红树林湿地署', en: 'Mangrove Sanctuary', level: 2,
    tags: ['water', 'asia'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 0,
    incomeText: '每次休息阶段：获得 +3 💰 生态旅游门票。',
    effectText: '提供水域💧与亚洲🎋标识，立即获得 +2 🎟️ 与 +3 💰。',
    immediateCoins: 3, incomeCoins: 3,
    photoUrl: './assets/cards_marine/msp_259.jpg',
    palette: ['#047857', '#0284c7', '#d1fae5']
  },
  {
    id: 'msp_260', type: 'sponsor', number: 260, wave: true,
    name: '生态观鲸帆船协会', en: 'Eco Whale Watching', level: 3,
    tags: ['sea', 'australia'], prereqTags: [],
    appeal: 3, conservation: 0, rep: 1,
    incomeText: '每次休息阶段：获得 +3 💰 观鲸航线收益。',
    effectText: '提供海洋🐋与大洋洲🦘标识，立即获得 +3 🎟️ 魅力与 +1 📖 声望。',
    incomeCoins: 3,
    photoUrl: './assets/cards_marine/msp_260.jpg',
    palette: ['#0369a1', '#c2410c', '#e0f2fe']
  }
];

export const MARINE_BASE_PROJECT = {
  id: 'mprj_base_sea',
  type: 'project',
  isBase: true,
  number: 106,
  name: '世界大洋生态保护',
  desc: '你的动物园中海洋生物 🐋 标识总数达标。',
  checkMode: 'tag_count',
  targetTag: 'sea',
  icon: '🐋',
  tiers: [
    { id: 't3', need: 5, label: '5个海洋', conservation: 5 },
    { id: 't2', need: 4, label: '4个海洋', conservation: 4 },
    { id: 't1', need: 2, label: '2个海洋', conservation: 2 }
  ],
  photoUrl: './assets/cards_marine/mprj_base_sea.jpg',
  palette: ['#0369a1', '#e0f2fe']
};

export const MARINE_PROJECTS = [
  {
    id: 'mprj_151', type: 'project', number: 151,
    name: '全球珊瑚礁修复计划',
    desc: '统计你拥有的珊瑚礁 🪸 标识总数。',
    checkMode: 'tag_count', targetTag: 'reef', icon: '🪸',
    tiers: [
      { id: 't3', need: 4, label: '4个珊瑚', conservation: 5 },
      { id: 't2', need: 3, label: '3个珊瑚', conservation: 4 },
      { id: 't1', need: 2, label: '2个珊瑚', conservation: 2 }
    ],
    photoUrl: './assets/cards_marine/mprj_151.jpg',
    palette: ['#ea580c', '#ffedd5']
  },
  {
    id: 'mprj_152', type: 'project', number: 152,
    name: '深海科考与海洋繁育',
    desc: '统计你拥有的海洋生物 🐋 与科研 🔬 标识合计数量。',
    checkMode: 'dual_tag_sum', targetTags: ['sea', 'science'], icon: '🐋',
    tiers: [
      { id: 't3', need: 5, label: '5个海/科', conservation: 5 },
      { id: 't2', need: 4, label: '4个海/科', conservation: 4 },
      { id: 't1', need: 2, label: '2个海/科', conservation: 2 }
    ],
    photoUrl: './assets/cards_marine/mprj_152.jpg',
    palette: ['#0284c7', '#e0f2fe']
  },
  {
    id: 'mprj_153', type: 'project', number: 153,
    name: '欧洲自然生态野化放归',
    desc: '放归园区内 1 只欧洲 🏛️ 动物：腾空其围栏复用、倒扣该动物基础魅力并移入弃牌堆，额外 +1 📖 声望。',
    checkMode: 'release_animal', targetTag: 'europe', icon: '🏛️',
    tiers: [
      { id: 't3', minSize: 4, maxSize: 5, need: '4-5格', label: '放归 4~5格', conservation: 5, rep: 1 },
      { id: 't2', minSize: 3, maxSize: 3, need: '3格',   label: '放归 3格',   conservation: 4, rep: 1 },
      { id: 't1', minSize: 1, maxSize: 2, need: '1-2格', label: '放归 1~2格', conservation: 3, rep: 1 }
    ],
    photoUrl: './assets/cards_marine/mprj_153.jpg',
    palette: ['#1d4ed8', '#dbeafe']
  },
  {
    id: 'mprj_154', type: 'project', number: 154,
    name: '远洋与潮汐物种放归',
    desc: '放归园区内 1 只海洋 🐋 或水栖 💧 动物：腾空围栏/水族舱、倒扣基础魅力并移入弃牌堆，额外 +1 📖 声望。',
    checkMode: 'release_animal', targetTags: ['sea', 'water'], icon: '💧',
    tiers: [
      { id: 't3', minSize: 4, maxSize: 5, need: '4-5格', label: '放归 4~5格/舱', conservation: 5, rep: 1 },
      { id: 't2', minSize: 3, maxSize: 3, need: '3格',   label: '放归 3格/舱',   conservation: 4, rep: 1 },
      { id: 't1', minSize: 1, maxSize: 2, need: '1-2格', label: '放归 1~2格/舱', conservation: 3, rep: 1 }
    ],
    photoUrl: './assets/cards_marine/mprj_154.jpg',
    palette: ['#0f766e', '#ccfbf1']
  },
  {
    id: 'mprj_155', type: 'project', number: 155,
    name: '跨洋海洋生物繁育计划',
    desc: '跨洲合作繁育：拥有对应大洲合作动物园 + 至少 2 个海洋生物 🐋 标识即可认领该档位，获得 +2 🛡️ 保护点与 +1 📖 声望。',
    checkMode: 'breeding_program', targetTag: 'sea', icon: '🐋',
    tiers: [
      { id: 't3', partnerReq: 'australia', tagReq: 'sea', tagNeed: 2, need: '澳盟+2海', label: '大洋洲合作园+2海洋', conservation: 2, rep: 1 },
      { id: 't2', partnerReq: 'europe',    tagReq: 'sea', tagNeed: 2, need: '欧盟+2海', label: '欧洲合作园+2海洋',   conservation: 2, rep: 1 },
      { id: 't1', partnerReq: 'americas',  tagReq: 'sea', tagNeed: 2, need: '美盟+2海', label: '美洲合作园+2海洋',   conservation: 2, rep: 1 }
    ],
    photoUrl: './assets/cards_marine/mar_505.jpg',
    palette: ['#0284c7', '#e0f2fe']
  }
];

// ============================================================================
// 二、霍格沃茨魔法世界《神奇动物在哪里》全转换主题包 (Wizarding World Mode)
// ============================================================================

export const WIZARDING_CONTINENTS = {
  europe:    { id: 'europe',    name: '霍格沃茨', en: 'Hogwarts',    color: '#9f1239', bg: '#ffe4e6', icon: '🏰', short: '霍' },
  africa:    { id: 'africa',    name: '布斯巴顿', en: 'Beauxbatons', color: '#2563eb', bg: '#dbeafe', icon: '⚜️', short: '布' },
  americas:  { id: 'americas',  name: '伊法魔尼', en: 'Ilvermorny',  color: '#047857', bg: '#d1fae5', icon: '⚡', short: '伊' },
  asia:      { id: 'asia',      name: '魔法所',   en: 'Mahoutokoro', color: '#7e22ce', bg: '#f3e8ff', icon: '🌸', short: '魔' },
  australia: { id: 'australia', name: '德姆斯特朗', en: 'Durmstrang', color: '#b45309', bg: '#fef3c7', icon: '🔥', short: '德' }
};

export const WIZARDING_CATEGORIES = {
  predator:  { id: 'predator',  name: '火龙猛兽', color: '#991b1b', bg: '#fee2e2', icon: '🐉' },
  herbivore: { id: 'herbivore', name: '森林灵兽', color: '#166534', bg: '#dcfce7', icon: '🦄' },
  bird:      { id: 'bird',      name: '飞翼奇禽', color: '#0369a1', bg: '#e0f2fe', icon: '🦅' },
  reptile:   { id: 'reptile',   name: '龙裔蛇怪', color: '#3f6212', bg: '#ecfccb', icon: '🐍' },
  primate:   { id: 'primate',   name: '秘境智兽', color: '#92400e', bg: '#fef3c7', icon: '🐒' },
  bear:      { id: 'bear',      name: '重甲巨兽', color: '#5c2d0c', bg: '#f5ebe0', icon: '🦏' },
  petting:   { id: 'petting',   name: '海格萌兽', color: '#9d174d', bg: '#fce7f3', icon: '🐾' },
  science:   { id: 'science',   name: '魔研咒文', color: '#6d28d9', bg: '#f3e8ff', icon: '✨' },
  water:     { id: 'water',     name: '黑湖水栖', color: '#0284c7', bg: '#e0f2fe', icon: '💧' },
  rock:      { id: 'rock',      name: '高地岩崖', color: '#57534e', bg: '#e7e5e4', icon: '🪨' }
};

export const WIZARDING_UNIVERSITIES = [
  {
    id: 'uni_rep_sci',
    name: '神奇动物管理司',
    short: '动物司',
    sub: '+1部望/+1魔研',
    desc: '立即获得 +1 魔法部声望与 +1 魔研标识',
    rep: 1,
    tags: ['science'],
    handLimit: 0,
    color: '#0f766e'
  },
  {
    id: 'uni_rep2',
    name: '神秘事务司',
    short: '事务司',
    sub: '+2部望',
    desc: '立即获得 +2 魔法部声望',
    rep: 2,
    tags: [],
    handLimit: 0,
    color: '#1d4ed8'
  },
  {
    id: 'uni_hand_sci',
    name: '圣芒戈医疗翼',
    short: '圣芒戈',
    sub: '5手/+2魔研',
    desc: '黄油啤酒休息时手牌上限提升至 5 张，并获得 +2 魔研标识',
    rep: 0,
    tags: ['science', 'science'],
    handLimit: 5,
    color: '#7e22ce'
  }
];

export const WIZARDING_ACTION_DEFS = {
  cards: {
    id: 'cards', name: '典籍', en: 'TOMES', icon: '📖', accent: '#0284c7',
    lvl1Art: './assets/actions/wact_cards_l1.jpg',
    lvl2Art: './assets/actions/wact_cards_l2.jpg',
    lvl1Desc: '推进黄油啤酒 2 格。依强度 X 从奇兽牌库抽牌并弃牌；强度 5 可直接从奇兽名录拿取 1 张牌。',
    lvl2Desc: '推进黄油啤酒 2 格。强度 3+ 可无视部望直接从奇兽名录截胡 1 张牌；抓牌数 +1，且可在部望范围内自选奇兽名录卡牌混合抓牌！部望上限解锁至 15。',
    upgradeBadges: ['部望上限解锁至 15', '名录混合自选抓牌', '强度 3+ 直接截胡']
  },
  build: {
    id: 'build', name: '施法建造', en: 'CONJURE', icon: '🏗️', accent: '#b45309',
    lvl1Art: './assets/actions/wact_build_l1.jpg',
    lvl2Art: './assets/actions/wact_build_l2.jpg',
    lvl1Desc: '支付 2 加隆/格，施展无痕伸展咒建造 1 座尺寸 ≤ X 的魔法生态箱、海格萌兽场、霍格莫德小铺或魔法凉亭。',
    lvl2Desc: '可建造多座不同魔法建筑（总尺寸 ≤ X），解锁雷鸟玻璃穹顶(5格)、火龙岩窟(5格)与禁林高危保护区！',
    upgradeBadges: ['单次可建多座魔法建筑', '解锁雷鸟穹顶与火龙岩窟', '解锁禁林 II 级特区']
  },
  animals: {
    id: 'animals', name: '奇兽', en: 'BEASTS', icon: '🐾', accent: '#ca8a04',
    lvl1Art: './assets/actions/wact_animals_l1.jpg',
    lvl2Art: './assets/actions/wact_animals_l2.jpg',
    lvl1Desc: '安置手牌神奇动物入驻空生态箱（强度 2~4 安置 1 只；强度 5 安置至多 2 只）。',
    lvl2Desc: '强度 5 可安置 2 只并额外获得 +1 部望；可直接从奇兽名录声望范围内召唤奇兽！',
    upgradeBadges: ['解锁 II 级高危奇兽卡', '可从奇兽名录直接召唤', '强度 5 额外 +1 部望']
  },
  association: {
    id: 'association', name: '魔法部', en: 'MINISTRY', icon: '🤝', accent: '#0f766e',
    lvl1Art: './assets/actions/wact_association_l1.jpg',
    lvl2Art: './assets/actions/wact_association_l2.jpg',
    lvl1Desc: '派遣部员执行强度 ≤ X 的魔法部任务：2(+2部望) / 3(五大魔法学院结盟) / 4(魔法研究机构) / 5(支持神奇动物保育计划)。',
    lvl2Desc: '可直接从手牌打出并支持魔法保育计划，且每次行动后若加隆充足可弹出古灵阁捐款选择，换取 +1 保育评级并解锁 1 项版图每轮/即时奖励！',
    upgradeBadges: ['手牌直出魔法保育计划', '每次行动可向古灵阁捐款 +1 保育']
  },
  sponsors: {
    id: 'sponsors', name: '支援机构', en: 'PATRONS', icon: '🏛️', accent: '#1d4ed8',
    lvl1Art: './assets/actions/wact_sponsors_l1.jpg',
    lvl2Art: './assets/actions/wact_sponsors_l2.jpg',
    lvl1Desc: '打出 1 张等级 ≤ X 的魔法支援机构卡；或改为推进黄油啤酒 X 格并筹集 X 加隆。',
    lvl2Desc: '可从手牌或名录打出等级 ≤ X+1 的支援机构；或推进黄油啤酒 X 格筹集 2X 加隆！',
    upgradeBadges: ['等级上限 X+1 且可出多张', '可从奇兽名录直接打出', '黄油啤酒筹款翻倍 (2X)']
  }
};

export const WIZARDING_BUILDINGS = [
  { type: 'enc_1',         name: 'X/XX 小生态箱',  size: 1, cost: 2,  reqLvl2: false, capacity: 1, icon: '🟩', desc: '可容纳 X/XX 级小型奇兽（1格）' },
  { type: 'enc_2',         name: 'XX 魔力栖息箱',  size: 2, cost: 4,  reqLvl2: false, capacity: 1, icon: '🌿', desc: '可容纳尺寸需求 ≤ 2 的神奇动物' },
  { type: 'enc_3',         name: 'XXX 标准生态箱', size: 3, cost: 6,  reqLvl2: false, capacity: 1, icon: '🌳', desc: '可容纳尺寸需求 ≤ 3 的神奇动物（按 R 旋转）' },
  { type: 'enc_4',         name: 'XXXX 禁林秘境',  size: 4, cost: 8,  reqLvl2: false, capacity: 1, icon: '🏞️', desc: '可容纳 XXXX 级大型奇兽' },
  { type: 'enc_5',         name: 'XXXXX 巨龙圣域', size: 5, cost: 10, reqLvl2: false, capacity: 1, icon: '⛰️', desc: '可容纳 XXXXX 级顶级火龙与传说奇兽' },
  { type: 'petting_zoo',   name: '海格萌兽小屋',   size: 3, cost: 6,  reqLvl2: false, capacity: 3, icon: '🐐', desc: '限建1座(3格)，最多共同收容 3 只温顺海格萌兽！' },
  { type: 'kiosk',         name: '霍格莫德小铺',   size: 1, cost: 2,  reqLvl2: false, capacity: 0, icon: '🏪', desc: '每次黄油啤酒休息，相邻每座已入驻生态箱/场馆产出 +1 加隆（不可紧邻其它小铺）' },
  { type: 'pavilion',      name: '魔法灯笼凉亭',   size: 1, cost: 2,  reqLvl2: false, capacity: 0, icon: '🏛️', desc: '建成时立即获得 +1 奇观度' },
  { type: 'reptile_house', name: '黑曜火龙岩窟',   size: 5, cost: 10, reqLvl2: true,  capacity: 5, icon: '🐉', desc: '【需施法建造II】限建1座(5格)，共提供 5 格魔力岩窟舱位容纳多只龙裔蛇怪！' },
  { type: 'aviary',        name: '雷鸟玻璃穹顶',   size: 5, cost: 10, reqLvl2: true,  capacity: 5, icon: '🦅', desc: '【需施法建造II】限建1座(5格)，共提供 5 格高空穹顶舱位容纳多只飞翼奇禽！' }
];

// WIZARDING_MAPS 已迁移至 js/maps.js（1:1 对应官方 Maps A/0/1~14 共 16 张霍格沃茨专属不规则轮廓版图）

export const WIZARDING_BEASTS = [
  {
    id: 'wiz_601', type: 'animal', number: 601, dangerRating: 'XXX',
    name: '嗅嗅', latin: 'Niffler · XXX',
    cost: 10, size: 2, water: 0, rock: 0,
    continent: 'europe', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 0,
    ability: { id: 'pilfering', title: '闪耀窃宝', desc: '指定 1 名奇观度≥5且在奇观或保育轨领先你的对手：由其选择支付给你 5 加隆，或让你随机抽取其 1 张手牌（单人模式获得 5 加隆）。' },
    photoUrl: './assets/cards_wizarding/wiz_601.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_601.webp',
    animFrames: 4,
    animStyle: 'gold',
    palette: ['#1e293b', '#ca8a04', '#fef3c7']
  },
  {
    id: 'wiz_602', type: 'animal', number: 602, dangerRating: 'XX',
    name: '护树罗锅', latin: 'Bowtruckle · XX',
    cost: 7, size: 1, water: 0, rock: 0,
    continent: 'europe', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    ability: { id: 'multiplier', action: 'build', title: '护树巧工 ×2', desc: '在你的【营建生态箱】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards_wizarding/wiz_602.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_602.webp',
    animFrames: 3,
    animStyle: 'emerald',
    palette: ['#15803d', '#4d7c0f', '#dcfce7']
  },
  {
    id: 'wiz_603', type: 'animal', number: 603, dangerRating: 'XX',
    name: '蒲绒绒', latin: 'Puffskein · XX',
    cost: 6, size: 0, reqPettingZoo: true, water: 0, rock: 0,
    continent: null, category: 'petting', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 0, conservation: 0, rep: 0,
    ability: { id: 'petting_bonus', val: 3, title: '温顺毛球', desc: '你的保护区中每有 1 只海格萌兽（含本卡），立即获得 +3 奇观度！' },
    photoUrl: './assets/cards_wizarding/wiz_603.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_603.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#d97706', '#9d174d', '#fef3c7']
  },
  {
    id: 'wiz_604', type: 'animal', number: 604, dangerRating: 'XX',
    name: '月痴兽', latin: 'Mooncalf · XX',
    cost: 10, size: 2, water: 0, rock: 0, flock: true,
    continent: 'europe', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'sprint', val: 2, title: '满月之舞 2', desc: '从奇兽牌库抽 2 张牌，保留 1 张加入手牌。' },
    photoUrl: './assets/cards_wizarding/wiz_604.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_604.webp',
    animFrames: 3,
    animStyle: 'moon',
    palette: ['#64748b', '#1e3a8a', '#e2e8f0']
  },
  {
    id: 'wiz_605', type: 'animal', number: 605, dangerRating: 'XXX',
    name: '鹰头马身有翼兽', latin: 'Hippogriff · XXX',
    cost: 15, size: 3, aviarySlots: 2, water: 0, rock: 0,
    continent: 'europe', category: 'bird', extraTags: ['herbivore'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 1, rep: 1,
    ability: { id: 'snapping', val: 1, title: '疾翼截胡 1', desc: '无视声望范围限制，立即从中央收藏夹任意 1~6 号槽位免费拿取 1 张牌加入手牌。' },
    photoUrl: './assets/cards_wizarding/wiz_605.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_605.webp',
    animFrames: 3,
    animStyle: 'moon',
    palette: ['#64748b', '#0369a1', '#f1f5f9']
  },
  {
    id: 'wiz_606', type: 'animal', number: 606, dangerRating: 'XXXX',
    name: '夜骐', latin: 'Thestral · XXXX',
    cost: 15, size: 3, aviarySlots: 2, water: 0, rock: 0,
    continent: 'europe', category: 'bird', extraTags: [],
    prereqTags: ['science'], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 1, rep: 0,
    ability: { id: 'scavenging', val: 4, title: '冥翼寻回 4', desc: '从弃牌堆随机检视最多 4 张牌，任选其中 1 张捞回手牌。' },
    photoUrl: './assets/cards_wizarding/wiz_606.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_606.webp',
    animFrames: 3,
    animStyle: 'arcane',
    palette: ['#18181b', '#312e81', '#cbd5e1']
  },
  {
    id: 'wiz_607', type: 'animal', number: 607, dangerRating: 'XXXX',
    name: '独角兽', latin: 'Unicorn · XXXX',
    cost: 19, size: 4, water: 0, rock: 0, flock: true,
    continent: 'africa', category: 'herbivore', extraTags: [],
    prereqTags: ['herbivore'], reqPartner: null, reqAnimLvl2: false,
    appeal: 7, conservation: 2, rep: 1,
    ability: { id: 'flock', title: '群居圣林', desc: '若保护区内已有至少 1 只已入驻标准生态箱且尺寸 ≥ 本卡所需空间的森林灵兽，本卡可 0 新占地免费合住进同一生态箱！' },
    photoUrl: './assets/cards_wizarding/wiz_607.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_607.webp',
    animFrames: 4,
    animStyle: 'moon',
    palette: ['#f8fafc', '#047857', '#fef3c7']
  },
  {
    id: 'wiz_608', type: 'animal', number: 608, dangerRating: 'XXXX',
    name: '凤凰福克斯', latin: 'Phoenix · XXXX',
    cost: 21, size: 3, aviarySlots: 2, water: 0, rock: 0,
    continent: 'europe', category: 'bird', extraTags: [],
    prereqTags: ['science'], reqPartner: 'europe', reqAnimLvl2: false,
    appeal: 8, conservation: 2, rep: 1,
    ability: { id: 'phoenix_rebirth', val: 1, title: '浴火重生', desc: '将你当前处于 1 号槽位的行动卡直接推升至 5 号巅峰满蓄位！' },
    photoUrl: './assets/cards_wizarding/wiz_608.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_608.webp',
    animFrames: 4,
    animStyle: 'fire',
    palette: ['#dc2626', '#eab308', '#fef08a']
  },
  {
    id: 'wiz_609', type: 'animal', number: 609, dangerRating: 'XXXX',
    name: '雷鸟', latin: 'Thunderbird · XXXX',
    cost: 18, size: 4, aviarySlots: 3, water: 0, rock: 1,
    continent: 'americas', category: 'bird', extraTags: ['predator'],
    prereqTags: ['bird'], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 1, rep: 1,
    ability: { id: 'extra_action', action: 'choose', title: '唤雷果敢', desc: '本次照料奇兽行动结束后，本回合立即免费额外执行 1 次任意咒语行动卡！' },
    photoUrl: './assets/cards_wizarding/wiz_609.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_609.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#ca8a04', '#1d4ed8', '#fef9c3']
  },
  {
    id: 'wiz_610', type: 'animal', number: 610, dangerRating: 'XXXX',
    name: '隐形兽', latin: 'Demiguise · XXXX',
    cost: 13, size: 2, water: 0, rock: 0,
    continent: 'asia', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 1, rep: 1,
    ability: { id: 'multiplier', action: 'cards', title: '预视重演 ×2', desc: '在你的【魔典卡牌】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards_wizarding/wiz_610.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_610.webp',
    animFrames: 3,
    animStyle: 'moon',
    palette: ['#94a3b8', '#15803d', '#f8fafc']
  },
  {
    id: 'wiz_611', type: 'animal', number: 611, dangerRating: 'XXXX',
    name: '鸟蛇', latin: 'Occamy · XXXX',
    cost: 14, size: 3, reptileSlots: 2, aviarySlots: 2, occamyFlex: true, water: 0, rock: 0,
    continent: 'asia', category: 'reptile', extraTags: ['bird'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 1,
    ability: { id: 'constriction', title: '银翼盘绕', desc: '可自由伸缩入驻任意 ≥2 格空箱！对所有奇观度 ≥ 5 且在奇观或保育轨领先于你的对手，按领先轨数(1~2)在最右侧高槽位行动卡放置【缠绕】标记（强度 -2，休息清空；单人局补偿 +2 加隆）。' },
    photoUrl: './assets/cards_wizarding/wiz_611.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_611.webp',
    animFrames: 3,
    animStyle: 'arcane',
    palette: ['#0284c7', '#7e22ce', '#e0f2fe']
  },
  {
    id: 'wiz_612', type: 'animal', number: 612, dangerRating: 'XXXX',
    name: '毒角兽', latin: 'Erumpent · XXXX',
    cost: 16, size: 4, water: 0, rock: 1,
    continent: 'africa', category: 'bear', extraTags: ['herbivore'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 7, conservation: 0, rep: 0,
    ability: { id: 'resistance', val: 2, title: '爆裂坚韧', desc: '从终局计分卡牌堆顶抽 2 张终局卡，任选保留 1 张加入你的终局目标（终局可同时结算你保留的全部终局卡）！' },
    photoUrl: './assets/cards_wizarding/wiz_612.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_612.webp',
    animFrames: 3,
    animStyle: 'magma',
    palette: ['#57534e', '#ea580c', '#fed7aa']
  },
  {
    id: 'wiz_613', type: 'animal', number: 613, dangerRating: 'XXXX',
    name: '蜷翼魔', latin: 'Swooping Evil · XXXX',
    cost: 12, size: 2, reptileSlots: 1, aviarySlots: 1, water: 0, rock: 0,
    continent: 'americas', category: 'reptile', extraTags: ['predator'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 0,
    ability: { id: 'venom', val: 1, title: '忘忧魔毒 1', desc: '对所有奇观度 ≥ 5 且奇观度领先于你的对手，在其最左侧 1 张行动卡上放置【毒液】标记（回合末未使用则损失 2 加隆，使用或休息时清空；单人局补偿 +2 加隆）。' },
    photoUrl: './assets/cards_wizarding/wiz_613.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_613.webp',
    animFrames: 3,
    animStyle: 'emerald',
    palette: ['#0ea5e9', '#10b981', '#e0f2fe']
  },
  {
    id: 'wiz_614', type: 'animal', number: 614, dangerRating: 'XXXXX',
    name: '驺吾', latin: 'Zouwu · XXXXX',
    cost: 22, size: 5, water: 0, rock: 1,
    continent: 'asia', category: 'predator', extraTags: [],
    prereqTags: ['predator'], reqPartner: null, reqAnimLvl2: true,
    appeal: 10, conservation: 1, rep: 1,
    ability: { id: 'clever', val: 1, title: '日行千里', desc: '选择你的任意 1 张咒语行动卡滑移至 1 号槽位！' },
    photoUrl: './assets/cards_wizarding/wiz_614.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_614.webp',
    animFrames: 3,
    animStyle: 'fire',
    palette: ['#dc2626', '#ca8a04', '#fef3c7']
  },
  {
    id: 'wiz_615', type: 'animal', number: 615, dangerRating: 'XXXXX',
    name: '匈牙利树蜂', latin: 'Hungarian Horntail · XXXXX',
    cost: 25, size: 5, reptileSlots: 4, water: 0, rock: 2,
    continent: 'australia', category: 'predator', extraTags: ['reptile'],
    prereqTags: ['predator'], reqPartner: null, reqAnimLvl2: true,
    appeal: 11, conservation: 1, rep: 1,
    ability: { id: 'extra_action', action: 'choose', title: '巨龙果敢', desc: '本次照料奇兽行动结束后，本回合立即免费额外执行 1 次任意咒语行动卡！' },
    photoUrl: './assets/cards_wizarding/wiz_615.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_615.webp',
    animFrames: 4,
    animStyle: 'magma',
    palette: ['#292524', '#b45309', '#fde68a']
  },
  {
    id: 'wiz_616', type: 'animal', number: 616, dangerRating: 'XXXXX',
    name: '中国火球龙', latin: 'Chinese Fireball · XXXXX',
    cost: 23, size: 5, reptileSlots: 4, water: 0, rock: 1,
    continent: 'asia', category: 'reptile', extraTags: ['predator'],
    prereqTags: ['reptile'], reqPartner: null, reqAnimLvl2: true,
    appeal: 10, conservation: 2, rep: 0,
    ability: { id: 'full_throated', val: 1, title: '烈焰龙吟', desc: '立即免费招募 1 名新的魔法部外派巫师（若员工已满 4 名则改为获得 +4 加隆）。' },
    photoUrl: './assets/cards_wizarding/wiz_616.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_616.webp',
    animFrames: 3,
    animStyle: 'fire',
    palette: ['#b91c1c', '#eab308', '#fee2e2']
  },
  {
    id: 'wiz_617', type: 'animal', number: 617, dangerRating: 'XXXXX',
    name: '挪威脊背龙', latin: 'Norwegian Ridgeback · XXXXX',
    cost: 19, size: 4, reptileSlots: 3, water: 0, rock: 1,
    continent: 'australia', category: 'reptile', extraTags: ['predator'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 1, rep: 0,
    ability: { id: 'predator', val: 3, title: '龙巢猎食 3', desc: '翻开牌库顶 3 张牌，可将其中 1 张神奇动物加入手牌。' },
    photoUrl: './assets/cards_wizarding/wiz_617.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_617.webp',
    animFrames: 3,
    animStyle: 'magma',
    palette: ['#334155', '#78350f', '#cbd5e1']
  },
  {
    id: 'wiz_618', type: 'animal', number: 618, dangerRating: 'XX',
    name: '格林迪洛', latin: 'Grindylow · XX',
    cost: 7, size: 1, water: 1, rock: 0,
    continent: 'europe', category: 'reptile', extraTags: ['water'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    ability: { id: 'constriction', title: '黑湖缠绕', desc: '对所有奇观度 ≥ 5 且在奇观或保育轨领先于你的对手，按领先轨数(1~2)在最右侧高槽位行动卡放置【缠绕】标记（强度 -2，休息清空；单人局补偿 +2 加隆）。' },
    photoUrl: './assets/cards_wizarding/wiz_618.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_618.webp',
    animFrames: 3,
    animStyle: 'emerald',
    palette: ['#0f766e', '#0369a1', '#ccfbf1']
  },
  {
    id: 'wiz_619', type: 'animal', number: 619, dangerRating: 'XXXX',
    name: '马形水怪', latin: 'Kelpie · XXXX',
    cost: 16, size: 4, water: 2, rock: 0,
    continent: 'europe', category: 'herbivore', extraTags: ['water'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 0, rep: 0,
    ability: { id: 'assertion', val: 1, title: '黑湖威慑', desc: '检视开局未翻出而退回游戏盒的剩余基础保育计划，任选其中 1 张加入手牌！' },
    photoUrl: './assets/cards_wizarding/wiz_619.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_619.webp',
    animFrames: 3,
    animStyle: 'moon',
    palette: ['#115e59', '#0284c7', '#ccfbf1']
  },
  {
    id: 'wiz_620', type: 'animal', number: 620, dangerRating: 'XXXX',
    name: '河童', latin: 'Kappa · XXXX',
    cost: 11, size: 2, water: 1, rock: 0,
    continent: 'asia', category: 'primate', extraTags: ['water'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'sunbathing', val: 2, title: '浅滩晒背 2', desc: '可卖出最多 2 张手牌，每张换取 +4 加隆！' },
    photoUrl: './assets/cards_wizarding/wiz_620.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_620.webp',
    animFrames: 3,
    animStyle: 'emerald',
    palette: ['#3f6212', '#0284c7', '#ecfccb']
  },
  {
    id: 'wiz_621', type: 'animal', number: 621, dangerRating: 'XXXXX',
    name: '囊毒豹', latin: 'Nundu · XXXXX',
    cost: 21, size: 4, water: 0, rock: 0,
    continent: 'africa', category: 'predator', extraTags: [],
    prereqTags: ['predator'], reqPartner: null, reqAnimLvl2: true,
    appeal: 9, conservation: 1, rep: 1,
    ability: { id: 'venom', val: 2, title: '剧毒瘴气 2', desc: '对所有奇观度 ≥ 5 且奇观度领先于你的对手，在其最左侧 2 张行动卡上放置【毒液】标记（回合末未使用则损失 2 加隆，使用或休息时清空；单人局补偿 +2 加隆）。' },
    photoUrl: './assets/cards_wizarding/wiz_621.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_621.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#ca8a04', '#18181b', '#fef08a']
  },
  {
    id: 'wiz_622', type: 'animal', number: 622, dangerRating: 'XX',
    name: '矮猪蒲绒绒', latin: 'Pygmy Puff · XX',
    cost: 5, size: 0, reqPettingZoo: true, water: 0, rock: 0,
    continent: null, category: 'petting', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 0, conservation: 0, rep: 1,
    ability: { id: 'petting_bonus', val: 3, title: '韦斯莱人气萌宠', desc: '你的保护区中每有 1 只海格萌兽（含本卡），立即获得 +3 奇观度！' },
    photoUrl: './assets/cards_wizarding/wiz_622.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_622.webp',
    animFrames: 3,
    animStyle: 'arcane',
    palette: ['#be185d', '#a855f7', '#fce7f3']
  },
  {
    id: 'wiz_623', type: 'animal', number: 623, dangerRating: 'XXXX',
    name: '巨螺兽', latin: 'Graphorn · XXXX',
    cost: 16, size: 4, water: 0, rock: 2,
    continent: 'australia', category: 'bear', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 7, conservation: 1, rep: 0,
    ability: { id: 'resistance', val: 2, title: '高地坚韧', desc: '从终局计分卡牌堆顶抽 2 张终局卡，任选保留 1 张加入你的终局目标（终局可同时结算你保留的全部终局卡）！' },
    photoUrl: './assets/cards_wizarding/wiz_623.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_623.webp',
    animFrames: 3,
    animStyle: 'arcane',
    palette: ['#581c87', '#57534e', '#e9d5ff']
  },
  {
    id: 'wiz_624', type: 'animal', number: 624, dangerRating: 'XXXX',
    name: '禁林马人族群', latin: 'Centaur Herd · XXXX',
    cost: 15, size: 3, water: 0, rock: 0,
    continent: 'europe', category: 'primate', extraTags: ['herbivore', 'science'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 1, rep: 2,
    ability: { id: 'multiplier', action: 'association', title: '星象结盟 ×2', desc: '在你的【魔法部】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards_wizarding/wiz_624.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_624.webp',
    animFrames: 3,
    animStyle: 'emerald',
    palette: ['#78350f', '#15803d', '#fef3c7']
  },
  // --- 新增 24 种原著独立神奇动物（补齐至 48 种不重样奇兽，彻底均衡五大学院与中小体型曲线！） ---
  {
    id: 'wiz_625', type: 'animal', number: 625, dangerRating: 'XXXXX',
    name: '猫豹', latin: 'Wampus Cat · XXXXX',
    cost: 15, size: 3, water: 0, rock: 0,
    continent: 'americas', category: 'predator', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 1,
    ability: { id: 'hypnosis', val: 3, title: '摄魂催眠 3', desc: '指定 1 名奇观度≥5且奇观度高于你的对手：借用其 1~3 号槽中的 1 张行动卡立即执行 1 次行动，并将其该行动卡滑回 1 号位（单人模式补偿 +2 时间沙粒）。' },
    photoUrl: './assets/cards_wizarding/wiz_625.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_625.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#78350f', '#d97706', '#fef3c7']
  },
  {
    id: 'wiz_626', type: 'animal', number: 626, dangerRating: 'XXXXX',
    name: '长角水蛇', latin: 'Horned Serpent · XXXXX',
    cost: 16, size: 3, water: 1, rock: 0, reptileSlots: 2,
    continent: 'americas', category: 'reptile', extraTags: ['science'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 1, rep: 1,
    ability: { id: 'constriction', title: '水蛇盘缚', desc: '对所有奇观度 ≥ 5 且在奇观或保育轨领先于你的对手，按领先轨数(1~2)在最右侧高槽位行动卡放置【缠绕】标记（强度 -2，休息清空；单人局补偿 +2 加隆）。' },
    photoUrl: './assets/cards_wizarding/wiz_626.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_626.webp',
    animFrames: 3,
    animStyle: 'emerald',
    palette: ['#065f46', '#10b981', '#d1fae5']
  },
  {
    id: 'wiz_627', type: 'animal', number: 627, dangerRating: 'XXX',
    name: '恶婆鸟', latin: 'Fwooper · XXX',
    cost: 7, size: 1, water: 0, rock: 0, aviarySlots: 1,
    continent: 'africa', category: 'bird', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 1,
    ability: { id: 'hypnosis', val: 3, title: '魔音迷魂 3', desc: '指定 1 名奇观度≥5且奇观度高于你的对手：借用其 1~3 号槽中的 1 张行动卡立即执行 1 次行动，并将其该行动卡滑回 1 号位（单人模式补偿 +2 时间沙粒）。' },
    photoUrl: './assets/cards_wizarding/wiz_627.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_627.webp',
    animFrames: 3,
    animStyle: 'fire',
    palette: ['#db2777', '#f59e0b', '#fef08a']
  },
  {
    id: 'wiz_628', type: 'animal', number: 628, dangerRating: 'XX',
    name: '球遁鸟', latin: 'Diricawl · XX',
    cost: 8, size: 1, water: 0, rock: 0, aviarySlots: 1,
    continent: 'africa', category: 'bird', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 0,
    ability: { id: 'sprint', val: 2, title: '羽雾幻影移形', desc: '从奇兽牌库抽 2 张牌，任选保留 1 张加入手牌。' },
    photoUrl: './assets/cards_wizarding/wiz_628.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_628.webp',
    animFrames: 3,
    animStyle: 'arcane',
    palette: ['#1d4ed8', '#7e22ce', '#e0e7ff']
  },
  {
    id: 'wiz_629', type: 'animal', number: 629, dangerRating: 'XXX',
    name: '猫狸子', latin: 'Kneazle · XXX',
    cost: 6, size: 0, reqPettingZoo: true, water: 0, rock: 0,
    continent: null, category: 'petting', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 0, conservation: 0, rep: 1,
    ability: { id: 'petting_bonus', val: 3, title: '机警灵猫', desc: '你的保护区中每有 1 只海格萌兽（含本卡），立即获得 +3 奇观度！' },
    photoUrl: './assets/cards_wizarding/wiz_629.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_629.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#c2410c', '#eab308', '#ffedd5']
  },
  {
    id: 'wiz_630', type: 'animal', number: 630, dangerRating: 'XXX',
    name: '燕尾狗', latin: 'Crup · XXX',
    cost: 5, size: 0, reqPettingZoo: true, water: 0, rock: 0,
    continent: null, category: 'petting', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 0, conservation: 0, rep: 0,
    ability: { id: 'petting_bonus', val: 3, title: '巫师忠犬', desc: '你的保护区中每有 1 只海格萌兽（含本卡），立即获得 +3 奇观度！' },
    photoUrl: './assets/cards_wizarding/wiz_630.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_630.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#b45309', '#65a30d', '#fef9c3']
  },
  {
    id: 'wiz_631', type: 'animal', number: 631, dangerRating: 'XXX',
    name: '普克奇', latin: 'Pukwudgie · XXX',
    cost: 8, size: 1, water: 0, rock: 0,
    continent: 'americas', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 1,
    ability: { id: 'pilfering', title: '秘林巧窃', desc: '指定 1 名奇观度≥5且在奇观或保育轨领先你的对手：由其选择支付给你 5 加隆，或让你随机抽取其 1 张手牌（单人模式获得 5 加隆）。' },
    photoUrl: './assets/cards_wizarding/wiz_631.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_631.webp',
    animFrames: 3,
    animStyle: 'emerald',
    palette: ['#475569', '#d97706', '#f1f5f9']
  },
  {
    id: 'wiz_632', type: 'animal', number: 632, dangerRating: 'XXXX',
    name: '霍达格', latin: 'Hodag · XXXX',
    cost: 14, size: 3, water: 0, rock: 1,
    continent: 'americas', category: 'bear', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 1,
    ability: { id: 'jumping', val: 2, title: '北美飞跃 2', desc: '推进黄油啤酒休息条 2 格并立即获得 +2 加隆（若推满触发休息额外获 +1 时间沙粒）。' },
    photoUrl: './assets/cards_wizarding/wiz_632.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_632.webp',
    animFrames: 3,
    animStyle: 'magma',
    palette: ['#334155', '#166534', '#cbd5e1']
  },
  {
    id: 'wiz_633', type: 'animal', number: 633, dangerRating: 'XXXXX',
    name: '秘鲁毒牙龙', latin: 'Peruvian Vipertooth · XXXXX',
    cost: 17, size: 3, water: 0, rock: 1,
    continent: 'americas', category: 'predator', extraTags: ['reptile'],
    prereqTags: ['predator'], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 1, rep: 0,
    ability: { id: 'venom', val: 2, title: '安第斯毒牙 2', desc: '对所有奇观度 ≥ 5 且奇观度领先于你的对手，在其最左侧 2 张行动卡上放置【毒液】标记（回合末未使用则损失 2 加隆，使用或休息时清空；单人局补偿 +2 加隆）。' },
    photoUrl: './assets/cards_wizarding/wiz_633.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_633.webp',
    animFrames: 3,
    animStyle: 'fire',
    palette: ['#9a3412', '#d97706', '#fed7aa']
  },
  {
    id: 'wiz_634', type: 'animal', number: 634, dangerRating: 'XX',
    name: '绝音鸟', latin: 'Jobberknoll · XX',
    cost: 6, size: 1, water: 0, rock: 0, aviarySlots: 1,
    continent: 'americas', category: 'bird', extraTags: ['science'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    ability: { id: 'posturing', val: 1, title: '澄蓝炫耀', desc: '立即在保护区合法空位免费建造 1 座魔法观景亭（+1 奇观度）或蜂蜜公爵商亭！' },
    photoUrl: './assets/cards_wizarding/wiz_634.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_634.webp',
    animFrames: 3,
    animStyle: 'moon',
    palette: ['#1d4ed8', '#0284c7', '#dbeafe']
  },
  {
    id: 'wiz_635', type: 'animal', number: 635, dangerRating: 'XXXX',
    name: '斯芬克斯', latin: 'Sphinx · XXXX',
    cost: 19, size: 4, water: 0, rock: 1,
    continent: 'africa', category: 'primate', extraTags: ['science'],
    prereqTags: ['science'], reqPartner: null, reqAnimLvl2: true,
    appeal: 8, conservation: 1, rep: 2,
    ability: { id: 'multiplier', action: 'sponsors', title: '谜语秘契 ×2', desc: '在你的【魔法资助】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards_wizarding/wiz_635.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_635.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#b45309', '#f59e0b', '#fef3c7']
  },
  {
    id: 'wiz_636', type: 'animal', number: 636, dangerRating: 'XXXX',
    name: '阿布拉克萨斯翼马', latin: 'Abraxan Winged Horse · XXXX',
    cost: 18, size: 4, water: 0, rock: 0, flock: true,
    continent: 'africa', category: 'herbivore', extraTags: ['bird'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 1, rep: 1,
    ability: { id: 'boost', action: 'choose', title: '天马振奋', desc: '任选你的 1 张咒语行动卡，将其直接推升至 5 号满蓄位（或移回 1 号位）；群居合住！' },
    photoUrl: './assets/cards_wizarding/wiz_636.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_636.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#ca8a04', '#fef3c7', '#fffbeb']
  },
  {
    id: 'wiz_637', type: 'animal', number: 637, dangerRating: 'XXXX',
    name: '骏鹰', latin: 'Griffin · XXXX',
    cost: 16, size: 3, water: 0, rock: 1, aviarySlots: 2,
    continent: 'africa', category: 'bird', extraTags: ['predator'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 7, conservation: 0, rep: 1,
    ability: { id: 'jumping', val: 3, title: '骏翼飞跃 3', desc: '推进黄油啤酒休息条 3 格并立即获得 +3 加隆（若推满触发休息额外获 +1 时间沙粒）。' },
    photoUrl: './assets/cards_wizarding/wiz_637.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_637.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#b45309', '#78350f', '#fde68a']
  },
  {
    id: 'wiz_638', type: 'animal', number: 638, dangerRating: 'XXXX',
    name: '提波', latin: 'Tebo · XXXX',
    cost: 11, size: 2, water: 0, rock: 0,
    continent: 'africa', category: 'bear', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 0,
    ability: { id: 'digging', val: 2, title: '隐身挖掘 2', desc: '最多执行 2 次：淘汰收藏夹 1 张牌并补牌刷新，或弃 1 张手牌从牌库抽 1 张新牌。' },
    photoUrl: './assets/cards_wizarding/wiz_638.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_638.webp',
    animFrames: 3,
    animStyle: 'magma',
    palette: ['#57534e', '#a16207', '#e7e5e4']
  },
  {
    id: 'wiz_639', type: 'animal', number: 639, dangerRating: 'XXXX',
    name: '麒麟', latin: 'Qilin · XXXX',
    cost: 15, size: 2, water: 0, rock: 0,
    continent: 'asia', category: 'herbivore', extraTags: ['science'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 1, rep: 2,
    ability: { id: 'perception', val: 4, title: '圣心洞察 4', desc: '检视奇兽牌库顶 4 张牌，任选 1 张加入手牌！' },
    photoUrl: './assets/cards_wizarding/wiz_639.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_639.webp',
    animFrames: 3,
    animStyle: 'emerald',
    palette: ['#059669', '#fde68a', '#ecfdf5']
  },
  {
    id: 'wiz_640', type: 'animal', number: 640, dangerRating: 'XXXX',
    name: '喜马拉雅雪人', latin: 'Yeti · XXXX',
    cost: 18, size: 4, water: 0, rock: 1,
    continent: 'asia', category: 'bear', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 1, rep: 0,
    ability: { id: 'jumping', val: 3, title: '雪峰飞跃 3', desc: '推进黄油啤酒休息条 3 格并立即获得 +3 加隆（若推满触发休息额外获 +1 时间沙粒）。' },
    photoUrl: './assets/cards_wizarding/wiz_640.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_640.webp',
    animFrames: 3,
    animStyle: 'moon',
    palette: ['#0284c7', '#e2e8f0', '#f8fafc']
  },
  {
    id: 'wiz_641', type: 'animal', number: 641, dangerRating: 'XXX',
    name: '火螃蟹', latin: 'Fire Crab · XXX',
    cost: 8, size: 1, water: 1, rock: 0,
    continent: 'asia', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 0,
    ability: { id: 'jumping', val: 2, title: '火壳喷跃 2', desc: '推进黄油啤酒休息条 2 格并立即获得 +2 加隆（若推满触发休息额外获 +1 时间沙粒）。' },
    photoUrl: './assets/cards_wizarding/wiz_641.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_641.webp',
    animFrames: 3,
    animStyle: 'fire',
    palette: ['#dc2626', '#2563eb', '#fef08a']
  },
  {
    id: 'wiz_642', type: 'animal', number: 642, dangerRating: 'XXXX',
    name: '斯纳利加斯特', latin: 'Snallygaster · XXXX',
    cost: 12, size: 2, water: 0, rock: 0, aviarySlots: 1,
    continent: 'americas', category: 'predator', extraTags: ['bird'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 1,
    ability: { id: 'pouch', val: 2, title: '无痕皮箱收纳 2', desc: '可从手牌收纳最多 2 张牌进纽特无痕伸展皮箱，每张提供 +2 奇观度！' },
    photoUrl: './assets/cards_wizarding/wiz_642.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_642.webp',
    animFrames: 3,
    animStyle: 'arcane',
    palette: ['#0f766e', '#b45309', '#ccfbf1']
  },
  {
    id: 'wiz_643', type: 'animal', number: 643, dangerRating: 'XXXXX',
    name: '威尔士绿龙', latin: 'Common Welsh Green · XXXXX',
    cost: 16, size: 3, water: 0, rock: 1, reptileSlots: 2,
    continent: 'australia', category: 'predator', extraTags: ['reptile'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 7, conservation: 1, rep: 0,
    ability: { id: 'posturing', val: 1, title: '翠岭筑亭', desc: '立即在保护区合法空位免费建造 1 座魔法观景亭（+1 奇观度）或蜂蜜公爵商亭！' },
    photoUrl: './assets/cards_wizarding/wiz_643.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_643.webp',
    animFrames: 3,
    animStyle: 'emerald',
    palette: ['#15803d', '#065f46', '#dcfce7']
  },
  {
    id: 'wiz_644', type: 'animal', number: 644, dangerRating: 'XXXXX',
    name: '瑞典短鼻龙', latin: 'Swedish Short-Snout · XXXXX',
    cost: 20, size: 4, water: 0, rock: 1, reptileSlots: 3,
    continent: 'australia', category: 'predator', extraTags: ['reptile'],
    prereqTags: ['predator'], reqPartner: null, reqAnimLvl2: true,
    appeal: 9, conservation: 1, rep: 1,
    ability: { id: 'pack', val: 'predator', title: '苍蓝龙焰', desc: '保护区中每有 1 个火龙猛兽标识（含本卡），额外获得 +1 奇观度（最多+4）！' },
    photoUrl: './assets/cards_wizarding/wiz_644.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_644.webp',
    animFrames: 3,
    animStyle: 'moon',
    palette: ['#1d4ed8', '#38bdf8', '#e0f2fe']
  },
  {
    id: 'wiz_645', type: 'animal', number: 645, dangerRating: 'XXXXX',
    name: '罗马尼亚长角龙', latin: 'Romanian Longhorn · XXXXX',
    cost: 19, size: 4, water: 0, rock: 1, reptileSlots: 3,
    continent: 'australia', category: 'bear', extraTags: ['reptile'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: true,
    appeal: 8, conservation: 1, rep: 1,
    ability: { id: 'boost', action: 'build', title: '龙角振奋', desc: '将你的【营建生态箱】行动卡直接推升至 5 号满蓄位（或移回 1 号位）！' },
    photoUrl: './assets/cards_wizarding/wiz_645.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_645.webp',
    animFrames: 3,
    animStyle: 'magma',
    palette: ['#14532d', '#ca8a04', '#fef9c3']
  },
  {
    id: 'wiz_646', type: 'animal', number: 646, dangerRating: 'XXXX',
    name: '瑞姆金牛', latin: "Re'em · XXXX",
    cost: 14, size: 3, water: 0, rock: 0,
    continent: 'australia', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 1, rep: 0,
    ability: { id: 'assertion', val: 1, title: '金血威慑', desc: '检视开局未翻出而退回游戏盒的剩余基础保育计划，任选其中 1 张加入手牌！' },
    photoUrl: './assets/cards_wizarding/wiz_646.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_646.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#d97706', '#f59e0b', '#fef3c7']
  },
  {
    id: 'wiz_647', type: 'animal', number: 647, dangerRating: 'XX',
    name: '卜鸟', latin: 'Augurey · XX',
    cost: 7, size: 1, water: 0, rock: 0, aviarySlots: 1,
    continent: 'australia', category: 'bird', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 1,
    ability: { id: 'snapping', val: 1, title: '雨兆截胡 1', desc: '无视声望范围限制，立即从中央收藏夹任意 1~6 号槽位免费拿取 1 张牌加入手牌。' },
    photoUrl: './assets/cards_wizarding/wiz_647.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_647.webp',
    animFrames: 3,
    animStyle: 'emerald',
    palette: ['#064e3b', '#1e293b', '#a7f3d0']
  },
  {
    id: 'wiz_648', type: 'animal', number: 648, dangerRating: 'XXX',
    name: '魔貂', latin: 'Jarvey · XXX',
    cost: 6, size: 1, water: 0, rock: 0,
    continent: 'australia', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    ability: { id: 'pilfering', title: '地洞窃宝', desc: '指定 1 名奇观度≥5且在奇观或保育轨领先你的对手：由其选择支付给你 5 加隆，或让你随机抽取其 1 张手牌（单人模式获得 5 加隆）。' },
    photoUrl: './assets/cards_wizarding/wiz_648.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_648.webp',
    animFrames: 3,
    animStyle: 'gold',
    palette: ['#92400e', '#78350f', '#fef3c7']
  },
  // --- 新增 6 种原著神奇动物 (补齐至 54 种，100% 出自《哈利·波特》与《神奇动物在哪里》原著设定) ---
  {
    id: 'wiz_649', type: 'animal', number: 649, dangerRating: 'XXX',
    name: '火蜥蜴', latin: 'Salamander · XXX',
    cost: 8, size: 1, water: 0, rock: 1, reptileSlots: 1,
    continent: 'europe', category: 'reptile', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 0,
    ability: { id: 'sunbathing', val: 2, title: '余烬暖石 2', desc: '可卖出至多 2 张手牌，每张换取 +4 加隆！' },
    photoUrl: './assets/cards_wizarding/wiz_649.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_649.webp',
    animFrames: 3,
    animStyle: 'fire',
    palette: ['#dc2626', '#f59e0b', '#fef3c7']
  },
  {
    id: 'wiz_650', type: 'animal', number: 650, dangerRating: 'XXX',
    name: '火灰蛇', latin: 'Ashwinder · XXX',
    cost: 10, size: 2, water: 0, rock: 1, reptileSlots: 1,
    continent: 'asia', category: 'reptile', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'sprint', val: 2, title: '灰蛇潜影 2', desc: '从奇兽牌库抽 2 张牌，保留 1 张加入手牌。' },
    photoUrl: './assets/cards_wizarding/wiz_650.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_650.webp',
    animFrames: 3,
    animStyle: 'magma',
    palette: ['#57534e', '#ea580c', '#fed7aa']
  },
  {
    id: 'wiz_651', type: 'animal', number: 651, dangerRating: 'XX',
    name: '拉莫拉鱼', latin: 'Ramora · XX',
    cost: 9, size: 2, water: 1, rock: 0, flock: true,
    continent: 'asia', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'flock', title: '银鳞群游', desc: '若保护区内已有至少 1 只已入驻标准生态箱且尺寸 ≥ 本卡所需空间的森林灵兽，本卡可 0 新占地免费合住进同一生态箱！' },
    photoUrl: './assets/cards_wizarding/wiz_651.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_651.webp',
    animFrames: 3,
    animStyle: 'moon',
    palette: ['#0284c7', '#94a3b8', '#e0f2fe']
  },
  {
    id: 'wiz_652', type: 'animal', number: 652, dangerRating: 'XXXXX',
    name: '五足怪', latin: 'Quintaped · XXXXX',
    cost: 18, size: 4, water: 0, rock: 1,
    continent: 'europe', category: 'predator', extraTags: [],
    prereqTags: ['predator'], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 1, rep: 1,
    ability: { id: 'scavenging', val: 4, title: '孤岛食腐 4', desc: '从弃牌堆随机检视最多 4 张牌，任选其中 1 张捞回手牌。' },
    photoUrl: './assets/cards_wizarding/wiz_652.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_652.webp',
    animFrames: 3,
    animStyle: 'magma',
    palette: ['#7f1d1d', '#57534e', '#fecaca']
  },
  {
    id: 'wiz_653', type: 'animal', number: 653, dangerRating: 'XXXX',
    name: '玛塔戈', latin: 'Matagot · XXXX',
    cost: 11, size: 2, water: 0, rock: 0,
    continent: 'africa', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 1,
    ability: { id: 'multiplier', action: 'animals', title: '魅影分身 ×2', desc: '在你的【照料奇兽】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards_wizarding/wiz_653.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_653.webp',
    animFrames: 3,
    animStyle: 'arcane',
    palette: ['#1e293b', '#38bdf8', '#e0e7ff']
  },
  {
    id: 'wiz_654', type: 'animal', number: 654, dangerRating: 'XXX',
    name: '莫特拉鼠', latin: 'Murtlap · XXX',
    cost: 10, size: 2, water: 1, rock: 0,
    continent: 'americas', category: 'bear', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'pouch', val: 1, title: '海葵秘袋收纳 1', desc: '可从手牌收纳最多 1 张牌进无痕皮箱，立即获得 +2 奇观度！' },
    photoUrl: './assets/cards_wizarding/wiz_654.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wiz_654.webp',
    animFrames: 3,
    animStyle: 'moon',
    palette: ['#475569', '#0284c7', '#e2e8f0']
  }
];

export const WIZARDING_SPONSORS = [
  {
    id: 'wsp_301', type: 'sponsor', number: 301,
    name: '纽特的无痕伸展箱', en: "Newt's Extension Case", level: 4,
    tags: ['science', 'europe'], prereqTags: [],
    appeal: 2, conservation: 1, rep: 1,
    incomeText: '魔法被动【无痕伸展咒】：你所有普通生态箱的逻辑容量额外 +1（3格箱可装4格巨兽，4格箱可装5格火龙！）',
    effectText: '提供霍格沃茨与魔研标识，立即获得 +2 奇观、+1 保育、+1 部望！',
    passive: 'extension_charm',
    photoUrl: './assets/cards_wizarding/wsp_301.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_301.webp',
    animFrames: 2,
    animStyle: 'gold',
    palette: ['#78350f', '#047857', '#fef3c7']
  },
  {
    id: 'wsp_302', type: 'sponsor', number: 302,
    name: '海格的南瓜小屋', en: "Hagrid's Pumpkin Hut", level: 3,
    tags: ['petting', 'europe'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '被动：今后你安置所有神奇动物的费用减免 -2 加隆！',
    effectText: '提供海格萌兽与霍格沃茨标识，立即获得 +2 奇观与 +1 部望。',
    passive: 'vet_discount_2',
    photoUrl: './assets/cards_wizarding/wsp_302.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_302.webp',
    animFrames: 2,
    animStyle: 'emerald',
    palette: ['#b45309', '#15803d', '#ffedd5']
  },
  {
    id: 'wsp_303', type: 'sponsor', number: 303,
    name: '对角巷奇兽商店', en: 'Magical Menagerie', level: 3,
    tags: ['primate'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 0,
    incomeText: '每次黄油啤酒休息：获得 +4 加隆商铺收益。',
    effectText: '立即获得 +3 加隆与 +2 奇观度。',
    immediateCoins: 3, incomeCoins: 4,
    photoUrl: './assets/cards_wizarding/wsp_303.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_303.webp',
    animFrames: 2,
    animStyle: 'gold',
    palette: ['#92400e', '#1e3a8a', '#fef3c7']
  },
  {
    id: 'wsp_304', type: 'sponsor', number: 304,
    name: '三把扫帚酒馆', en: 'Three Broomsticks Inn', level: 2,
    tags: [], prereqTags: [],
    appeal: 1, conservation: 0, rep: 0,
    incomeText: '每次休息：你的每座霍格莫德小铺额外多产出 +1 加隆（保底 +2 加隆）！',
    effectText: '立即获得 +4 加隆与 +1 奇观度。',
    immediateCoins: 4, incomeCoins: 2,
    passive: 'kiosk_boost',
    photoUrl: './assets/cards_wizarding/wsp_304.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_304.webp',
    animFrames: 2,
    animStyle: 'gold',
    palette: ['#78350f', '#ca8a04', '#fef3c7']
  },
  {
    id: 'wsp_305', type: 'sponsor', number: 305,
    name: '古灵阁保育信托', en: 'Gringotts Vault', level: 5,
    tags: ['science'], prereqTags: [],
    appeal: 0, conservation: 2, rep: 0,
    incomeText: '被动：每当你支持魔法保育计划时，古灵阁返还 +3 加隆奖励！',
    effectText: '立即获得 +2 保育评级！',
    passive: 'project_cashback',
    photoUrl: './assets/cards_wizarding/wsp_305.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_305.webp',
    animFrames: 2,
    animStyle: 'gold',
    palette: ['#d97706', '#1e293b', '#fef3c7']
  },
  {
    id: 'wsp_306', type: 'sponsor', number: 306,
    name: '霍格沃茨有求必应屋', en: 'Room of Requirement', level: 3,
    tags: ['science', 'science'], prereqTags: [],
    appeal: 1, conservation: 0, rep: 1,
    incomeText: '每次休息：获得 +2 加隆并免费从牌库抽 1 张牌！',
    effectText: '提供 2 个魔研标识，立即获得 +1 奇观与 +1 部望。',
    incomeCoins: 2, incomeDraw: 1,
    photoUrl: './assets/cards_wizarding/wsp_306.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_306.webp',
    animFrames: 2,
    animStyle: 'arcane',
    palette: ['#6d28d9', '#ca8a04', '#f3e8ff']
  },
  {
    id: 'wsp_307', type: 'sponsor', number: 307,
    name: '禁林夜骐巡林队', en: 'Forbidden Forest Wardens', level: 4,
    tags: ['europe', 'asia'], prereqTags: [],
    appeal: 1, conservation: 0, rep: 2,
    incomeText: '终局时：若你与 ≥ 3 所魔法学院结盟，额外获得 +2 保育评级！',
    effectText: '提供霍格沃茨与魔法所标识，立即获得 +2 部望与 +1 时间沙粒。',
    immediateXTokens: 1,
    endGamePartners: { min: 3, conservation: 2 },
    photoUrl: './assets/cards_wizarding/wsp_307.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_307.webp',
    animFrames: 2,
    animStyle: 'moon',
    palette: ['#1e3a8a', '#047857', '#dbeafe']
  },
  {
    id: 'wsp_308', type: 'sponsor', number: 308,
    name: '福灵剂炼金工坊', en: 'Felix Felicis Apothecary', level: 2,
    tags: ['science'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '被动：每当你安置 XXXX/XXXXX 级大型奇兽（尺寸 ≥ 4）时，额外获得 +2 奇观度！',
    effectText: '立即获得 +2 奇观与 +1 部望。',
    passive: 'large_animal_appeal',
    photoUrl: './assets/cards_wizarding/wsp_308.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_308.webp',
    animFrames: 2,
    animStyle: 'gold',
    palette: ['#ca8a04', '#4d7c0f', '#fef9c3']
  },
  // --- 新增 8 张独立霍格沃茨魔法支援机构（补齐至 16 张完全不重样！） ---
  {
    id: 'wsp_309', type: 'sponsor', number: 309,
    name: '奥利凡德魔杖店', en: 'Ollivanders Wand Shop', level: 2,
    tags: ['science'], prereqTags: [],
    appeal: 1, conservation: 0, rep: 1,
    incomeText: '每次休息：获得 +2 加隆魔杖工坊收入。',
    effectText: '立即获得 +1 部望、+1 奇观与 +2 加隆！',
    immediateCoins: 2, incomeCoins: 2,
    photoUrl: './assets/cards_wizarding/wsp_309.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_309.webp',
    animFrames: 2,
    animStyle: 'arcane',
    palette: ['#78350f', '#ca8a04', '#fef3c7']
  },
  {
    id: 'wsp_310', type: 'sponsor', number: 310,
    name: '蜂蜜公爵糖果店', en: 'Honeydukes Sweetshop', level: 2,
    tags: ['europe'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 0,
    incomeText: '每次休息：全园每座霍格莫德小铺额外多产 +1 加隆（保底 +2 加隆）！',
    effectText: '立即获得 +3 加隆与 +2 奇观度。',
    immediateCoins: 3, incomeCoins: 2,
    passive: 'kiosk_boost',
    photoUrl: './assets/cards_wizarding/wsp_310.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_310.webp',
    animFrames: 2,
    animStyle: 'fire',
    palette: ['#db2777', '#10b981', '#fce7f3']
  },
  {
    id: 'wsp_311', type: 'sponsor', number: 311,
    name: '布斯巴顿飞马马车', en: 'Beauxbatons Carriage', level: 3,
    tags: ['africa', 'bird'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '每次休息：获得 +3 加隆学院交流津贴。',
    effectText: '提供布斯巴顿与飞翼奇禽标识，立即 +2 奇观与 +1 部望。',
    incomeCoins: 3,
    photoUrl: './assets/cards_wizarding/wsp_311.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_311.webp',
    animFrames: 2,
    animStyle: 'moon',
    palette: ['#2563eb', '#eab308', '#dbeafe']
  },
  {
    id: 'wsp_312', type: 'sponsor', number: 312,
    name: '伊法魔尼雷鸟圣殿', en: 'Ilvermorny Sanctuary', level: 3,
    tags: ['americas', 'science'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '每次休息：获得 +2 加隆并增加 +1 魔法部部望！',
    effectText: '提供伊法魔尼与魔研标识，立即 +2 奇观与 +1 部望。',
    incomeCoins: 2, incomeRep: 1,
    photoUrl: './assets/cards_wizarding/wsp_312.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_312.webp',
    animFrames: 2,
    animStyle: 'arcane',
    palette: ['#991b1b', '#1e3a8a', '#fee2e2']
  },
  {
    id: 'wsp_313', type: 'sponsor', number: 313,
    name: '罗马尼亚火龙保护区', en: 'Romanian Dragon Reserve', level: 4,
    tags: ['australia', 'predator'], prereqTags: [],
    appeal: 3, conservation: 1, rep: 0,
    incomeText: '被动：每当你安置大型奇兽（尺寸 ≥ 4）时，额外获得 +2 奇观度！',
    effectText: '提供德姆斯特朗与火龙猛兽标识，立即 +3 奇观与 +1 保育！',
    passive: 'large_animal_appeal',
    photoUrl: './assets/cards_wizarding/wsp_313.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_313.webp',
    animFrames: 2,
    animStyle: 'magma',
    palette: ['#7f1d1d', '#ea580c', '#ffedd5']
  },
  {
    id: 'wsp_314', type: 'sponsor', number: 314,
    name: '魁地奇世界杯球场', en: 'Quidditch World Cup', level: 5,
    tags: ['bird', 'europe'], prereqTags: [],
    appeal: 4, conservation: 1, rep: 1,
    incomeText: '每次休息：获得 +3 加隆赛事门票分成！',
    effectText: '盛大魔法庆典：立即获得 +4 奇观、+1 保育与 +1 部望！',
    incomeCoins: 3,
    photoUrl: './assets/cards_wizarding/wsp_314.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_314.webp',
    animFrames: 2,
    animStyle: 'emerald',
    palette: ['#15803d', '#eab308', '#fef9c3']
  },
  {
    id: 'wsp_315', type: 'sponsor', number: 315,
    name: '魔法部傲罗巡防司', en: 'Ministry Auror Office', level: 4,
    tags: ['science', 'americas'], prereqTags: [],
    appeal: 1, conservation: 1, rep: 1,
    incomeText: '被动：今后安置所有奇兽费用减免 -2 加隆，并立即获 +1 时间沙粒！',
    effectText: '提供伊法魔尼与魔研标识，立即 +1 保育、+1 部望与 +1 沙粒。',
    immediateXTokens: 1,
    passive: 'vet_discount_2',
    photoUrl: './assets/cards_wizarding/wsp_315.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_315.webp',
    animFrames: 2,
    animStyle: 'arcane',
    palette: ['#065f46', '#1e293b', '#d1fae5']
  },
  {
    id: 'wsp_316', type: 'sponsor', number: 316,
    name: '黑湖水下观测室', en: 'Black Lake Observatory', level: 3,
    tags: ['water', 'science'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '被动：每当你安置需要水域的水栖奇兽时，额外获得 +2 奇观与 +2 加隆！',
    effectText: '提供黑湖水栖与魔研标识，立即 +2 奇观与 +1 部望。',
    passive: 'water_bonus',
    photoUrl: './assets/cards_wizarding/wsp_316.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_316.webp',
    animFrames: 2,
    animStyle: 'moon',
    palette: ['#0c4a6e', '#06b6d4', '#cffafe']
  },
  // --- 新增 11 张霍格沃茨魔法支援机构 (补齐至 27 张：强化 Lv2–3 前期启动节奏) ---
  {
    id: 'wsp_317', type: 'sponsor', number: 317,
    name: '破釜酒吧', en: 'Leaky Cauldron', level: 2,
    tags: [], prereqTags: [],
    appeal: 2, conservation: 0, rep: 0,
    incomeText: '每次黄油啤酒休息：获得 +2 加隆酒吧接待收益。',
    effectText: '立即获得 +2 奇观度与 +3 加隆启动资金。',
    immediateCoins: 3, incomeCoins: 2,
    photoUrl: './assets/cards_wizarding/wsp_317.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_317.webp',
    animFrames: 2,
    animStyle: 'gold',
    palette: ['#78350f', '#ca8a04', '#fef3c7']
  },
  {
    id: 'wsp_318', type: 'sponsor', number: 318,
    name: '韦斯莱魔法把戏坊', en: "Weasleys' Wizard Wheezes", level: 2,
    tags: ['petting'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '每次黄油啤酒休息：获得 +2 加隆魔戏营业分成。',
    effectText: '提供 1 个海格萌兽标识 🐾，立即获得 +2 奇观度、+1 部望与 +2 加隆。',
    immediateCoins: 2, incomeCoins: 2,
    photoUrl: './assets/cards_wizarding/wsp_318.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_318.webp',
    animFrames: 2,
    animStyle: 'fire',
    palette: ['#ea580c', '#7e22ce', '#ffedd5']
  },
  {
    id: 'wsp_319', type: 'sponsor', number: 319,
    name: '神奇动物护理小屋', en: 'Care of Magical Creatures Shed', level: 2,
    tags: ['science'], prereqTags: [],
    appeal: 1, conservation: 0, rep: 1,
    incomeText: '被动：每当你安置小型/温顺奇兽（尺寸 ≤ 2）时，额外获得 +1 奇观度与 +2 加隆！',
    effectText: '提供 1 个魔研标识 ✨，立即获得 +1 奇观度与 +1 魔法部部望。',
    passive: 'small_animal_boost',
    photoUrl: './assets/cards_wizarding/wsp_319.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_319.webp',
    animFrames: 2,
    animStyle: 'emerald',
    palette: ['#15803d', '#78350f', '#dcfce7']
  },
  {
    id: 'wsp_320', type: 'sponsor', number: 320,
    name: '预言家日报社', en: 'Daily Prophet', level: 2,
    tags: [], prereqTags: [],
    appeal: 1, conservation: 0, rep: 0,
    incomeText: '每次黄油啤酒休息：获得 +2 加隆报社订阅收入。',
    effectText: '立即获得 +1 奇观度与 +1 时间沙粒。',
    immediateXTokens: 1, incomeCoins: 2,
    photoUrl: './assets/cards_wizarding/wsp_320.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_320.webp',
    animFrames: 2,
    animStyle: 'arcane',
    palette: ['#334155', '#d97706', '#f1f5f9']
  },
  {
    id: 'wsp_321', type: 'sponsor', number: 321,
    name: '猪头酒吧', en: "Hog's Head Inn", level: 3,
    tags: ['europe'], prereqTags: [],
    appeal: 2, conservation: 1, rep: 0,
    incomeText: '每次黄油啤酒休息：获得 +2 加隆酒馆秘密收益。',
    effectText: '提供 1 个霍格沃茨标识 🏰，立即获得 +2 奇观度与 +1 保育评级。',
    incomeCoins: 2,
    photoUrl: './assets/cards_wizarding/wsp_321.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_321.webp',
    animFrames: 2,
    animStyle: 'magma',
    palette: ['#57534e', '#9f1239', '#ffe4e6']
  },
  {
    id: 'wsp_322', type: 'sponsor', number: 322,
    name: '魔法所樱林观测台', en: 'Mahoutokoro Cherry Observatory', level: 3,
    tags: ['asia', 'science'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '每次黄油啤酒休息：获得 +3 加隆星象观测津贴。',
    effectText: '提供魔法所🌸与魔研✨标识，立即获得 +2 奇观度与 +1 部望。',
    incomeCoins: 3,
    photoUrl: './assets/cards_wizarding/wsp_322.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_322.webp',
    animFrames: 2,
    animStyle: 'moon',
    palette: ['#7e22ce', '#f472b6', '#f3e8ff']
  },
  {
    id: 'wsp_323', type: 'sponsor', number: 323,
    name: '德姆斯特朗雪山船坞', en: 'Durmstrang Mountain Dock', level: 3,
    tags: ['australia', 'rock'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '每次黄油啤酒休息：获得 +3 加隆航运交流资助。',
    effectText: '提供德姆斯特朗🔥与高地岩崖🪨标识，立即获得 +2 奇观度与 +1 部望。',
    incomeCoins: 3,
    photoUrl: './assets/cards_wizarding/wsp_323.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_323.webp',
    animFrames: 2,
    animStyle: 'moon',
    palette: ['#b45309', '#334155', '#fef3c7']
  },
  {
    id: 'wsp_324', type: 'sponsor', number: 324,
    name: '霍格莫德生物药剂铺', en: "Pippin's Potions", level: 3,
    tags: ['bear', 'rock'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '被动：每当你安置重甲巨兽🦏时，额外获得 +2 奇观度与 +2 加隆！',
    effectText: '提供重甲巨兽🦏与高地岩崖🪨标识，立即获得 +2 奇观度与 +1 部望。',
    passive: 'bear_boost',
    photoUrl: './assets/cards_wizarding/wsp_324.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_324.webp',
    animFrames: 2,
    animStyle: 'emerald',
    palette: ['#047857', '#6d28d9', '#d1fae5']
  },
  {
    id: 'wsp_325', type: 'sponsor', number: 325,
    name: '魔法部神秘生物司', en: 'Beast Division Secretariat', level: 4,
    tags: ['africa', 'australia'], prereqTags: [],
    appeal: 1, conservation: 1, rep: 1,
    incomeText: '每次黄油啤酒休息：获得 +2 加隆魔法部专项拨款。',
    effectText: '提供布斯巴顿⚜️与德姆斯特朗🔥标识，立即获得 +1 奇观、+1 保育、+1 部望与 +2 加隆。',
    immediateCoins: 2, incomeCoins: 2,
    photoUrl: './assets/cards_wizarding/wsp_325.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_325.webp',
    animFrames: 2,
    animStyle: 'arcane',
    palette: ['#1e3a8a', '#b45309', '#dbeafe']
  },
  {
    id: 'wsp_326', type: 'sponsor', number: 326,
    name: '国际巫师联合会', en: 'ICW Conservation Council', level: 4,
    tags: ['predator'], prereqTags: [],
    appeal: 3, conservation: 0, rep: 1,
    incomeText: '每次黄油啤酒休息：获得 +3 加隆国际魔法保育津贴。',
    effectText: '提供 1 个火龙猛兽标识 🐉，立即获得 +3 奇观度与 +1 部望。',
    incomeCoins: 3,
    photoUrl: './assets/cards_wizarding/wsp_326.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_326.webp',
    animFrames: 2,
    animStyle: 'gold',
    palette: ['#991b1b', '#ca8a04', '#fef3c7']
  },
  {
    id: 'wsp_327', type: 'sponsor', number: 327,
    name: '霍格沃茨图书馆禁书区', en: 'Restricted Section Archive', level: 5,
    tags: ['science', 'europe'], prereqTags: ['science'],
    appeal: 2, conservation: 2, rep: 1,
    incomeText: '终局时：若你拥有 ≥ 4 个魔研标识，额外获得 +2 保育评级！',
    effectText: '提供魔研✨与霍格沃茨🏰标识，立即获得 +2 奇观、+2 保育与 +1 部望！',
    endGameCheck: { tag: 'science', count: 4, conservation: 2 },
    photoUrl: './assets/cards_wizarding/wsp_327.jpg',
    animSpriteUrl: './assets/cards_wizarding_anim/wsp_327.webp',
    animFrames: 2,
    animStyle: 'arcane',
    palette: ['#581c87', '#9f1239', '#f3e8ff']
  }
];

export const WIZARDING_BASE_PROJECTS = [
  {
    id: 'wprj_base_species', type: 'project', isBase: true, number: 701,
    name: '神奇动物谱系多样性',
    desc: '保护区中拥有不同种类的神奇动物分类标识数量达标。',
    checkMode: 'distinct_categories', icon: '🐾',
    tiers: [
      { id: 't3', need: 5, label: '5种分类', conservation: 5 },
      { id: 't2', need: 4, label: '4种分类', conservation: 3 },
      { id: 't1', need: 3, label: '3种分类', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wprj_base_species.jpg',
    palette: ['#15803d', '#dcfce7']
  },
  {
    id: 'wprj_base_schools', type: 'project', isBase: true, number: 702,
    name: '国际魔法学院交流协定',
    desc: '拥有不同魔法学院/地域标识（含结盟学院锦旗）种数达标。',
    checkMode: 'distinct_continents', icon: '🏰',
    tiers: [
      { id: 't3', need: 5, label: '5所学院', conservation: 5 },
      { id: 't2', need: 4, label: '4所学院', conservation: 4 },
      { id: 't1', need: 3, label: '3所学院', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wprj_base_schools.jpg',
    palette: ['#6d28d9', '#f3e8ff']
  },
  {
    id: 'wprj_base_hogwarts', type: 'project', isBase: true, number: 703,
    name: '霍格沃茨禁林生态保育',
    desc: '统计你拥有的霍格沃茨标识总数。',
    checkMode: 'tag_count', targetTag: 'europe', icon: '🏰',
    tiers: [
      { id: 't3', need: 5, label: '5个霍格沃茨', conservation: 5 },
      { id: 't2', need: 4, label: '4个霍格沃茨', conservation: 4 },
      { id: 't1', need: 2, label: '2个霍格沃茨', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wprj_base_hogwarts.jpg',
    palette: ['#9f1239', '#ffe4e6']
  },
  {
    id: 'wprj_base_birds', type: 'project', isBase: true, number: 704,
    name: '魔法飞翼奇禽保护令',
    desc: '统计你拥有的飞翼奇禽标识总数。',
    checkMode: 'tag_count', targetTag: 'bird', icon: '🦅',
    tiers: [
      { id: 't3', need: 4, label: '4个飞翼', conservation: 5 },
      { id: 't2', need: 3, label: '3个飞翼', conservation: 4 },
      { id: 't1', need: 2, label: '2个飞翼', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wprj_base_birds.jpg',
    palette: ['#0284c7', '#e0f2fe']
  },
  {
    id: 'wprj_base_herbivore', type: 'project', isBase: true, number: 705,
    name: '神圣森林灵兽庇护令',
    desc: '统计你拥有的森林灵兽 🦄 标识总数。',
    checkMode: 'tag_count', targetTag: 'herbivore', icon: '🦄',
    tiers: [
      { id: 't3', need: 5, label: '5个灵兽', conservation: 5 },
      { id: 't2', need: 4, label: '4个灵兽', conservation: 4 },
      { id: 't1', need: 2, label: '2个灵兽', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wprj_base_herbivore.jpg',
    palette: ['#166534', '#dcfce7']
  },
  {
    id: 'wprj_base_primate', type: 'project', isBase: true, number: 706,
    name: '秘境智兽保育宪章',
    desc: '统计你拥有的秘境智兽 🐒 标识总数。',
    checkMode: 'tag_count', targetTag: 'primate', icon: '🐒',
    tiers: [
      { id: 't3', need: 4, label: '4个智兽', conservation: 5 },
      { id: 't2', need: 3, label: '3个智兽', conservation: 4 },
      { id: 't1', need: 2, label: '2个智兽', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wprj_base_primate.jpg',
    palette: ['#92400e', '#fef3c7']
  },
  {
    id: 'wprj_base_beauxbatons', type: 'project', isBase: true, number: 707,
    name: '布斯巴顿奇兽保育公约',
    desc: '统计你拥有的布斯巴顿学院标识总数。',
    checkMode: 'tag_count', targetTag: 'africa', icon: '🕊️',
    tiers: [
      { id: 't3', need: 5, label: '5个布斯巴顿', conservation: 5 },
      { id: 't2', need: 4, label: '4个布斯巴顿', conservation: 4 },
      { id: 't1', need: 2, label: '2个布斯巴顿', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wsp_311.jpg',
    palette: ['#2563eb', '#dbeafe']
  },
  {
    id: 'wprj_base_mahoutokoro', type: 'project', isBase: true, number: 708,
    name: '东方魔法所灵兽保护令',
    desc: '统计你拥有的魔法所标识总数。',
    checkMode: 'tag_count', targetTag: 'asia', icon: '🌸',
    tiers: [
      { id: 't3', need: 5, label: '5个魔法所', conservation: 5 },
      { id: 't2', need: 4, label: '4个魔法所', conservation: 4 },
      { id: 't1', need: 2, label: '2个魔法所', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wsp_322.jpg',
    palette: ['#7e22ce', '#f3e8ff']
  },
  {
    id: 'wprj_base_ilvermorny', type: 'project', isBase: true, number: 709,
    name: '北美伊法魔尼荒野公约',
    desc: '统计你拥有的伊法魔尼学院标识总数。',
    checkMode: 'tag_count', targetTag: 'americas', icon: '⚡',
    tiers: [
      { id: 't3', need: 5, label: '5个伊法魔尼', conservation: 5 },
      { id: 't2', need: 4, label: '4个伊法魔尼', conservation: 4 },
      { id: 't1', need: 2, label: '2个伊法魔尼', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wsp_312.jpg',
    palette: ['#b91c1c', '#fee2e2']
  },
  {
    id: 'wprj_base_durmstrang', type: 'project', isBase: true, number: 710,
    name: '德姆斯特朗北境保育令',
    desc: '统计你拥有的德姆斯特朗学院标识总数。',
    checkMode: 'tag_count', targetTag: 'australia', icon: '🔥',
    tiers: [
      { id: 't3', need: 5, label: '5个德姆斯特朗', conservation: 5 },
      { id: 't2', need: 4, label: '4个德姆斯特朗', conservation: 4 },
      { id: 't1', need: 2, label: '2个德姆斯特朗', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wsp_323.jpg',
    palette: ['#0f766e', '#ccfbf1']
  }
];

export const WIZARDING_DECK_PROJECTS = [
  {
    id: 'wprj_711', type: 'project', number: 711,
    name: '罗马尼亚火龙放归令',
    desc: '放归保护区内 1 只火龙猛兽 🐉 回自然龙穴：腾空围栏复用、倒扣基础奇观度并移入弃牌堆，额外 +1 📖 声望。',
    checkMode: 'release_animal', targetTag: 'predator', icon: '🐉',
    tiers: [
      { id: 't3', minSize: 4, maxSize: 5, need: '4-5格', label: '放归 4~5格', conservation: 5, rep: 1 },
      { id: 't2', minSize: 3, maxSize: 3, need: '3格',   label: '放归 3格',   conservation: 4, rep: 1 },
      { id: 't1', minSize: 1, maxSize: 2, need: '1-2格', label: '放归 1~2格', conservation: 3, rep: 1 }
    ],
    photoUrl: './assets/cards_wizarding/wiz_615.jpg',
    palette: ['#991b1b', '#fee2e2']
  },
  {
    id: 'wprj_712', type: 'project', number: 712,
    name: '龙裔蛇怪跨院繁育协定',
    desc: '跨院合作繁育：与对应魔法学院结盟 + 至少 2 个龙裔蛇怪标识即可认领该档位，获得 +2 🛡️ 保育评级与 +1 📖 声望。',
    checkMode: 'breeding_program', targetTag: 'reptile', icon: '🐍',
    tiers: [
      { id: 't3', partnerReq: 'europe',    tagReq: 'reptile', tagNeed: 2, need: '霍盟+2龙', label: '霍格沃茨结盟+2龙裔', conservation: 2, rep: 1 },
      { id: 't2', partnerReq: 'australia', tagReq: 'reptile', tagNeed: 2, need: '德盟+2龙', label: '德姆斯特朗结盟+2龙裔', conservation: 2, rep: 1 },
      { id: 't1', partnerReq: 'asia',      tagReq: 'reptile', tagNeed: 2, need: '魔盟+2龙', label: '魔法所结盟+2龙裔', conservation: 2, rep: 1 }
    ],
    photoUrl: './assets/cards_wizarding/wiz_616.jpg',
    palette: ['#3f6212', '#ecfccb']
  },
  {
    id: 'wprj_713', type: 'project', number: 713,
    name: '东方魔法所秘境放归',
    desc: '放归保护区内 1 只魔法所 🌸 奇兽回东方秘境：腾空围栏复用、倒扣基础奇观度并移入弃牌堆，额外 +1 📖 声望。',
    checkMode: 'release_animal', targetTag: 'asia', icon: '🌸',
    tiers: [
      { id: 't3', minSize: 4, maxSize: 5, need: '4-5格', label: '放归 4~5格', conservation: 5, rep: 1 },
      { id: 't2', minSize: 3, maxSize: 3, need: '3格',   label: '放归 3格',   conservation: 4, rep: 1 },
      { id: 't1', minSize: 1, maxSize: 2, need: '1-2格', label: '放归 1~2格', conservation: 3, rep: 1 }
    ],
    photoUrl: './assets/cards_wizarding/wiz_614.jpg',
    palette: ['#7e22ce', '#f3e8ff']
  },
  {
    id: 'wprj_714', type: 'project', number: 714,
    name: '魔法部高等魔研基金',
    desc: '统计你拥有的魔研标识总数（含魔法机构与支援卡）。',
    checkMode: 'tag_count', targetTag: 'science', icon: '✨',
    tiers: [
      { id: 't3', need: 5, label: '5个魔研', conservation: 5 },
      { id: 't2', need: 4, label: '4个魔研', conservation: 4 },
      { id: 't1', need: 2, label: '2个魔研', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wsp_308.jpg',
    palette: ['#6d28d9', '#f3e8ff']
  },
  {
    id: 'wprj_715', type: 'project', number: 715,
    name: '黑湖水栖奇兽协议',
    desc: '统计你拥有的黑湖水栖标识总数。',
    checkMode: 'tag_count', targetTag: 'water', icon: '💧',
    tiers: [
      { id: 't3', need: 4, label: '4个水栖', conservation: 5 },
      { id: 't2', need: 3, label: '3个水栖', conservation: 4 },
      { id: 't1', need: 2, label: '2个水栖', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wprj_715.jpg',
    palette: ['#0284c7', '#e0f2fe']
  },
  {
    id: 'wprj_716', type: 'project', number: 716,
    name: '北美伊法魔尼荒野放归',
    desc: '放归保护区内 1 只伊法魔尼 ⚡ 奇兽回北美荒野：腾空围栏复用、倒扣基础奇观度并移入弃牌堆，额外 +1 📖 声望。',
    checkMode: 'release_animal', targetTag: 'americas', icon: '🦅',
    tiers: [
      { id: 't3', minSize: 4, maxSize: 5, need: '4-5格', label: '放归 4~5格', conservation: 5, rep: 1 },
      { id: 't2', minSize: 3, maxSize: 3, need: '3格',   label: '放归 3格',   conservation: 4, rep: 1 },
      { id: 't1', minSize: 1, maxSize: 2, need: '1-2格', label: '放归 1~2格', conservation: 3, rep: 1 }
    ],
    photoUrl: './assets/cards_wizarding/wiz_625.jpg',
    palette: ['#991b1b', '#fee2e2']
  },
  {
    id: 'wprj_717', type: 'project', number: 717,
    name: '森林灵兽跨院繁育协定',
    desc: '跨院合作繁育：与对应魔法学院结盟 + 至少 2 个森林灵兽标识即可认领该档位，获得 +2 🛡️ 保育评级与 +1 📖 声望。',
    checkMode: 'breeding_program', targetTag: 'herbivore', icon: '🕊️',
    tiers: [
      { id: 't3', partnerReq: 'africa',   tagReq: 'herbivore', tagNeed: 2, need: '布盟+2灵', label: '布斯巴顿结盟+2灵兽', conservation: 2, rep: 1 },
      { id: 't2', partnerReq: 'europe',   tagReq: 'herbivore', tagNeed: 2, need: '霍盟+2灵', label: '霍格沃茨结盟+2灵兽', conservation: 2, rep: 1 },
      { id: 't1', partnerReq: 'americas', tagReq: 'herbivore', tagNeed: 2, need: '伊盟+2灵', label: '伊法魔尼结盟+2灵兽', conservation: 2, rep: 1 }
    ],
    photoUrl: './assets/cards_wizarding/wiz_636.jpg',
    palette: ['#2563eb', '#dbeafe']
  },
  {
    id: 'wprj_718', type: 'project', number: 718,
    name: '北欧德姆斯特朗龙裔研究',
    desc: '统计你拥有的德姆斯特朗学院标识总数。',
    checkMode: 'tag_count', targetTag: 'australia', icon: '🔥',
    tiers: [
      { id: 't3', need: 4, label: '4个德姆斯特朗', conservation: 5 },
      { id: 't2', need: 3, label: '3个德姆斯特朗', conservation: 4 },
      { id: 't1', need: 2, label: '2个德姆斯特朗', conservation: 2 }
    ],
    photoUrl: './assets/cards_wizarding/wiz_644.jpg',
    palette: ['#0f766e', '#ccfbf1']
  },
  {
    id: 'wprj_719', type: 'project', number: 719,
    name: '高地重甲巨兽放归令',
    desc: '放归保护区内 1 只重甲巨兽 🦏 回苏格兰高地：腾空围栏复用、倒扣基础奇观度并移入弃牌堆，额外 +1 📖 声望。',
    checkMode: 'release_animal', targetTag: 'bear', icon: '🦏',
    tiers: [
      { id: 't3', minSize: 4, maxSize: 5, need: '4-5格', label: '放归 4~5格', conservation: 5, rep: 1 },
      { id: 't2', minSize: 3, maxSize: 3, need: '3格',   label: '放归 3格',   conservation: 4, rep: 1 },
      { id: 't1', minSize: 1, maxSize: 2, need: '1-2格', label: '放归 1~2格', conservation: 3, rep: 1 }
    ],
    photoUrl: './assets/cards_wizarding/wprj_719.jpg',
    palette: ['#5c2d0c', '#f5ebe0']
  }
];

export const WIZARDING_FINAL_CARDS = [
  {
    id: 'wfin_01', name: '首席魔法生物学者', icon: '✨',
    desc: '终局结算时，根据你拥有的【魔研标识】数量获得额外保育评级：3个→+1，4个→+2，5个→+3，6+个→+4。',
    evaluate(player, helpers) {
      const cnt = helpers.countTag(player, 'science');
      const pts = cnt >= 6 ? 4 : cnt >= 5 ? 3 : cnt >= 4 ? 2 : cnt >= 3 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 个魔研标识 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_02', name: 'XXXXX 巨龙守护者', icon: '🐉',
    desc: '终局结算时，根据你保护区内已安置的【尺寸 ≥ 4 大型奇兽】数量获得保育评级：1只→+1，2只→+2，3只→+3，4+只→+4。',
    evaluate(player) {
      const cnt = player.zooAnimals.filter(a => (a.size || 0) >= 4).length;
      const pts = Math.min(4, cnt);
      return { conservation: pts, detail: `守护 ${cnt} 只大型奇兽 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_03', name: '无痕皮箱大师', icon: '🏗️',
    desc: '终局结算时，根据你版图上【已建造的六边形总格数】获得保育评级：14格→+1，18格→+2，22格→+3，26+格→+4。',
    evaluate(player) {
      const cnt = player.occupiedHexKeys.size;
      const pts = cnt >= 26 ? 4 : cnt >= 22 ? 3 : cnt >= 18 ? 2 : cnt >= 14 ? 1 : 0;
      return { conservation: pts, detail: `皮箱生态覆盖 ${cnt} 格 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_04', name: '魔法部荣誉勋章', icon: '📖',
    desc: '终局结算时，根据你的【魔法部声望】等级获得保育评级：6级→+1，9级→+2，12级→+3，15级→+4。',
    evaluate(player) {
      const r = player.reputation;
      const pts = r >= 15 ? 4 : r >= 12 ? 3 : r >= 9 ? 2 : r >= 6 ? 1 : 0;
      return { conservation: pts, detail: `魔法部声望达 ${r} 级 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_05', name: '国际保育公约领袖', icon: '🛡️',
    desc: '终局结算时，根据你已支持的【保育计划数量】获得保育评级：1项→+1，2项→+2，3项→+3，4+项→+4。',
    evaluate(player) {
      const cnt = player.supportedProjectsCount;
      const pts = Math.min(4, cnt);
      return { conservation: pts, detail: `支持 ${cnt} 项魔法保育计划 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_06', name: '魔法支援结盟大师', icon: '🏛️',
    desc: '终局结算时，根据你已打出的【魔法支援机构卡数量】获得保育评级：2张→+1，3张→+2，4张→+3，5+张→+4。',
    evaluate(player) {
      const cnt = player.sponsors.length;
      const pts = cnt >= 5 ? 4 : cnt >= 4 ? 3 : cnt >= 3 ? 2 : cnt >= 2 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 张支援机构卡 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_07', name: '温顺奇兽栖息地', icon: '🐾',
    desc: '终局结算时，根据你保护区内已安置的【尺寸 ≤ 2 或海格萌兽数量】获得保育评级：2只→+1，4只→+2，5只→+3，6+只→+4。',
    evaluate(player) {
      const cnt = player.zooAnimals.filter(a => (a.size || 0) <= 2 || a.reqPettingZoo).length;
      const pts = cnt >= 6 ? 4 : cnt >= 5 ? 3 : cnt >= 4 ? 2 : cnt >= 2 ? 1 : 0;
      return { conservation: pts, detail: `守护 ${cnt} 只小型/海格萌兽 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_08', name: '奇兽谱系全才', icon: '🧬',
    desc: '终局结算时，根据你保护区内拥有的【不同奇兽分类标识种类数】获得保育评级：4种→+1，5种→+2，6种→+3，7+种→+4。',
    evaluate(player, helpers) {
      const cats = ['predator', 'herbivore', 'bird', 'reptile', 'primate', 'bear', 'petting'];
      const cnt = cats.filter(c => helpers.countTag(player, c) > 0).length;
      const pts = cnt >= 7 ? 4 : cnt >= 6 ? 3 : cnt >= 5 ? 2 : cnt >= 4 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 种不同奇兽分类 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_09', name: '黑湖水栖守护者', icon: '💧',
    desc: '终局结算时，根据你拥有的【黑湖水栖标识 💧】总数获得保育评级：2个→+1，3个→+2，4个→+3，5+个→+4。',
    evaluate(player, helpers) {
      const cnt = helpers.countTag(player, 'water');
      const pts = cnt >= 5 ? 4 : cnt >= 4 ? 3 : cnt >= 3 ? 2 : cnt >= 2 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 个黑湖水栖标识 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_10', name: '四海魔法同盟', icon: '🤝',
    desc: '终局结算时，根据你拥有的【结盟魔法学院 + 魔法研究机构总数】获得保育评级：3个→+1，4个→+2，5个→+3，6+个→+4。',
    evaluate(player) {
      const cnt = (player.partners ? player.partners.length : 0) + (player.universities ? player.universities.length : 0);
      const pts = cnt >= 6 ? 4 : cnt >= 5 ? 3 : cnt >= 4 ? 2 : cnt >= 3 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 项学院结盟与魔法机构 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_11', name: '奇岩秘境保护区', icon: '🪨',
    desc: '终局结算时，根据你拥有的【岩石秘境标识 🪨】总数获得保育评级：2个→+1，3个→+2，4个→+3，5+个→+4。',
    evaluate(player, helpers) {
      const cnt = helpers.countTag(player, 'rock');
      const pts = cnt >= 5 ? 4 : cnt >= 4 ? 3 : cnt >= 3 ? 2 : cnt >= 2 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 个岩石秘境标识 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_12', name: '森林灵兽庇护所', icon: '🌿',
    desc: '终局结算时，根据你拥有的【森林灵兽标识 🌿】总数获得保育评级：3个→+1，4个→+2，5个→+3，6+个→+4。',
    evaluate(player, helpers) {
      const cnt = helpers.countTag(player, 'herbivore');
      const pts = cnt >= 6 ? 4 : cnt >= 5 ? 3 : cnt >= 4 ? 2 : cnt >= 3 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 个森林灵兽标识 (+${pts} 保育)` };
    }
  },
  {
    id: 'wfin_13', name: '霍格莫德游览胜地', icon: '🏛️',
    desc: '终局结算时，根据你保护区建成的【霍格莫德小铺 + 魔法观景亭总数】获得保育评级：3座→+1，4座→+2，5座→+3，6+座→+4。',
    evaluate(player) {
      const cnt = (player.buildings || []).filter(b => b.type === 'kiosk' || b.type === 'pavilion').length;
      const pts = cnt >= 6 ? 4 : cnt >= 5 ? 3 : cnt >= 4 ? 2 : cnt >= 3 ? 1 : 0;
      return { conservation: pts, detail: `建成 ${cnt} 座小铺与观景亭 (+${pts} 保育)` };
    }
  }
];

// ============================================================================
// 三、统一主题与扩展包解析器 (Active Pack & Theme Resolver)
// ============================================================================

export const THEME_PRESETS = {
  real_world: {
    id: 'real_world',
    name: '现代自然方舟',
    subtitle: '原版《方舟动物园》生态写实世界观（可自由勾选叠加《海洋世界与现代野化》扩展包）',
    heroBanner: './assets/ui_redesign_concept.jpg',
    cssClass: '',
    terms: {
      gameTitle: '方舟动物园',
      zoo: '动物园',
      appeal: '魅力',
      conservation: '保护',
      reputation: '声望',
      coin: '金币',
      breakName: '休息',
      partners: '合作园',
      universities: '大学',
      folder: '收藏夹',
      xtoken: 'X 标记',
      association: '协会',
      animalUnit: '动物'
    },
    defaultSeats: [
      { name: '达尔文',   type: 'human', aiLevel: 'standard', color: '#eab308', mapId: 'map_1', avatar: './assets/avatars/darwin.jpg' },
      { name: '珍·古道尔', type: 'ai',    aiLevel: 'standard', color: '#38bdf8', mapId: 'map_3', avatar: './assets/avatars/goodall.jpg' },
      { name: '林奈',     type: 'ai',    aiLevel: 'standard', color: '#f43f5e', mapId: 'map_0', avatar: './assets/avatars/linnaeus.jpg' },
      { name: '爱登堡',   type: 'ai',    aiLevel: 'standard', color: '#a855f7', mapId: 'map_c', avatar: './assets/avatars/attenborough.jpg' }
    ],
    buildingSpriteOverrides: {}
  },
  wizarding: {
    id: 'wizarding',
    name: '霍格沃茨 · 神奇动物在哪里',
    subtitle: '纽特的无痕伸展皮箱与禁林保护区：魔法部 X~XXXXX 危险评级、五大魔法学院锦旗与无痕伸展咒！',
    heroBanner: './assets/cards_wizarding/wsp_301.jpg',
    cssClass: 'theme-wizarding',
    terms: {
      gameTitle: '神奇动物在哪里',
      zoo: '魔法保护区',
      appeal: '奇观',
      conservation: '保育',
      reputation: '部望',
      coin: '加隆',
      breakName: '黄油啤酒',
      partners: '魔法学院',
      universities: '魔法机构',
      folder: '奇兽名录',
      xtoken: '时间沙粒',
      association: '魔法部',
      animalUnit: '奇兽'
    },
    defaultSeats: [
      { name: '纽特·斯卡曼德', type: 'human', aiLevel: 'standard', color: '#eab308', mapId: 'wiz_map_1', avatar: './assets/avatars/newt.jpg' },
      { name: '鲁伯·海格',     type: 'ai',    aiLevel: 'standard', color: '#38bdf8', mapId: 'wiz_map_3', avatar: './assets/avatars/hagrid.jpg' },
      { name: '阿不思·邓布利多', type: 'ai',  aiLevel: 'standard', color: '#f43f5e', mapId: 'wiz_map_0', avatar: './assets/avatars/dumbledore.jpg' },
      { name: '卢娜·洛夫古德',   type: 'ai',  aiLevel: 'standard', color: '#a855f7', mapId: 'wiz_map_9', avatar: './assets/avatars/luna.jpg' }
    ],
    buildingSpriteOverrides: {
      tower: 'wiz_tower',
      aviary: 'wiz_aviary',
      reptile_house: 'wiz_dragon_lair',
      petting_zoo: 'wiz_hagrid_hut',
      kiosk: 'wiz_hogsmeade',
      pavilion: 'wiz_pavilion'
    }
  }
};

// v3.4.3 起废除 32 张破坏性轮换，改用按人数动态缩放牌库；保留空集合导出以兼容历史引用
export const MARINE_ROTATION_OUT_IDS = new Set();

const MODERN_1P_TRIM = new Set([
  'ani_431', 'ani_446', 'ani_451', 'ani_455', 'ani_473', 'ani_476',
  'spo_205', 'spo_217', 'spo_224',
  'prj_117'
]);

const MARINE_2P_TRIM = new Set([
  'ani_433', 'ani_436', 'ani_431', 'ani_455', 'ani_473', 'ani_476',
  'spo_205', 'spo_217', 'spo_224', 'spo_212',
  'prj_114', 'prj_117', 'prj_118'
]);

const MARINE_1P_EXTRA_TRIM = new Set([
  'ani_402', 'ani_434', 'ani_446', 'ani_451', 'ani_452', 'ani_454',
  'spo_203', 'spo_221', 'spo_226',
  'mprj_153'
]);

const WIZARDING_1P_TRIM = new Set([
  'wiz_613', 'wiz_626', 'wiz_627', 'wiz_631', 'wiz_633', 'wiz_648',
  'wsp_317', 'wsp_320', 'wsp_321',
  'wprj_716'
]);

function makeDeckProfile(playerCount, animals, sponsors, deckProjects, baseProjects, finalCards) {
  return {
    playerCount,
    mainDeckTotal: animals.length + sponsors.length + deckProjects.length,
    animalsCount: animals.length,
    sponsorsCount: sponsors.length,
    deckProjectsCount: deckProjects.length,
    baseProjectsCount: baseProjects.length,
    finalCardsCount: finalCards.length,
    balanceTier: playerCount <= 2 ? 'optimal' : (playerCount === 3 ? 'adapted' : '4p_preview')
  };
}

// 按当前选择的 themeId、marineExpansion 与 playerCount 动态生成完整的游戏数据包
export function buildActivePack({ themeId = 'real_world', marineExpansion = false, playerCount = 2 } = {}) {
  const pCount = Math.max(1, Math.min(4, Number(playerCount) || 2));

  if (themeId === 'wizarding') {
    const fullAnimals = WIZARDING_BEASTS.map(c => ({ ...c, cutoutId: c.id }));
    const fullSponsors = WIZARDING_SPONSORS.map(c => ({ ...c }));
    const fullDeckProjects = WIZARDING_DECK_PROJECTS.map(c => ({ ...c }));
    const baseProjects = WIZARDING_BASE_PROJECTS.map(c => ({ ...c }));
    const finalCards = WIZARDING_FINAL_CARDS.map(c => ({ ...c }));

    const animals = pCount === 1 ? fullAnimals.filter(c => !WIZARDING_1P_TRIM.has(c.id)) : fullAnimals;
    const sponsors = pCount === 1 ? fullSponsors.filter(c => !WIZARDING_1P_TRIM.has(c.id)) : fullSponsors;
    const deckProjects = pCount === 1 ? fullDeckProjects.filter(c => !WIZARDING_1P_TRIM.has(c.id)) : fullDeckProjects;

    return {
      themeId: 'wizarding',
      marineExpansion: false,
      preset: THEME_PRESETS.wizarding,
      continents: WIZARDING_CONTINENTS,
      categories: WIZARDING_CATEGORIES,
      universities: WIZARDING_UNIVERSITIES,
      actionDefs: WIZARDING_ACTION_DEFS,
      buildingCatalog: WIZARDING_BUILDINGS,
      buildingShapes: BUILDING_SHAPES,
      maps: WIZARDING_MAPS,
      animals,
      sponsors,
      baseProjects,
      deckProjects,
      finalCards,
      fullAnimals,
      fullSponsors,
      fullDeckProjects,
      deckProfile: makeDeckProfile(pCount, animals, sponsors, deckProjects, baseProjects, finalCards)
    };
  }

  // 现代自然方舟版：应用逆向数值平衡修复（爱宠基础魅力归 0 防 0.96 超模；size 4 略减 1 币抹平性价比凹陷）
  const balancedBaseAnimals = ANIMAL_CARDS.map(c => {
    const copy = { ...c };
    if (copy.reqPettingZoo) {
      copy.appeal = 0; // 仅靠 petting_bonus 提供 +3*count (3+6+9=18)，消除 2.6x 超模
    } else if (copy.size === 4 && copy.cost >= 15) {
      copy.cost = copy.cost - 1; // 平衡 4 格大型动物性价比凹陷
    }
    return copy;
  });

  const baseSponsors = SPONSOR_CARDS.map(c => ({ ...c }));
  const baseDeckProjects = DECK_CONSERVATION_PROJECTS.map(c => ({ ...c }));
  const finalCards = FINAL_SCORING_CARDS.map(c => ({ ...c }));

  if (!marineExpansion) {
    const baseProjects = BASE_CONSERVATION_PROJECTS.map(c => ({ ...c }));
    const animals = pCount === 1 ? balancedBaseAnimals.filter(c => !MODERN_1P_TRIM.has(c.id)) : balancedBaseAnimals;
    const sponsors = pCount === 1 ? baseSponsors.filter(c => !MODERN_1P_TRIM.has(c.id)) : baseSponsors;
    const deckProjects = pCount === 1 ? baseDeckProjects.filter(c => !MODERN_1P_TRIM.has(c.id)) : baseDeckProjects;

    return {
      themeId: 'real_world',
      marineExpansion: false,
      preset: THEME_PRESETS.real_world,
      continents: CONTINENTS,
      categories: CATEGORIES,
      universities: UNIVERSITIES,
      actionDefs: ACTION_DEFS,
      buildingCatalog: BUILDING_CATALOG,
      buildingShapes: BUILDING_SHAPES,
      maps: ZOO_MAPS,
      animals,
      sponsors,
      baseProjects,
      deckProjects,
      finalCards,
      fullAnimals: balancedBaseAnimals,
      fullSponsors: baseSponsors,
      fullDeckProjects: baseDeckProjects,
      deckProfile: makeDeckProfile(pCount, animals, sponsors, deckProjects, baseProjects, finalCards)
    };
  }

  // 海洋世界扩展：全量叠加不删核心机制，按人数动态缩放（1P=100 / 2P=110 / 3~4P=123）
  const fullAnimals = [...balancedBaseAnimals, ...MARINE_ANIMALS.map(c => ({ ...c }))];
  const fullSponsors = [...baseSponsors, ...MARINE_SPONSORS.map(c => ({ ...c }))];
  const fullDeckProjects = [...baseDeckProjects, ...MARINE_PROJECTS.map(c => ({ ...c }))];
  const baseProjects = [...BASE_CONSERVATION_PROJECTS.map(c => ({ ...c })), { ...MARINE_BASE_PROJECT }];

  let animals = fullAnimals;
  let sponsors = fullSponsors;
  let deckProjects = fullDeckProjects;
  if (pCount === 2) {
    animals = fullAnimals.filter(c => !MARINE_2P_TRIM.has(c.id));
    sponsors = fullSponsors.filter(c => !MARINE_2P_TRIM.has(c.id));
    deckProjects = fullDeckProjects.filter(c => !MARINE_2P_TRIM.has(c.id));
  } else if (pCount === 1) {
    animals = fullAnimals.filter(c => !MARINE_2P_TRIM.has(c.id) && !MARINE_1P_EXTRA_TRIM.has(c.id));
    sponsors = fullSponsors.filter(c => !MARINE_2P_TRIM.has(c.id) && !MARINE_1P_EXTRA_TRIM.has(c.id));
    deckProjects = fullDeckProjects.filter(c => !MARINE_2P_TRIM.has(c.id) && !MARINE_1P_EXTRA_TRIM.has(c.id));
  }

  const marineActionDefs = {
    ...ACTION_DEFS,
    build: {
      ...ACTION_DEFS.build,
      lvl2Desc: '可建造多座不同建筑（总尺寸 ≤ X），解锁大型鸟舍(5格)、爬行馆(5格)、深海穹顶水族馆(5格)以及版图II级施工保护区！',
      upgradeBadges: ['单次可建多座不同建筑', '解锁鸟舍/爬行馆/深海水族馆', '解锁版图建造 II 特区']
    }
  };

  return {
    themeId: 'real_world',
    marineExpansion: true,
    preset: THEME_PRESETS.real_world,
    continents: { ...CONTINENTS },
    categories: { ...CATEGORIES, ...MARINE_EXTRA_CATEGORIES },
    universities: UNIVERSITIES,
    actionDefs: marineActionDefs,
    buildingCatalog: [...BUILDING_CATALOG, ...MARINE_EXTRA_BUILDINGS],
    buildingShapes: { ...BUILDING_SHAPES, ...MARINE_EXTRA_SHAPES },
    maps: [...ZOO_MAPS, MARINE_MAP_C],
    animals,
    sponsors,
    baseProjects,
    deckProjects,
    finalCards,
    fullAnimals,
    fullSponsors,
    fullDeckProjects,
    deckProfile: makeDeckProfile(pCount, animals, sponsors, deckProjects, baseProjects, finalCards)
  };
}
