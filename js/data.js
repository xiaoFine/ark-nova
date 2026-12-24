// ============================================================================
// 《方舟动物园》Ark Nova — 核心数据库 (卡牌、版图、轨道、行动卡、计分表)
// ============================================================================

export const CONTINENTS = {
  africa:    { id: 'africa',    name: '非洲',   en: 'Africa',    color: '#d97706', bg: '#fef3c7', icon: '🌍', short: '非' },
  europe:    { id: 'europe',    name: '欧洲',   en: 'Europe',    color: '#1d4ed8', bg: '#dbeafe', icon: '🏛️', short: '欧' },
  asia:      { id: 'asia',      name: '亚洲',   en: 'Asia',      color: '#047857', bg: '#d1fae5', icon: '🎋', short: '亚' },
  americas:  { id: 'americas',  name: '美洲',   en: 'Americas',  color: '#b91c1c', bg: '#fee2e2', icon: '🏔️', short: '美' },
  australia: { id: 'australia', name: '大洋洲', en: 'Australia', color: '#c2410c', bg: '#ffedd5', icon: '🦘', short: '澳' }
};

export const CATEGORIES = {
  predator:  { id: 'predator',  name: '食肉动物', color: '#991b1b', bg: '#fee2e2', icon: '🦁' },
  herbivore: { id: 'herbivore', name: '食草动物', color: '#166534', bg: '#dcfce7', icon: '🌿' },
  bird:      { id: 'bird',      name: '鸟类',     color: '#0369a1', bg: '#e0f2fe', icon: '🦅' },
  reptile:   { id: 'reptile',   name: '爬行动物', color: '#3f6212', bg: '#ecfccb', icon: '🦎' },
  primate:   { id: 'primate',   name: '灵长类',   color: '#92400e', bg: '#fef3c7', icon: '🦍' },
  bear:      { id: 'bear',      name: '熊科',     color: '#5c2d0c', bg: '#f5ebe0', icon: '🐻' },
  petting:   { id: 'petting',   name: '爱宠动物', color: '#9d174d', bg: '#fce7f3', icon: '🐐' },
  science:   { id: 'science',   name: '科研标识', color: '#0f766e', bg: '#ccfbf1', icon: '🔬' },
  water:     { id: 'water',     name: '水域需求', color: '#0284c7', bg: '#e0f2fe', icon: '💧' },
  rock:      { id: 'rock',      name: '岩石需求', color: '#57534e', bg: '#e7e5e4', icon: '🪨' }
};

export const UNIVERSITIES = [
  {
    id: 'uni_rep_sci',
    name: '自然科学大学',
    desc: '立即获得 +1 声望 📖 与 +1 科研标识 🔬',
    rep: 1,
    tags: ['science'],
    handLimit: 0,
    color: '#0f766e'
  },
  {
    id: 'uni_rep2',
    name: '皇家动物学院',
    desc: '立即获得 +2 声望 📖',
    rep: 2,
    tags: [],
    handLimit: 0,
    color: '#1d4ed8'
  },
  {
    id: 'uni_hand_sci',
    name: '生态管理研究院',
    desc: '休息时手牌上限提升至 5 张，并获得 +1 科研标识 🔬',
    rep: 0,
    tags: ['science', 'science'],
    handLimit: 5,
    color: '#7e22ce'
  }
];

export const ACTION_DEFS = {
  cards: {
    id: 'cards',
    name: '卡牌',
    en: 'CARDS',
    icon: '📖',
    accent: '#0284c7',
    lvl1Art: './assets/actions/act_cards_l1.jpg',
    lvl2Art: './assets/actions/act_cards_l2.jpg',
    lvl1Desc: '推进咖啡杯2格。依强度X从牌库抽牌并弃牌；强度5可改为直接拿取(Snap)展示区声望范围内的1张牌。',
    lvl2Desc: '推进咖啡杯2格。可在强度3+直接拿取展示区牌；从牌库抽牌数量+1，且可在声望范围内从展示区抓牌！声望上限解锁至15。',
    upgradeBadges: ['声望上限解锁至 15', '收藏夹混合自选抓牌', '强度 3+ 直接截胡']
  },
  build: {
    id: 'build',
    name: '建造',
    en: 'BUILD',
    icon: '🏗️',
    accent: '#b45309',
    lvl1Art: './assets/actions/act_build_l1.jpg',
    lvl2Art: './assets/actions/act_build_l2.jpg',
    lvl1Desc: '支付 2💰/格，建造1座最大尺寸 ≤ X 的标准围栏、爱宠动物园(3格)、售货亭(1格)或凉亭(1格)。',
    lvl2Desc: '可建造多座不同建筑（总尺寸 ≤ X），解锁大型鸟舍(5格)、爬行馆(5格)以及版图II级施工保护区！',
    upgradeBadges: ['单次可建多座不同建筑', '解锁大型鸟舍与爬行馆', '解锁版图建造 II 特区']
  },
  animals: {
    id: 'animals',
    name: '动物',
    en: 'ANIMALS',
    icon: '🐾',
    accent: '#ca8a04',
    lvl1Art: './assets/actions/act_animals_l1.jpg',
    lvl2Art: './assets/actions/act_animals_l2.jpg',
    lvl1Desc: '从手牌打出动物入驻空围栏（强度 2~4 打出 1 张；强度 5 可打出至多 2 张）。',
    lvl2Desc: '强度 3~4 打出1张，强度 5 打出2张；可直接从中央展示区(声望范围内，额外支付展位费)打出动物，并获得+1声望(强度5)！',
    upgradeBadges: ['解锁 II 级旗舰动物卡', '可从收藏夹直接引进', '强度 5 额外 +1 声望']
  },
  association: {
    id: 'association',
    name: '协会',
    en: 'ASSOCIATION',
    icon: '🤝',
    accent: '#0f766e',
    lvl1Art: './assets/actions/act_association_l1.jpg',
    lvl2Art: './assets/actions/act_association_l2.jpg',
    lvl1Desc: '派遣1名协会员工执行强度 ≤ X 的协会任务：2(+2声望) / 3(合作动物园) / 4(合作大学) / 5(支持保护项目)。',
    lvl2Desc: '可执行多个不同任务(总等级 ≤ X)，可直接从手牌打出并支持保护项目，且每次行动后若金币充足可弹出捐款选择，换取 +1🛡️ 保护点数并解锁 1 项版图每轮/即时奖励！',
    upgradeBadges: ['手牌直出并支持保护项目', '每次行动可捐款换 +1 保护']
  },
  sponsors: {
    id: 'sponsors',
    name: '赞助商',
    en: 'SPONSORS',
    icon: '🏛️',
    accent: '#1d4ed8',
    lvl1Art: './assets/actions/act_sponsors_l1.jpg',
    lvl2Art: './assets/actions/act_sponsors_l2.jpg',
    lvl1Desc: '从手牌打出1张等级 ≤ X 的赞助商卡；或放弃出牌改为推进咖啡杯 X 格并获得 X 金币 💰。',
    lvl2Desc: '可从手牌或展示区打出总等级 ≤ X+1 的多张赞助商卡；或推进咖啡杯 X 格并获得 2X 金币 💰！',
    upgradeBadges: ['等级上限 X+1 且可出多张', '可从收藏夹直接打出', '休息筹款收益翻倍 (2X)']
  }
};

// 卡牌行动抽牌/保留表
export const CARDS_TABLE_L1 = {
  1: { draw: 1, keep: 0, discardExisting: 1, canSnap: false }, // 抽1弃1
  2: { draw: 1, keep: 1, discardExisting: 0, canSnap: false }, // 抽1留1
  3: { draw: 2, keep: 1, discardExisting: 0, canSnap: false }, // 抽2弃1
  4: { draw: 2, keep: 2, discardExisting: 0, canSnap: false }, // 抽2留2
  5: { draw: 3, keep: 2, discardExisting: 0, canSnap: true  }  // 抽3弃1 或 Snap
};

export const CARDS_TABLE_L2 = {
  1: { draw: 1, keep: 1, discardExisting: 0, canSnap: false },
  2: { draw: 2, keep: 1, discardExisting: 0, canSnap: false },
  3: { draw: 2, keep: 2, discardExisting: 0, canSnap: true  },
  4: { draw: 3, keep: 2, discardExisting: 0, canSnap: true  },
  5: { draw: 4, keep: 3, discardExisting: 0, canSnap: true  }
};

// 双轨交汇公式 (还原《方舟动物园》原版计分版图)
// 保护轨 0 对应魅力上限 114；保护 1~10 每格跨越 2 格魅力 (112..94)；保护 11+ 每格跨越 3 格魅力 (91, 88, 85...)
export function getCrossoverAppeal(conservation) {
  const c = Math.max(0, Math.min(41, conservation));
  if (c <= 10) {
    return 114 - c * 2;
  }
  return 94 - (c - 10) * 3;
}

// 魅力轨 -> 休息阶段基础收入表 (忠实还原原版版图曲线)
export function getAppealIncome(appeal) {
  if (appeal <= 0) return 5;
  if (appeal <= 15) return 5 + Math.floor((appeal + 1) / 2); // 5 -> 13
  if (appeal <= 35) return 13 + Math.floor((appeal - 15) / 3); // 13 -> 19
  if (appeal <= 65) return 19 + Math.floor((appeal - 35) / 4); // 19 -> 26
  if (appeal <= 95) return 26 + Math.floor((appeal - 65) / 5); // 26 -> 32
  return 32 + Math.floor((appeal - 95) / 6);
}

// 声望轨 -> 可触及的中央展示区最大槽位 (1~6，严格对齐实体版图声望轨)
export function getReputationReach(rep) {
  if (rep <= 1) return 1;
  if (rep <= 3) return 2;
  if (rep <= 6) return 3;
  if (rep <= 9) return 4;
  if (rep <= 12) return 5;
  return 6;
}

// 捐款价格表 (协会 II 级特权：5 个单占方块槽位 [2, 5, 7, 10, 12] 均解锁 1 项版图奖励；5 格占满后溢出固定 12 金币仅 +1 保护点、不再解锁版图奖励)
export const DONATION_COSTS = [2, 5, 7, 10, 12];
export const DONATION_OVERFLOW_COST = 12;

// 建筑几何形状库 (Axial 相对坐标 [dq, dr] — 严格还原原版实体桌游唯一固定刀模，仅支持 60° 旋转)
export const BUILDING_SHAPES = {
  kiosk:         [[[0, 0]]],
  pavilion:      [[[0, 0]]],
  enc_1:         [[[0, 0]]],
  enc_2:         [[[0, 0], [1, 0]]],
  enc_3:         [[[0, 0], [1, 0], [0, 1]]],                    // 官方唯一 3 格正三角刀模
  petting_zoo:   [[[0, 0], [1, 0], [0, 1]]],                    // 官方唯一 3 格正三角刀模
  enc_4:         [[[0, 0], [1, 0], [0, 1], [1, -1]]],           // 官方唯一 4 格紧凑菱形刀模
  enc_5:         [[[0, 0], [0, -1], [0, 1], [-1, 0], [-1, 1]]], // 官方唯一 5 格 2+3 梯形刀模
  aviary:        [[[0, 0], [0, -1], [0, 1], [-1, 0], [-1, 1]]], // 官方 5 格大鸟舍 2+3 梯形刀模
  reptile_house: [[[0, 0], [0, -1], [0, 1], [-1, 0], [-1, 1]]]  // 官方 5 格爬行馆 2+3 梯形刀模
};

export const BUILDING_CATALOG = [
  { type: 'enc_1',         name: '1格小型围栏',   size: 1, cost: 2,  reqLvl2: false, capacity: 1, icon: '🟩', desc: '可容纳尺寸需求为 1 的动物' },
  { type: 'enc_2',         name: '2格中型围栏',   size: 2, cost: 4,  reqLvl2: false, capacity: 1, icon: '🌿', desc: '可容纳尺寸需求 ≤ 2 的动物' },
  { type: 'enc_3',         name: '3格标准围栏',   size: 3, cost: 6,  reqLvl2: false, capacity: 1, icon: '🌳', desc: '可容纳尺寸需求 ≤ 3 的动物（支持 60° 旋转放置）' },
  { type: 'enc_4',         name: '4格大型围栏',   size: 4, cost: 8,  reqLvl2: false, capacity: 1, icon: '🏞️', desc: '可容纳尺寸需求 ≤ 4 的大型野生动物' },
  { type: 'enc_5',         name: '5格巨兽保护区', size: 5, cost: 10, reqLvl2: false, capacity: 1, icon: '⛰️', desc: '可容纳尺寸需求 ≤ 5 的顶级巨兽' },
  { type: 'petting_zoo',   name: '爱宠动物园',    size: 3, cost: 6,  reqLvl2: false, capacity: 3, icon: '🐐', desc: '限建1座(3格)，最多可共同容纳 3 只爱宠动物！' },
  { type: 'kiosk',         name: '售货亭',        size: 1, cost: 2,  reqLvl2: false, capacity: 0, icon: '🏪', desc: '每次休息阶段，相邻每座已入驻围栏/特殊建筑提供 +1💰（不可与其它售货亭相邻）' },
  { type: 'pavilion',      name: '观景凉亭',      size: 1, cost: 2,  reqLvl2: false, capacity: 0, icon: '🏛️', desc: '建成时立即获得 +1 🎟️ 魅力值' },
  { type: 'reptile_house', name: '热带爬行馆',    size: 5, cost: 10, reqLvl2: true,  capacity: 5, icon: '🦎', desc: '【需建造II级】限建1座(5格)，共提供5格舱位供多只爬行动物共同入驻！' },
  { type: 'aviary',        name: '穹顶大鸟舍',    size: 5, cost: 10, reqLvl2: true,  capacity: 5, icon: '🦅', desc: '【需建造II级】限建1座(5格)，共提供5格舱位供多只鸟类共同入驻！' }
];

import { OFFICIAL_ZOO_MAPS } from './maps.js';
export { OFFICIAL_ZOO_MAPS as ZOO_MAPS };

// ============================================================================
// 动物卡牌库 (54 张真实野生动物，涵盖各大洲与食肉/食草/鸟类/爬行/灵长/熊/爱宠)
// photoUrl 采用高可靠 Wikimedia Commons Special:FilePath 实拍野生动物摄影，配合本地写实油画级 Canvas 渲染兜底
// ============================================================================
export const ANIMAL_CARDS = [
  // --- 食肉动物 PREDATORS ---
  {
    id: 'ani_401', type: 'animal', number: 401,
    name: '西伯利亚虎', latin: 'Panthera tigris altaica',
    cost: 21, size: 4, water: 1, rock: 0,
    continent: 'asia', category: 'predator', extraTags: [],
    prereqTags: ['predator'], reqPartner: 'asia', reqAnimLvl2: true,
    appeal: 9, conservation: 1, rep: 1,
    ability: { id: 'extra_action', action: 'choose', title: '百兽果敢', desc: '本次动物行动结束后，本回合立即免费额外执行 1 次任意行动卡！' },
    photoUrl: './assets/cards/ani_401.jpg',
    palette: ['#d97706', '#1e293b', '#f8fafc']
  },
  {
    id: 'ani_402', type: 'animal', number: 402,
    name: '非洲狮', latin: 'Panthera leo',
    cost: 18, size: 4, water: 0, rock: 1,
    continent: 'africa', category: 'predator', extraTags: [],
    prereqTags: ['predator'], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 0, rep: 0,
    ability: { id: 'hypnosis', val: 3, title: '王者凝视 3', desc: '指定 1 名魅力≥5且魅力高于你的对手：借用其 1~3 号槽中的 1 张行动卡立即执行 1 次行动，并将其该行动卡滑回 1 号位（单人模式补偿 +2 ✖️ 标记）。' },
    photoUrl: './assets/cards/ani_402.jpg',
    palette: ['#ca8a04', '#78350f', '#fef08a']
  },
  {
    id: 'ani_403', type: 'animal', number: 403,
    name: '雪豹', latin: 'Panthera uncia',
    cost: 16, size: 3, water: 0, rock: 2,
    continent: 'asia', category: 'predator', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 1, rep: 0,
    ability: { id: 'jumping', val: 3, title: '岩壁飞跃 3', desc: '推进咖啡休息条 3 格并立即获得 +3 💰 金币（若推满触发休息额外获 +1 ✖️ 标记）。' },
    photoUrl: './assets/cards/ani_403.jpg',
    palette: ['#94a3b8', '#334155', '#f1f5f9']
  },
  {
    id: 'ani_404', type: 'animal', number: 404,
    name: '猎豹', latin: 'Acinonyx jubatus',
    cost: 14, size: 4, water: 0, rock: 0,
    continent: 'africa', category: 'predator', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 0,
    ability: { id: 'boost', action: 'choose', title: '疾驰振奋', desc: '任选你的 1 张行动卡，将其直接推升至 5 号满蓄位（或移回 1 号位）！' },
    photoUrl: './assets/cards/ani_404.jpg',
    palette: ['#eab308', '#422006', '#fef9c3']
  },
  {
    id: 'ani_405', type: 'animal', number: 405,
    name: '欧亚灰狼', latin: 'Canis lupus',
    cost: 12, size: 3, water: 0, rock: 0,
    continent: 'europe', category: 'predator', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 0,
    ability: { id: 'predator', val: 3, title: '狼群狩猎 3', desc: '翻开牌库顶 3 张牌，可将其中 1 张动物牌加入手牌。' },
    photoUrl: './assets/cards/ani_405.jpg',
    palette: ['#64748b', '#1e293b', '#cbd5e1']
  },
  {
    id: 'ani_406', type: 'animal', number: 406,
    name: '耳廓狐', latin: 'Vulpes zerda',
    cost: 7, size: 1, water: 0, rock: 0,
    continent: 'africa', category: 'predator', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    ability: { id: 'clever', val: 1, title: '机敏', desc: '选择你的任意 1 张行动卡，将其滑移至 1 号槽位（重排冷却）！' },
    photoUrl: './assets/cards/ani_406.jpg',
    palette: ['#f59e0b', '#92400e', '#ffedd5']
  },
  {
    id: 'ani_407', type: 'animal', number: 407,
    name: '袋獾 (塔斯马尼亚恶魔)', latin: 'Sarcophilus harrisii',
    cost: 11, size: 2, water: 0, rock: 0,
    continent: 'australia', category: 'predator', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'scavenging', val: 4, title: '荒野食腐 4', desc: '从弃牌堆随机检视最多 4 张牌，任选其中 1 张捞回手牌。' },
    photoUrl: './assets/cards/ani_407.jpg',
    palette: ['#1e293b', '#dc2626', '#f8fafc']
  },
  {
    id: 'ani_408', type: 'animal', number: 408,
    name: '美洲豹', latin: 'Panthera onca',
    cost: 15, size: 3, water: 1, rock: 0,
    continent: 'americas', category: 'predator', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 1,
    ability: { id: 'predator', val: 3, title: '雨林伏击 3', desc: '翻开牌库顶 3 张牌，可将其中 1 张动物牌加入手牌。' },
    photoUrl: './assets/cards/ani_408.jpg',
    palette: ['#d97706', '#14532d', '#fef08a']
  },

  // --- 熊科 BEARS ---
  {
    id: 'ani_411', type: 'animal', number: 411,
    name: '大熊猫', latin: 'Ailuropoda melanoleuca',
    cost: 22, size: 3, water: 0, rock: 0,
    continent: 'asia', category: 'bear', extraTags: ['herbivore'],
    prereqTags: ['science'], reqPartner: 'asia', reqAnimLvl2: false,
    appeal: 8, conservation: 2, rep: 1,
    ability: { id: 'resistance', val: 2, title: '国宝坚韧', desc: '从终局计分卡牌堆顶抽 2 张终局卡，任选保留 1 张加入你的终局目标（终局可同时结算你保留的全部终局卡）！' },
    photoUrl: './assets/cards/ani_411.jpg',
    palette: ['#18181b', '#f8fafc', '#15803d']
  },
  {
    id: 'ani_412', type: 'animal', number: 412,
    name: '北极熊', latin: 'Ursus maritimus',
    cost: 23, size: 5, water: 2, rock: 0,
    continent: 'americas', category: 'bear', extraTags: ['predator'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: true,
    appeal: 10, conservation: 1, rep: 0,
    ability: { id: 'full_throated', val: 1, title: '极地高歌', desc: '立即免费招募 1 名新的协会员工（若员工已满 4 名则改为获得 +4 💰 金币）。' },
    photoUrl: './assets/cards/ani_412.jpg',
    palette: ['#e0f2fe', '#0284c7', '#ffffff']
  },
  {
    id: 'ani_413', type: 'animal', number: 413,
    name: '欧洲棕熊', latin: 'Ursus arctos',
    cost: 15, size: 4, water: 0, rock: 1,
    continent: 'europe', category: 'bear', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 0,
    ability: { id: 'digging', val: 2, title: '林地挖掘 2', desc: '最多执行 2 次：淘汰收藏夹 1 张牌并补牌刷新，或弃 1 张手牌从牌库抽 1 张新牌。' },
    photoUrl: './assets/cards/ani_413.jpg',
    palette: ['#78350f', '#451a03', '#fde68a']
  },
  {
    id: 'ani_414', type: 'animal', number: 414,
    name: '考拉 (树袋熊)', latin: 'Phascolarctos cinereus',
    cost: 13, size: 2, water: 0, rock: 0,
    continent: 'australia', category: 'bear', extraTags: ['herbivore'],
    prereqTags: ['australia'], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 1,
    ability: { id: 'pouch', val: 1, title: '桉树育儿袋 1', desc: '可从手牌垫入 1 张牌于此动物下，立即获得 +2 🎟️ 魅力！' },
    photoUrl: './assets/cards/ani_414.jpg',
    palette: ['#64748b', '#166534', '#e2e8f0']
  },
  {
    id: 'ani_415', type: 'animal', number: 415,
    name: '小熊猫', latin: 'Ailurus fulgens',
    cost: 10, size: 2, water: 0, rock: 0,
    continent: 'asia', category: 'bear', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'clever', val: 1, title: '灵巧攀爬', desc: '选择你的任意 1 张行动卡，将其滑移至 1 号槽位！' },
    photoUrl: './assets/cards/ani_415.jpg',
    palette: ['#c2410c', '#431407', '#fef3c7']
  },

  // --- 食草动物 HERBIVORES ---
  {
    id: 'ani_421', type: 'animal', number: 421,
    name: '非洲草原象', latin: 'Loxodonta africana',
    cost: 26, size: 5, water: 1, rock: 0,
    continent: 'africa', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: 'africa', reqAnimLvl2: true,
    appeal: 11, conservation: 1, rep: 1,
    ability: { id: 'resistance', val: 2, title: '巨象坚韧', desc: '从终局计分卡牌堆顶抽 2 张终局卡，任选保留 1 张加入你的终局目标（终局可同时结算你保留的全部终局卡）！' },
    photoUrl: './assets/cards/ani_421.jpg',
    palette: ['#57534e', '#a8a29e', '#fef3c7']
  },
  {
    id: 'ani_422', type: 'animal', number: 422,
    name: '南方白犀牛', latin: 'Ceratotherium simum',
    cost: 22, size: 5, water: 0, rock: 1,
    continent: 'africa', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 1, rep: 0,
    ability: { id: 'assertion', val: 1, title: '铁甲威慑', desc: '检视开局未翻出而退回游戏盒的剩余基础保护项目，任选其中 1 张加入手牌！' },
    photoUrl: './assets/cards/ani_422.jpg',
    palette: ['#78716c', '#44403c', '#e7e5e4']
  },
  {
    id: 'ani_423', type: 'animal', number: 423,
    name: '网纹长颈鹿', latin: 'Giraffa reticulata',
    cost: 16, size: 4, water: 0, rock: 0,
    continent: 'africa', category: 'herbivore', extraTags: [],
    prereqTags: ['herbivore'], reqPartner: null, reqAnimLvl2: false,
    appeal: 7, conservation: 0, rep: 1,
    ability: { id: 'perception', val: 4, title: '远眺视野 4', desc: '检视牌库顶 4 张牌，任选 1 张加入手牌！' },
    photoUrl: './assets/cards/ani_423.jpg',
    palette: ['#d97706', '#78350f', '#fef3c7']
  },
  {
    id: 'ani_424', type: 'animal', number: 424,
    name: '美洲野牛', latin: 'Bison bison',
    cost: 15, size: 4, water: 0, rock: 0, flock: true,
    continent: 'americas', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 0,
    ability: { id: 'pack', val: 'herbivore', title: '草原兽群', desc: '你的动物园中每有 1 个食草动物标识（含本卡），额外获得 +1 🎟️ 魅力（最多+4）。' },
    photoUrl: './assets/cards/ani_424.jpg',
    palette: ['#5c2d0c', '#3f6212', '#fef08a']
  },
  {
    id: 'ani_425', type: 'animal', number: 425,
    name: '红大袋鼠', latin: 'Osphranter rufus',
    cost: 13, size: 3, water: 0, rock: 0, flock: true,
    continent: 'australia', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 0,
    ability: { id: 'pouch', val: 2, title: '双倍育儿袋 2', desc: '可从手牌垫入最多 2 张牌于此动物下，每张提供 +2 🎟️ 魅力！' },
    photoUrl: './assets/cards/ani_425.jpg',
    palette: ['#c2410c', '#7c2d12', '#fed7aa']
  },
  {
    id: 'ani_426', type: 'animal', number: 426,
    name: '阿尔卑斯羱羊', latin: 'Capra ibex',
    cost: 11, size: 2, water: 0, rock: 1, flock: true,
    continent: 'europe', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 0,
    ability: { id: 'jumping', val: 2, title: '峭壁跳跃 2', desc: '推进咖啡休息条 2 格并立即获得 +2 💰 金币（若推满触发休息额外获 +1 ✖️ 标记）；群居合住。' },
    photoUrl: './assets/cards/ani_426.jpg',
    palette: ['#78716c', '#334155', '#f1f5f9']
  },
  {
    id: 'ani_427', type: 'animal', number: 427,
    name: '河马', latin: 'Hippopotamus amphibius',
    cost: 19, size: 4, water: 2, rock: 0,
    continent: 'africa', category: 'herbivore', extraTags: ['water'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 0, rep: 0,
    ability: { id: 'assertion', val: 1, title: '水域威慑', desc: '检视开局未翻出而退回游戏盒的剩余基础保护项目，任选其中 1 张加入手牌！' },
    photoUrl: './assets/cards/ani_427.jpg',
    palette: ['#475569', '#0284c7', '#e0f2fe']
  },
  {
    id: 'ani_428', type: 'animal', number: 428,
    name: '马来貘', latin: 'Tapirus indicus',
    cost: 12, size: 3, water: 1, rock: 0, flock: true,
    continent: 'asia', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 1,
    ability: { id: 'sprint', val: 2, title: '林间潜行 2', desc: '从牌库抽 2 张牌，保留 1 张加入手牌。' },
    photoUrl: './assets/cards/ani_428.jpg',
    palette: ['#1e293b', '#f8fafc', '#166534']
  },

  // --- 灵长类 PRIMATES ---
  {
    id: 'ani_431', type: 'animal', number: 431,
    name: '西部低地大猩猩', latin: 'Gorilla gorilla gorilla',
    cost: 20, size: 4, water: 0, rock: 0,
    continent: 'africa', category: 'primate', extraTags: [],
    prereqTags: ['primate'], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 1, rep: 0,
    ability: { id: 'hypnosis', val: 3, title: '银背震慑 3', desc: '指定 1 名魅力≥5且魅力高于你的对手：借用其 1~3 号槽中的 1 张行动卡立即执行 1 次行动，并将其该行动卡滑回 1 号位（单人模式补偿 +2 ✖️ 标记）。' },
    photoUrl: './assets/cards/ani_431.jpg',
    palette: ['#27272a', '#52525b', '#d4d4d8']
  },
  {
    id: 'ani_432', type: 'animal', number: 432,
    name: '婆罗洲红毛猩猩', latin: 'Pongo pygmaeus',
    cost: 18, size: 3, water: 0, rock: 0,
    continent: 'asia', category: 'primate', extraTags: [],
    prereqTags: ['science'], reqPartner: null, reqAnimLvl2: false,
    appeal: 7, conservation: 1, rep: 1,
    ability: { id: 'multiplier', action: 'build', title: '林冠筑巢 ×2', desc: '在你的【建造】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards/ani_432.jpg',
    palette: ['#b45309', '#7c2d12', '#fde68a']
  },
  {
    id: 'ani_433', type: 'animal', number: 433,
    name: '黑猩猩', latin: 'Pan troglodytes',
    cost: 15, size: 3, water: 0, rock: 0,
    continent: 'africa', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 1,
    ability: { id: 'multiplier', action: 'cards', title: '灵智工具 ×2', desc: '在你的【卡牌】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards/ani_433.jpg',
    palette: ['#292524', '#78350f', '#f5f5f4']
  },
  {
    id: 'ani_434', type: 'animal', number: 434,
    name: '环尾狐猴', latin: 'Lemur catta',
    cost: 11, size: 2, water: 0, rock: 0,
    continent: 'africa', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 0,
    ability: { id: 'pilfering', title: '顺手牵羊', desc: '指定 1 名魅力≥5且在魅力或保护轨领先你的对手：由其选择支付给你 5 💰，或让你随机抽取其 1 张手牌（单人模式获得 5 💰）。' },
    photoUrl: './assets/cards/ani_434.jpg',
    palette: ['#71717a', '#18181b', '#fafafa']
  },
  {
    id: 'ani_435', type: 'animal', number: 435,
    name: '川金丝猴', latin: 'Rhinopithecus roxellana',
    cost: 15, size: 3, water: 0, rock: 1,
    continent: 'asia', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 1, rep: 0,
    ability: { id: 'multiplier', action: 'animals', title: '猴群协力 ×2', desc: '在你的【动物】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards/ani_435.jpg',
    palette: ['#ea580c', '#38bdf8', '#fef3c7']
  },
  {
    id: 'ani_436', type: 'animal', number: 436,
    name: '松鼠猴', latin: 'Saimiri sciureus',
    cost: 8, size: 1, water: 0, rock: 0,
    continent: 'americas', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    ability: { id: 'multiplier', action: 'sponsors', title: '机灵引荐 ×2', desc: '在你的【赞助商】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards/ani_436.jpg',
    palette: ['#ca8a04', '#3f6212', '#fef9c3']
  },

  // --- 鸟类 BIRDS (可入驻普通围栏或大鸟舍 Aviary) ---
  {
    id: 'ani_441', type: 'animal', number: 441,
    name: '金雕', latin: 'Aquila chrysaetos',
    cost: 16, size: 3, aviarySlots: 2, water: 0, rock: 1,
    continent: 'europe', category: 'bird', extraTags: ['predator'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 1,
    ability: { id: 'snapping', val: 1, title: '鹰爪截胡 1', desc: '无视声望范围限制，立即从中央收藏夹任意 1~6 号槽位免费拿取 1 张牌加入手牌。' },
    photoUrl: './assets/cards/ani_441.jpg',
    palette: ['#78350f', '#d97706', '#fef3c7']
  },
  {
    id: 'ani_442', type: 'animal', number: 442,
    name: '安第斯神鹫', latin: 'Vultur gryphus',
    cost: 18, size: 4, aviarySlots: 2, water: 0, rock: 1,
    continent: 'americas', category: 'bird', extraTags: [],
    prereqTags: ['bird'], reqPartner: null, reqAnimLvl2: false,
    appeal: 7, conservation: 1, rep: 0,
    ability: { id: 'scavenging', val: 4, title: '高空食腐 4', desc: '从弃牌堆随机检视最多 4 张牌，任选其中 1 张捞回手牌。' },
    photoUrl: './assets/cards/ani_442.jpg',
    palette: ['#1e293b', '#f8fafc', '#64748b']
  },
  {
    id: 'ani_443', type: 'animal', number: 443,
    name: '大火烈鸟', latin: 'Phoenicopterus roseus',
    cost: 11, size: 2, aviarySlots: 1, water: 1, rock: 0,
    continent: 'europe', category: 'bird', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 0,
    ability: { id: 'posturing', val: 1, title: '红羽炫耀', desc: '立即在园区合法空位免费建造 1 座凉亭（+1 🎟️ 魅力）或报刊亭！' },
    photoUrl: './assets/cards/ani_443.jpg',
    palette: ['#f43f5e', '#fda4af', '#0284c7']
  },
  {
    id: 'ani_444', type: 'animal', number: 444,
    name: '帝企鹅', latin: 'Aptenodytes forsteri',
    cost: 15, size: 3, aviarySlots: 2, water: 1, rock: 0,
    continent: 'australia', category: 'bird', extraTags: ['water'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 7, conservation: 0, rep: 1,
    ability: { id: 'boost', action: 'association', title: '极地振奋', desc: '将你的【协会】行动卡直接推升至 5 号满蓄位（或移回 1 号位）！' },
    photoUrl: './assets/cards/ani_444.jpg',
    palette: ['#0f172a', '#eab308', '#f8fafc']
  },
  {
    id: 'ani_445', type: 'animal', number: 445,
    name: '蓝黄金刚鹦鹉', latin: 'Ara ararauna',
    cost: 9, size: 1, aviarySlots: 1, water: 0, rock: 0,
    continent: 'americas', category: 'bird', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 0,
    ability: { id: 'multiplier', action: 'association', title: '巧舌外交 ×2', desc: '在你的【协会】行动卡上放置 1 枚【双重 ×2】标记：下次执行时以相同强度连续执行 2 次后再滑回 1 号位。' },
    photoUrl: './assets/cards/ani_445.jpg',
    palette: ['#0284c7', '#eab308', '#16a34a']
  },
  {
    id: 'ani_446', type: 'animal', number: 446,
    name: '笑翠鸟', latin: 'Dacelo novaeguineae',
    cost: 8, size: 1, aviarySlots: 1, water: 0, rock: 0,
    continent: 'australia', category: 'bird', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 1,
    ability: { id: 'pilfering', title: '林间窃宝', desc: '指定 1 名魅力≥5且在魅力或保护轨领先你的对手：由其选择支付给你 5 💰，或让你随机抽取其 1 张手牌（单人模式获得 5 💰）。' },
    photoUrl: './assets/cards/ani_446.jpg',
    palette: ['#78350f', '#38bdf8', '#f8fafc']
  },

  // --- 爬行动物 REPTILES (可入驻普通围栏或爬行馆 Reptile House) ---
  {
    id: 'ani_451', type: 'animal', number: 451,
    name: '科莫多巨蜥', latin: 'Varanus komodoensis',
    cost: 19, size: 3, reptileSlots: 2, water: 0, rock: 1,
    continent: 'asia', category: 'reptile', extraTags: ['predator'],
    prereqTags: ['reptile'], reqPartner: null, reqAnimLvl2: false,
    appeal: 7, conservation: 1, rep: 0,
    ability: { id: 'venom', val: 2, title: '远古毒液 2', desc: '对所有魅力 ≥ 5 且魅力领先于你的对手，在其最左侧 2 张行动卡上放置【毒液】标记（回合末未使用则损失 2 💰，使用或休息时清空；单人局补偿 +2 💰）。' },
    photoUrl: './assets/cards/ani_451.jpg',
    palette: ['#4d7c0f', '#44403c', '#d6d3d1']
  },
  {
    id: 'ani_452', type: 'animal', number: 452,
    name: '尼罗鳄', latin: 'Crocodylus niloticus',
    cost: 17, size: 4, reptileSlots: 3, water: 2, rock: 0,
    continent: 'africa', category: 'reptile', extraTags: ['predator'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 8, conservation: 0, rep: 0,
    ability: { id: 'constriction', title: '死亡翻滚', desc: '对所有魅力 ≥ 5 且在魅力轨或保护轨领先于你的对手，按其领先轨数（1~2）在最右侧高槽位行动卡上放置【缠绕】标记（强度 -2，休息清空；单人局补偿 +2 💰）。' },
    photoUrl: './assets/cards/ani_452.jpg',
    palette: ['#365314', '#0369a1', '#d9f99d']
  },
  {
    id: 'ani_453', type: 'animal', number: 453,
    name: '加拉帕戈斯象龟', latin: 'Chelonoidis niger',
    cost: 15, size: 3, reptileSlots: 2, water: 0, rock: 0,
    continent: 'americas', category: 'reptile', extraTags: ['herbivore'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 1, rep: 1,
    ability: { id: 'sunbathing', val: 2, title: '百年日光浴 2', desc: '可卖出最多 2 张手牌，每张换取 +4 💰 金币！' },
    photoUrl: './assets/cards/ani_453.jpg',
    palette: ['#3f6212', '#57534e', '#ecfccb']
  },
  {
    id: 'ani_454', type: 'animal', number: 454,
    name: '森蚺', latin: 'Eunectes murinus',
    cost: 14, size: 3, reptileSlots: 2, water: 1, rock: 0,
    continent: 'americas', category: 'reptile', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 0, rep: 0,
    ability: { id: 'constriction', title: '巨蟒缠绕', desc: '对所有魅力 ≥ 5 且在魅力轨或保护轨领先于你的对手，按其领先轨数（1~2）在最右侧高槽位行动卡上放置【缠绕】标记（强度 -2，休息清空；单人局补偿 +2 💰）。' },
    photoUrl: './assets/cards/ani_454.jpg',
    palette: ['#15803d', '#1c1917', '#bbf7d0']
  },
  {
    id: 'ani_455', type: 'animal', number: 455,
    name: '豹纹变色龙', latin: 'Furcifer pardalis',
    cost: 8, size: 1, reptileSlots: 1, water: 0, rock: 0,
    continent: 'africa', category: 'reptile', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 1,
    ability: { id: 'constriction', title: '缠尾锁舌', desc: '对所有魅力 ≥ 5 且在魅力轨或保护轨领先于你的对手，按其领先轨数（1~2）在最右侧高槽位行动卡上放置【缠绕】标记（强度 -2，休息清空；单人局补偿 +2 💰）。' },
    photoUrl: './assets/cards/ani_455.jpg',
    palette: ['#10b981', '#ef4444', '#38bdf8']
  },
  {
    id: 'ani_456', type: 'animal', number: 456,
    name: '澳洲伞蜥', latin: 'Chlamydosaurus kingii',
    cost: 9, size: 1, reptileSlots: 1, water: 0, rock: 1,
    continent: 'australia', category: 'reptile', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 0,
    ability: { id: 'sunbathing', val: 2, title: '荒原日光浴 2', desc: '可卖出最多 2 张手牌，每张换取 +4 💰 金币！' },
    photoUrl: './assets/cards/ani_456.jpg',
    palette: ['#b45309', '#57534e', '#fed7aa']
  },

  // --- 爱宠动物园动物 PETTING ZOO ANIMALS (必须入驻爱宠动物园!) ---
  {
    id: 'ani_461', type: 'animal', number: 461,
    name: '羊驼', latin: 'Vicugna pacos',
    cost: 8, size: 0, reqPettingZoo: true, water: 0, rock: 0,
    continent: null, category: 'petting', extraTags: ['herbivore'],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    ability: { id: 'petting_bonus', val: 3, title: '亲人羊驼', desc: '你的动物园中每有 1 只爱宠动物（含本卡），立即获得 +3 🎟️ 魅力！' },
    photoUrl: './assets/cards/ani_461.jpg',
    palette: ['#be185d', '#f5ebe0', '#fbcfe8']
  },
  {
    id: 'ani_462', type: 'animal', number: 462,
    name: '设得兰矮种马', latin: 'Equus caballus',
    cost: 7, size: 0, reqPettingZoo: true, water: 0, rock: 0,
    continent: null, category: 'petting', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    ability: { id: 'petting_bonus', val: 3, title: '童趣骑乘', desc: '你的动物园中每有 1 只爱宠动物（含本卡），立即获得 +3 🎟️ 魅力！' },
    photoUrl: './assets/cards/ani_462.jpg',
    palette: ['#9d174d', '#78350f', '#fce7f3']
  },
  {
    id: 'ani_463', type: 'animal', number: 463,
    name: '非洲侏儒山羊', latin: 'Capra aegagrus hircus',
    cost: 6, size: 0, reqPettingZoo: true, water: 0, rock: 0,
    continent: null, category: 'petting', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 2, conservation: 0, rep: 0,
    ability: { id: 'petting_bonus', val: 3, title: '欢乐喂食', desc: '你的动物园中每有 1 只爱宠动物（含本卡），立即获得 +3 🎟️ 魅力！' },
    photoUrl: './assets/cards/ani_463.jpg',
    palette: ['#be185d', '#57534e', '#fdf2f8']
  },
  {
    id: 'ani_464', type: 'animal', number: 464,
    name: '荷兰猪 (豚鼠)', latin: 'Cavia porcellus',
    cost: 5, size: 0, reqPettingZoo: true, water: 0, rock: 0,
    continent: null, category: 'petting', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 2, conservation: 0, rep: 0,
    ability: { id: 'petting_bonus', val: 3, title: '萌宠乐园', desc: '你的动物园中每有 1 只爱宠动物（含本卡），立即获得 +3 🎟️ 魅力！' },
    photoUrl: './assets/cards/ani_464.jpg',
    palette: ['#d97706', '#9d174d', '#fef3c7']
  },

  // --- 新增 11 种野生动物 (补齐至 54 张：强化欧/澳与中小体型启动曲线) ---
  {
    id: 'ani_471', type: 'animal', number: 471,
    name: '欧亚猞猁', latin: 'Lynx lynx',
    cost: 10, size: 2, water: 0, rock: 1,
    continent: 'europe', category: 'predator', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'sprint', val: 2, title: '雪林疾行 2', desc: '从牌库抽 2 张牌，保留 1 张加入手牌。' },
    photoUrl: './assets/cards/ani_471.jpg',
    palette: ['#92400e', '#57534e', '#fef3c7']
  },
  {
    id: 'ani_472', type: 'animal', number: 472,
    name: '白鹳', latin: 'Ciconia ciconia',
    cost: 9, size: 2, aviarySlots: 1, water: 1, rock: 0,
    continent: 'europe', category: 'bird', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'snapping', val: 1, title: '长喙截胡 1', desc: '无视声望范围限制，立即从中央收藏夹任意 1~6 号槽位免费拿取 1 张牌加入手牌。' },
    photoUrl: './assets/cards/ani_472.jpg',
    palette: ['#f8fafc', '#dc2626', '#0284c7']
  },
  {
    id: 'ani_473', type: 'animal', number: 473,
    name: '欧洲火蝾螈', latin: 'Salamandra salamandra',
    cost: 6, size: 1, reptileSlots: 1, water: 1, rock: 0,
    continent: 'europe', category: 'reptile', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 3, conservation: 0, rep: 0,
    ability: { id: 'venom', val: 2, title: '腺体神经毒 2', desc: '对所有魅力 ≥ 5 且魅力领先于你的对手，在其最左侧 2 张行动卡上放置【毒液】标记（回合末未使用则损失 2 💰，使用或休息时清空；单人局补偿 +2 💰）。' },
    photoUrl: './assets/cards/ani_473.jpg',
    palette: ['#18181b', '#eab308', '#3f6212']
  },
  {
    id: 'ani_474', type: 'animal', number: 474,
    name: '欧洲盘羊', latin: 'Ovis gmelini',
    cost: 11, size: 2, water: 0, rock: 1, flock: true,
    continent: 'europe', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 0, rep: 0,
    ability: { id: 'flock', title: '群居合住', desc: '若园内已有至少 1 只已入驻标准围栏且围栏尺寸 ≥ 本卡所需空间的食草动物，本卡可 0 新占地免费合住进同一围栏！' },
    photoUrl: './assets/cards/ani_474.jpg',
    palette: ['#78350f', '#57534e', '#e7e5e4']
  },
  {
    id: 'ani_475', type: 'animal', number: 475,
    name: '鹤鸵 (食火鸡)', latin: 'Casuarius casuarius',
    cost: 13, size: 3, aviarySlots: 2, water: 0, rock: 0,
    continent: 'australia', category: 'bird', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 1, rep: 0,
    ability: { id: 'posturing', val: 1, title: '彩冠炫耀', desc: '立即在园区合法空位免费建造 1 座凉亭（+1 🎟️ 魅力）或报刊亭！' },
    photoUrl: './assets/cards/ani_475.jpg',
    palette: ['#1e293b', '#0284c7', '#dc2626']
  },
  {
    id: 'ani_476', type: 'animal', number: 476,
    name: '澳洲蓝舌蜥', latin: 'Tiliqua scincoides',
    cost: 8, size: 1, reptileSlots: 1, water: 0, rock: 0,
    continent: 'australia', category: 'reptile', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 0,
    ability: { id: 'venom', val: 1, title: '蓝舌毒液 1', desc: '对所有魅力 ≥ 5 且魅力领先于你的对手，在其最左侧 1 张行动卡上放置【毒液】标记（回合末未使用则损失 2 💰，使用或休息时清空；单人局补偿 +2 💰）。' },
    photoUrl: './assets/cards/ani_476.jpg',
    palette: ['#b45309', '#2563eb', '#fef3c7']
  },
  {
    id: 'ani_477', type: 'animal', number: 477,
    name: '袋熊', latin: 'Vombatus ursinus',
    cost: 10, size: 2, water: 0, rock: 1, flock: true,
    continent: 'australia', category: 'herbivore', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'pouch', val: 1, title: '育儿袋 1', desc: '可从手牌塞入最多 1 张牌垫于此动物下方，额外获得 +2 🎟️ 魅力！' },
    photoUrl: './assets/cards/ani_477.jpg',
    palette: ['#78716c', '#57534e', '#f5f5f4']
  },
  {
    id: 'ani_478', type: 'animal', number: 478,
    name: '眼镜熊', latin: 'Tremarctos ornatus',
    cost: 14, size: 3, water: 0, rock: 1,
    continent: 'americas', category: 'bear', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 6, conservation: 1, rep: 0,
    ability: { id: 'digging', val: 2, title: '安第斯挖掘 2', desc: '最多执行 2 次：淘汰收藏夹 1 张牌并补牌刷新，或弃 1 张手牌从牌库抽 1 张新牌。' },
    photoUrl: './assets/cards/ani_478.jpg',
    palette: ['#292524', '#d97706', '#fef3c7']
  },
  {
    id: 'ani_479', type: 'animal', number: 479,
    name: '黑吼猴', latin: 'Alouatta caraya',
    cost: 11, size: 2, water: 0, rock: 0,
    continent: 'americas', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 4, conservation: 0, rep: 1,
    ability: { id: 'full_throated', val: 1, title: '冠层高歌', desc: '立即免费招募 1 名新的协会员工（若员工已满 4 名则改为获得 +4 💰 金币）。' },
    photoUrl: './assets/cards/ani_479.jpg',
    palette: ['#18181b', '#15803d', '#d4d4d8']
  },
  {
    id: 'ani_480', type: 'animal', number: 480,
    name: '懒熊', latin: 'Melursus ursinus',
    cost: 13, size: 3, water: 0, rock: 0,
    continent: 'asia', category: 'bear', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 1, rep: 0,
    ability: { id: 'digging', val: 2, title: '林下挖掘 2', desc: '最多执行 2 次：淘汰收藏夹 1 张牌并补牌刷新，或弃 1 张手牌从牌库抽 1 张新牌。' },
    photoUrl: './assets/cards/ani_480.jpg',
    palette: ['#1e293b', '#78350f', '#fde68a']
  },
  {
    id: 'ani_481', type: 'animal', number: 481,
    name: '长鼻猴', latin: 'Nasalis larvatus',
    cost: 12, size: 2, water: 1, rock: 0,
    continent: 'asia', category: 'primate', extraTags: [],
    prereqTags: [], reqPartner: null, reqAnimLvl2: false,
    appeal: 5, conservation: 1, rep: 0,
    ability: { id: 'perception', val: 4, title: '冠顶远眺 4', desc: '检视牌库顶 4 张牌，任选 1 张加入手牌！' },
    photoUrl: './assets/cards/ani_481.jpg',
    palette: ['#c2410c', '#0284c7', '#fef3c7']
  }
];

// ============================================================================
// 赞助商卡牌库 (27 张经典蓝色赞助商卡)
// ============================================================================
export const SPONSOR_CARDS = [
  {
    id: 'spo_201', type: 'sponsor', number: 201,
    name: '科学实验室', en: 'Science Lab', level: 3,
    tags: ['science', 'science'], prereqTags: [],
    appeal: 0, conservation: 0, rep: 1,
    incomeText: '每次休息阶段：获得 +2 💰，并可从声望范围内的收藏夹自选拿取 1 张牌（或从牌库顶抽 1 张牌）！',
    effectText: '提供 2 个科研标识 🔬🔬，立即获得 +1 📖 声望。',
    passive: 'science_lab',
    incomeCoins: 2, incomeDraw: 0,
    photoUrl: './assets/cards/spo_201.jpg',
    palette: ['#1d4ed8', '#0f766e', '#dbeafe']
  },
  {
    id: 'spo_202', type: 'sponsor', number: 202,
    name: '动物园学校', en: 'Zoo School', level: 4,
    tags: ['science'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 2,
    incomeText: '每次休息阶段：获得 +1 📖 声望与 +2 💰。',
    effectText: '立即获得 +2 🎟️ 魅力与 +2 📖 声望。',
    passive: 'zoo_school',
    incomeCoins: 2, incomeRep: 1,
    photoUrl: './assets/cards/spo_202.jpg',
    palette: ['#1e40af', '#ca8a04', '#eff6ff']
  },
  {
    id: 'spo_203', type: 'sponsor', number: 203,
    name: '本土生态农场', en: 'Native Farm', level: 3,
    tags: ['herbivore'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 0,
    incomeText: '每次休息阶段：获得 +4 💰 农产品与饲料收益。',
    effectText: '立即获得 +3 💰 与 +2 🎟️ 魅力。',
    immediateCoins: 3,
    incomeCoins: 4,
    photoUrl: './assets/cards/spo_203.jpg',
    palette: ['#15803d', '#1d4ed8', '#dcfce7']
  },
  {
    id: 'spo_204', type: 'sponsor', number: 204,
    name: '高山观光缆车', en: 'Cable Car', level: 4,
    tags: ['rock'], prereqTags: [],
    appeal: 3, conservation: 0, rep: 0,
    incomeText: '每次休息阶段：每座紧邻岩石的已入驻围栏提供 +1 💰（保底+3💰）。',
    effectText: '立即获得 +3 🎟️ 魅力；终局时若拥有 ≥3 个岩石需求动物，额外获得 +1 🛡️ 保护点！',
    passive: 'cable_car',
    incomeCoins: 3,
    endGameCheck: { tag: 'rock', count: 2, conservation: 1 },
    photoUrl: './assets/cards/spo_204.jpg',
    palette: ['#0369a1', '#57534e', '#e0f2fe']
  },
  {
    id: 'spo_205', type: 'sponsor', number: 205,
    name: '联邦科研拨款', en: 'Federal Grants', level: 2,
    tags: [], prereqTags: [],
    appeal: 0, conservation: 0, rep: 0,
    incomeText: '每次休息阶段：获得 +3 💰 稳定财政补贴。',
    effectText: '立即获得 +5 💰 启动拨款！',
    immediateCoins: 5,
    incomeCoins: 3,
    photoUrl: './assets/cards/spo_205.jpg',
    palette: ['#1e3a8a', '#d97706', '#fef3c7']
  },
  {
    id: 'spo_206', type: 'sponsor', number: 206,
    name: '兽医医疗中心', en: 'Veterinary Hospital', level: 5,
    tags: ['science'], prereqTags: ['science'],
    appeal: 1, conservation: 1, rep: 1,
    incomeText: '被动：今后你打出所有动物牌的费用减少 -2 💰！',
    effectText: '立即获得 +1 🛡️ 保护点数、+1 🎟️ 魅力与 +1 📖 声望！',
    passive: 'vet_discount_2',
    photoUrl: './assets/cards/spo_206.jpg',
    palette: ['#0f766e', '#1d4ed8', '#ccfbf1']
  },
  {
    id: 'spo_207', type: 'sponsor', number: 207,
    name: '国家地理摄影师', en: 'Wildlife Photographer', level: 2,
    tags: [], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '被动：每当你打出大型动物(尺寸 ≥ 4)时，额外获得 +2 🎟️ 魅力！',
    effectText: '立即获得 +2 🎟️ 魅力与 +1 📖 声望。',
    passive: 'large_animal_appeal',
    photoUrl: './assets/cards/spo_207.jpg',
    palette: ['#334155', '#0284c7', '#f1f5f9']
  },
  {
    id: 'spo_208', type: 'sponsor', number: 208,
    name: '海洋水系馆', en: 'Aquarium Wing', level: 4,
    tags: ['water', 'water'], prereqTags: [],
    appeal: 3, conservation: 0, rep: 0,
    incomeText: '被动：每当你打出带水域需求💧的动物时，获得 +2 🎟️ 魅力与 +2 💰！',
    effectText: '提供 2 个水域标识 💧💧，立即获得 +3 🎟️ 魅力。',
    passive: 'water_bonus',
    photoUrl: './assets/cards/spo_208.jpg',
    palette: ['#0369a1', '#0ea5e9', '#e0f2fe']
  },
  {
    id: 'spo_209', type: 'sponsor', number: 209,
    name: '地质岩壁工程队', en: 'Rock Scaping', level: 3,
    tags: ['rock', 'rock'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 0,
    incomeText: '被动：每当你建造建筑时，总建造费用减免 -2 💰（最低0）！',
    effectText: '提供 2 个岩石标识 🪨🪨，立即获得 +2 🎟️ 魅力。',
    passive: 'build_discount_2',
    photoUrl: './assets/cards/spo_209.jpg',
    palette: ['#57534e', '#1d4ed8', '#e7e5e4']
  },
  {
    id: 'spo_210', type: 'sponsor', number: 210,
    name: '猛禽繁育基金', en: 'Raptor Breeding Fund', level: 3,
    tags: ['bird'], prereqTags: [],
    appeal: 1, conservation: 0, rep: 1,
    incomeText: '被动：每当你打出鸟类🦅或食肉动物🦁时，获得 +3 💰 资助！',
    effectText: '提供 1 个鸟类标识 🦅，立即获得 +1 🎟️ 魅力与 +1 📖 声望。',
    passive: 'bird_predator_coins',
    photoUrl: './assets/cards/spo_210.jpg',
    palette: ['#0284c7', '#b45309', '#e0f2fe']
  },
  {
    id: 'spo_211', type: 'sponsor', number: 211,
    name: '灵长类行为研究所', en: 'Primate Center', level: 4,
    tags: ['primate', 'science'], prereqTags: [],
    appeal: 1, conservation: 1, rep: 0,
    incomeText: '被动：每当你打出灵长类🦍时，获得 +1 📖 声望与 +1 🎟️ 魅力！',
    effectText: '提供灵长类🦍与科研🔬标识各1个，立即获得 +1 🛡️ 保护点数！',
    passive: 'primate_boost',
    photoUrl: './assets/cards/spo_211.jpg',
    palette: ['#92400e', '#1d4ed8', '#fef3c7']
  },
  {
    id: 'spo_212', type: 'sponsor', number: 212,
    name: '热带植物温室', en: 'Botanical Conservatory', level: 3,
    tags: ['herbivore'], prereqTags: [],
    appeal: 3, conservation: 0, rep: 1,
    incomeText: '每次休息阶段：获得 +2 💰。',
    effectText: '立即获得 +3 🎟️ 魅力、+1 📖 声望，并获得 1 座免费观景凉亭（或 +2🎟️）！',
    immediateExtraAppeal: 1,
    incomeCoins: 2,
    photoUrl: './assets/cards/spo_212.jpg',
    palette: ['#15803d', '#0284c7', '#dcfce7']
  },
  {
    id: 'spo_213', type: 'sponsor', number: 213,
    name: '全球探险家俱乐部', en: 'Explorers Lodge', level: 4,
    tags: ['africa', 'asia'], prereqTags: [],
    appeal: 1, conservation: 0, rep: 2,
    incomeText: '终局时：若你拥有 ≥ 3 座合作动物园，额外获得 +2 🛡️ 保护点数！',
    effectText: '提供非洲与亚洲标识各 1 个，立即获得 +2 📖 声望与 +1 ✖️ 标记。',
    immediateXTokens: 1,
    endGamePartners: { min: 3, conservation: 2 },
    photoUrl: './assets/cards/spo_213.jpg',
    palette: ['#b45309', '#1e3a8a', '#fef3c7']
  },
  {
    id: 'spo_214', type: 'sponsor', number: 214,
    name: '爬虫生态温箱', en: 'Herpetology Terrarium', level: 2,
    tags: ['reptile'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 0,
    incomeText: '被动：每当你打出爬行动物🦎时，获得 +2 🎟️ 魅力！',
    effectText: '提供 1 个爬行动物标识 🦎，立即获得 +2 🎟️ 魅力与 +2 💰。',
    immediateCoins: 2,
    passive: 'reptile_boost',
    photoUrl: './assets/cards/spo_214.jpg',
    palette: ['#3f6212', '#1d4ed8', '#ecfccb']
  },
  {
    id: 'spo_215', type: 'sponsor', number: 215,
    name: '世界自然保护信托', en: 'Conservation Trust', level: 5,
    tags: ['science'], prereqTags: [],
    appeal: 0, conservation: 2, rep: 0,
    incomeText: '被动：每当你支持保护项目时，额外获得 +3 💰 返还奖励！',
    effectText: '立即获得 +2 🛡️ 保护点数！',
    passive: 'project_cashback',
    photoUrl: './assets/cards/spo_215.jpg',
    palette: ['#047857', '#1d4ed8', '#d1fae5']
  },
  {
    id: 'spo_216', type: 'sponsor', number: 216,
    name: '纪念品旗舰长廊', en: 'Souvenir Emporium', level: 2,
    tags: [], prereqTags: [],
    appeal: 1, conservation: 0, rep: 0,
    incomeText: '每次休息阶段：你的每座售货亭额外多产出 +1 💰（保底+2💰）！',
    effectText: '立即获得 +4 💰 与 +1 🎟️ 魅力。',
    immediateCoins: 4,
    incomeCoins: 2,
    passive: 'kiosk_boost',
    photoUrl: './assets/cards/spo_216.jpg',
    palette: ['#b45309', '#1d4ed8', '#ffedd5']
  },
  {
    id: 'spo_217', type: 'sponsor', number: 217,
    name: '科普导览中心', en: 'Visitor Center', level: 2,
    tags: [], prereqTags: [],
    appeal: 2, conservation: 0, rep: 0,
    incomeText: '每次休息阶段：获得 +2 💰 门票与导览收益。',
    effectText: '立即获得 +2 🎟️ 魅力与 +3 💰 启动资金。',
    immediateCoins: 3,
    incomeCoins: 2,
    photoUrl: './assets/cards/spo_217.jpg',
    palette: ['#1d4ed8', '#0284c7', '#dbeafe']
  },
  {
    id: 'spo_218', type: 'sponsor', number: 218,
    name: '萌宠互动牧场', en: 'Petting Ranch', level: 2,
    tags: ['petting'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '每次休息阶段：获得 +2 💰 互动牧场收益。',
    effectText: '提供 1 个爱宠标识 🐐，立即获得 +2 🎟️ 魅力、+1 📖 声望与 +2 💰。',
    immediateCoins: 2,
    incomeCoins: 2,
    photoUrl: './assets/cards/spo_218.jpg',
    palette: ['#9d174d', '#1d4ed8', '#fce7f3']
  },
  {
    id: 'spo_219', type: 'sponsor', number: 219,
    name: '荒野幼崽繁育所', en: 'Juvenile Nursery', level: 2,
    tags: ['science'], prereqTags: [],
    appeal: 1, conservation: 0, rep: 1,
    incomeText: '被动：每当你打出小型/爱宠动物（尺寸 ≤ 2）时，额外获得 +1 🎟️ 魅力与 +2 💰！',
    effectText: '提供 1 个科研标识 🔬，立即获得 +1 🎟️ 魅力与 +1 📖 声望。',
    passive: 'small_animal_boost',
    photoUrl: './assets/cards/spo_219.jpg',
    palette: ['#0f766e', '#1d4ed8', '#ccfbf1']
  },
  {
    id: 'spo_220', type: 'sponsor', number: 220,
    name: '澳洲荒原保育署', en: 'Outback Trust', level: 3,
    tags: ['australia', 'rock'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '每次休息阶段：获得 +3 💰 荒原保育资助。',
    effectText: '提供大洋洲🦘与岩石🪨标识，立即获得 +2 🎟️ 魅力与 +1 📖 声望。',
    incomeCoins: 3,
    photoUrl: './assets/cards/spo_220.jpg',
    palette: ['#c2410c', '#57534e', '#ffedd5']
  },
  {
    id: 'spo_221', type: 'sponsor', number: 221,
    name: '欧洲野境保护网', en: 'European Rewilding', level: 3,
    tags: ['europe'], prereqTags: [],
    appeal: 2, conservation: 1, rep: 0,
    incomeText: '每次休息阶段：获得 +2 💰 野境生态基金。',
    effectText: '提供 1 个欧洲标识 🏛️，立即获得 +2 🎟️ 魅力与 +1 🛡️ 保护点数。',
    incomeCoins: 2,
    photoUrl: './assets/cards/spo_221.jpg',
    palette: ['#1d4ed8', '#15803d', '#dbeafe']
  },
  {
    id: 'spo_222', type: 'sponsor', number: 222,
    name: '美洲热带护林会', en: 'Neotropical Canopy', level: 3,
    tags: ['americas', 'bird'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 0,
    incomeText: '每次休息阶段：获得 +2 💰 雨林护林资助。',
    effectText: '提供美洲🏔️与鸟类🦅标识，立即获得 +2 🎟️ 魅力与 +1 ✖️ 标记。',
    immediateXTokens: 1,
    incomeCoins: 2,
    photoUrl: './assets/cards/spo_222.jpg',
    palette: ['#b91c1c', '#0369a1', '#fee2e2']
  },
  {
    id: 'spo_223', type: 'sponsor', number: 223,
    name: '高山熊类保护基金', en: 'Alpine Bear Fund', level: 3,
    tags: ['bear', 'rock'], prereqTags: [],
    appeal: 2, conservation: 0, rep: 1,
    incomeText: '被动：每当你打出熊科动物🐻时，额外获得 +2 🎟️ 魅力与 +2 💰！',
    effectText: '提供熊科🐻与岩石🪨标识，立即获得 +2 🎟️ 魅力与 +1 📖 声望。',
    passive: 'bear_boost',
    photoUrl: './assets/cards/spo_223.jpg',
    palette: ['#5c2d0c', '#57534e', '#f5ebe0']
  },
  {
    id: 'spo_224', type: 'sponsor', number: 224,
    name: '生态志愿先锋队', en: 'Eco Volunteers', level: 2,
    tags: [], prereqTags: [],
    appeal: 1, conservation: 0, rep: 0,
    incomeText: '每次休息阶段：获得 +2 💰 公益募捐补贴。',
    effectText: '立即获得 +1 🎟️ 魅力与 +1 ✖️ 标记。',
    immediateXTokens: 1,
    incomeCoins: 2,
    photoUrl: './assets/cards/spo_224.jpg',
    palette: ['#047857', '#1d4ed8', '#d1fae5']
  },
  {
    id: 'spo_225', type: 'sponsor', number: 225,
    name: '跨洲物种基因交流', en: 'Intercontinental Ark', level: 4,
    tags: ['africa', 'australia'], prereqTags: [],
    appeal: 1, conservation: 1, rep: 1,
    incomeText: '每次休息阶段：获得 +2 💰 跨洲协作补贴。',
    effectText: '提供非洲🌍与大洋洲🦘标识，立即获得 +1 🎟️ 魅力、+1 🛡️ 保护点数、+1 📖 声望与 +2 💰。',
    immediateCoins: 2,
    incomeCoins: 2,
    photoUrl: './assets/cards/spo_225.jpg',
    palette: ['#d97706', '#c2410c', '#fef3c7']
  },
  {
    id: 'spo_226', type: 'sponsor', number: 226,
    name: '国际生态影展基金', en: 'Wildlife Film Fund', level: 4,
    tags: ['predator'], prereqTags: [],
    appeal: 3, conservation: 0, rep: 1,
    incomeText: '每次休息阶段：获得 +3 💰 影展版权分红。',
    effectText: '提供 1 个食肉动物标识 🦁，立即获得 +3 🎟️ 魅力与 +1 📖 声望。',
    incomeCoins: 3,
    photoUrl: './assets/cards/spo_226.jpg',
    palette: ['#991b1b', '#1e293b', '#fee2e2']
  },
  {
    id: 'spo_227', type: 'sponsor', number: 227,
    name: '全球生物圈峰会', en: 'Biosphere Summit', level: 5,
    tags: ['science', 'europe'], prereqTags: ['science'],
    appeal: 2, conservation: 2, rep: 1,
    incomeText: '终局时：若你拥有 ≥ 4 个科研标识，额外获得 +2 🛡️ 保护点数！',
    effectText: '提供科研🔬与欧洲🏛️标识，立即获得 +2 🎟️ 魅力、+2 🛡️ 保护点数与 +1 📖 声望！',
    endGameCheck: { tag: 'science', count: 4, conservation: 2 },
    photoUrl: './assets/cards/spo_227.jpg',
    palette: ['#0f766e', '#1d4ed8', '#dbeafe']
  }
];

// ============================================================================
// 保护项目卡牌库 (4 张基础桌面项目 + 9 张手牌/牌库保护项目)
// tiers: [{ need: 所需标识数量, reward: 获得保护点🛡️ }]
// ============================================================================
export const BASE_CONSERVATION_PROJECTS = [
  {
    id: 'prj_base_species',
    type: 'project',
    isBase: true,
    number: 101,
    name: '物种多样性计划',
    desc: '你的动物园中拥有不同种类的动物类别标识（食肉/食草/鸟类/爬行/灵长/熊/爱宠）数量达标。',
    checkMode: 'distinct_categories',
    icon: '🐾',
    tiers: [
      { id: 't3', need: 5, label: '5种类别', conservation: 5 },
      { id: 't2', need: 4, label: '4种类别', conservation: 3 },
      { id: 't1', need: 3, label: '3种类别', conservation: 2 }
    ],
    photoUrl: './assets/cards/prj_base_species.jpg',
    palette: ['#15803d', '#dcfce7']
  },
  {
    id: 'prj_base_continents',
    type: 'project',
    isBase: true,
    number: 102,
    name: '全球栖息地多样性',
    desc: '你的动物园中拥有不同大洲标识（非/欧/亚/美/澳，含合作动物园）的不同大洲种数达标。',
    checkMode: 'distinct_continents',
    icon: '🌍',
    tiers: [
      { id: 't3', need: 5, label: '5大洲', conservation: 5 },
      { id: 't2', need: 4, label: '4大洲', conservation: 4 },
      { id: 't1', need: 3, label: '3大洲', conservation: 2 }
    ],
    photoUrl: './assets/cards/prj_base_continents.jpg',
    palette: ['#047857', '#d1fae5']
  },
  {
    id: 'prj_base_africa',
    type: 'project',
    isBase: true,
    number: 103,
    name: '非洲野生动物保护',
    desc: '你的动物园中非洲 🌍 标识总数达标。',
    checkMode: 'tag_count',
    targetTag: 'africa',
    icon: '🌍',
    tiers: [
      { id: 't3', need: 5, label: '5个非洲', conservation: 5 },
      { id: 't2', need: 4, label: '4个非洲', conservation: 4 },
      { id: 't1', need: 2, label: '2个非洲', conservation: 2 }
    ],
    photoUrl: './assets/cards/prj_base_africa.jpg',
    palette: ['#d97706', '#fef3c7']
  },
  {
    id: 'prj_base_birds',
    type: 'project',
    isBase: true,
    number: 104,
    name: '国际候鸟迁徙保护',
    desc: '你的动物园中鸟类 🦅 标识总数达标。',
    checkMode: 'tag_count',
    targetTag: 'bird',
    icon: '🦅',
    tiers: [
      { id: 't3', need: 5, label: '5个鸟类', conservation: 5 },
      { id: 't2', need: 4, label: '4个鸟类', conservation: 4 },
      { id: 't1', need: 2, label: '2个鸟类', conservation: 2 }
    ],
    photoUrl: './assets/cards/prj_base_birds.jpg',
    palette: ['#0284c7', '#e0f2fe']
  },
  {
    id: 'prj_base_australia',
    type: 'project',
    isBase: true,
    number: 105,
    name: '大洋洲特有物种保护',
    desc: '你的动物园中大洋洲 🦘 标识总数达标。',
    checkMode: 'tag_count',
    targetTag: 'australia',
    icon: '🦘',
    tiers: [
      { id: 't3', need: 5, label: '5个大洋洲', conservation: 5 },
      { id: 't2', need: 4, label: '4个大洋洲', conservation: 4 },
      { id: 't1', need: 2, label: '2个大洋洲', conservation: 2 }
    ],
    photoUrl: './assets/cards/prj_base_australia.jpg',
    palette: ['#c2410c', '#ffedd5']
  },
  {
    id: 'prj_base_americas',
    type: 'project',
    isBase: true,
    number: 106,
    name: '美洲荒野生态保护',
    desc: '你的动物园中美洲 🏔️ 标识总数达标。',
    checkMode: 'tag_count',
    targetTag: 'americas',
    icon: '🏔️',
    tiers: [
      { id: 't3', need: 5, label: '5个美洲', conservation: 5 },
      { id: 't2', need: 4, label: '4个美洲', conservation: 4 },
      { id: 't1', need: 2, label: '2个美洲', conservation: 2 }
    ],
    photoUrl: './assets/cards/spo_222.jpg',
    palette: ['#b91c1c', '#fee2e2']
  },
  {
    id: 'prj_base_asia',
    type: 'project',
    isBase: true,
    number: 107,
    name: '亚洲热带丛林保育',
    desc: '你的动物园中亚洲 🎋 标识总数达标。',
    checkMode: 'tag_count',
    targetTag: 'asia',
    icon: '🎋',
    tiers: [
      { id: 't3', need: 5, label: '5个亚洲', conservation: 5 },
      { id: 't2', need: 4, label: '4个亚洲', conservation: 4 },
      { id: 't1', need: 2, label: '2个亚洲', conservation: 2 }
    ],
    photoUrl: './assets/cards/ani_432.jpg',
    palette: ['#047857', '#d1fae5']
  },
  {
    id: 'prj_base_europe',
    type: 'project',
    isBase: true,
    number: 108,
    name: '欧洲自然遗产保护',
    desc: '你的动物园中欧洲 🏛️ 标识总数达标。',
    checkMode: 'tag_count',
    targetTag: 'europe',
    icon: '🏛️',
    tiers: [
      { id: 't3', need: 5, label: '5个欧洲', conservation: 5 },
      { id: 't2', need: 4, label: '4个欧洲', conservation: 4 },
      { id: 't1', need: 2, label: '2个欧洲', conservation: 2 }
    ],
    photoUrl: './assets/cards/spo_221.jpg',
    palette: ['#1d4ed8', '#dbeafe']
  },
  {
    id: 'prj_base_primates',
    type: 'project',
    isBase: true,
    number: 109,
    name: '国际灵长类栖息地保护',
    desc: '你的动物园中灵长类 🦍 标识总数达标。',
    checkMode: 'tag_count',
    targetTag: 'primate',
    icon: '🦍',
    tiers: [
      { id: 't3', need: 5, label: '5个灵长', conservation: 5 },
      { id: 't2', need: 4, label: '4个灵长', conservation: 4 },
      { id: 't1', need: 2, label: '2个灵长', conservation: 2 }
    ],
    photoUrl: './assets/cards/ani_431.jpg',
    palette: ['#92400e', '#fef3c7']
  },
  {
    id: 'prj_base_reptiles',
    type: 'project',
    isBase: true,
    number: 110,
    name: '全球两栖爬行动物保护',
    desc: '你的动物园中爬行动物 🦎 标识总数达标。',
    checkMode: 'tag_count',
    targetTag: 'reptile',
    icon: '🦎',
    tiers: [
      { id: 't3', need: 5, label: '5个爬行', conservation: 5 },
      { id: 't2', need: 4, label: '4个爬行', conservation: 4 },
      { id: 't1', need: 2, label: '2个爬行', conservation: 2 }
    ],
    photoUrl: './assets/cards/ani_452.jpg',
    palette: ['#3f6212', '#ecfccb']
  }
];

export const DECK_CONSERVATION_PROJECTS = [
  {
    id: 'prj_111', type: 'project', number: 111,
    name: '亚洲雨林野化放归',
    desc: '放归园区内 1 只亚洲 🎋 动物：腾空其围栏复用、倒扣该动物基础魅力并移入弃牌堆，额外 +1 📖 声望。',
    checkMode: 'release_animal', targetTag: 'asia', icon: '🎋',
    tiers: [
      { id: 't3', minSize: 4, maxSize: 5, need: '4-5格', label: '放归 4~5格', conservation: 5, rep: 1 },
      { id: 't2', minSize: 3, maxSize: 3, need: '3格',   label: '放归 3格',   conservation: 4, rep: 1 },
      { id: 't1', minSize: 1, maxSize: 2, need: '1-2格', label: '放归 1~2格', conservation: 3, rep: 1 }
    ],
    photoUrl: './assets/cards/prj_111.jpg',
    palette: ['#047857', '#d1fae5']
  },
  {
    id: 'prj_112', type: 'project', number: 112,
    name: '大型猛兽野化放归',
    desc: '放归园区内 1 只食肉动物 🦁：腾空其围栏复用、倒扣该动物基础魅力并移入弃牌堆，额外 +1 📖 声望。',
    checkMode: 'release_animal', targetTag: 'predator', icon: '🦁',
    tiers: [
      { id: 't3', minSize: 4, maxSize: 5, need: '4-5格', label: '放归 4~5格', conservation: 5, rep: 1 },
      { id: 't2', minSize: 3, maxSize: 3, need: '3格',   label: '放归 3格',   conservation: 4, rep: 1 },
      { id: 't1', minSize: 1, maxSize: 2, need: '1-2格', label: '放归 1~2格', conservation: 3, rep: 1 }
    ],
    photoUrl: './assets/cards/ani_401.jpg',
    palette: ['#991b1b', '#fee2e2']
  },
  {
    id: 'prj_113', type: 'project', number: 113,
    name: '食草动物跨洲繁育计划',
    desc: '跨洲合作繁育：拥有对应大洲合作动物园 + 至少 2 个食草动物 🌿 标识即可认领该档位，获得 +2 🛡️ 保护点与 +1 📖 声望。',
    checkMode: 'breeding_program', targetTag: 'herbivore', icon: '🌿',
    tiers: [
      { id: 't3', partnerReq: 'africa',   tagReq: 'herbivore', tagNeed: 2, need: '非盟+2草', label: '非洲合作园+2食草', conservation: 2, rep: 1 },
      { id: 't2', partnerReq: 'asia',     tagReq: 'herbivore', tagNeed: 2, need: '亚盟+2草', label: '亚洲合作园+2食草', conservation: 2, rep: 1 },
      { id: 't1', partnerReq: 'americas', tagReq: 'herbivore', tagNeed: 2, need: '美盟+2草', label: '美洲合作园+2食草', conservation: 2, rep: 1 }
    ],
    photoUrl: './assets/cards/ani_424.jpg',
    palette: ['#166534', '#dcfce7']
  },
  {
    id: 'prj_114', type: 'project', number: 114,
    name: '两栖与爬行物种放归',
    desc: '放归园区内 1 只爬行动物 🦎：腾空其围栏/爬行馆舱位、倒扣基础魅力并移入弃牌堆，额外 +1 📖 声望。',
    checkMode: 'release_animal', targetTag: 'reptile', icon: '🦎',
    tiers: [
      { id: 't3', minSize: 4, maxSize: 5, need: '4-5格', label: '放归 4~5格', conservation: 5, rep: 1 },
      { id: 't2', minSize: 3, maxSize: 3, need: '3格',   label: '放归 3格',   conservation: 4, rep: 1 },
      { id: 't1', minSize: 1, maxSize: 2, need: '1-2格', label: '放归 1~2格', conservation: 3, rep: 1 }
    ],
    photoUrl: './assets/cards/ani_453.jpg',
    palette: ['#3f6212', '#ecfccb']
  },
  {
    id: 'prj_115', type: 'project', number: 115,
    name: '灵长类跨洲繁育计划',
    desc: '跨洲合作繁育：拥有对应大洲合作动物园 + 至少 2 个灵长类 🦍 标识即可认领该档位，获得 +2 🛡️ 保护点与 +1 📖 声望。',
    checkMode: 'breeding_program', targetTag: 'primate', icon: '🦍',
    tiers: [
      { id: 't3', partnerReq: 'africa',   tagReq: 'primate', tagNeed: 2, need: '非盟+2灵', label: '非洲合作园+2灵长', conservation: 2, rep: 1 },
      { id: 't2', partnerReq: 'asia',     tagReq: 'primate', tagNeed: 2, need: '亚盟+2灵', label: '亚洲合作园+2灵长', conservation: 2, rep: 1 },
      { id: 't1', partnerReq: 'americas', tagReq: 'primate', tagNeed: 2, need: '美盟+2灵', label: '美洲合作园+2灵长', conservation: 2, rep: 1 }
    ],
    photoUrl: './assets/cards/prj_115.jpg',
    palette: ['#92400e', '#fef3c7']
  },
  {
    id: 'prj_116', type: 'project', number: 116,
    name: '联合科学研究项目',
    desc: '统计你拥有的科研标识 🔬 总数（含合作大学与赞助商）。',
    checkMode: 'tag_count', targetTag: 'science', icon: '🔬',
    tiers: [
      { id: 't3', need: 5, label: '5个科研', conservation: 5 },
      { id: 't2', need: 4, label: '4个科研', conservation: 4 },
      { id: 't1', need: 2, label: '2个科研', conservation: 2 }
    ],
    photoUrl: './assets/cards/spo_201.jpg',
    palette: ['#0f766e', '#ccfbf1']
  },
  {
    id: 'prj_117', type: 'project', number: 117,
    name: '美洲国家公园放归',
    desc: '放归园区内 1 只美洲 🏔️ 动物：腾空其围栏复用、倒扣该动物基础魅力并移入弃牌堆，额外 +1 📖 声望。',
    checkMode: 'release_animal', targetTag: 'americas', icon: '🏔️',
    tiers: [
      { id: 't3', minSize: 4, maxSize: 5, need: '4-5格', label: '放归 4~5格', conservation: 5, rep: 1 },
      { id: 't2', minSize: 3, maxSize: 3, need: '3格',   label: '放归 3格',   conservation: 4, rep: 1 },
      { id: 't1', minSize: 1, maxSize: 2, need: '1-2格', label: '放归 1~2格', conservation: 3, rep: 1 }
    ],
    photoUrl: './assets/cards/ani_442.jpg',
    palette: ['#b91c1c', '#fee2e2']
  },
  {
    id: 'prj_118', type: 'project', number: 118,
    name: '欧洲与澳洲生态保育',
    desc: '统计你拥有的欧洲 🏛️ 与大洋洲 🦘 标识合计数量。',
    checkMode: 'dual_tag_sum', targetTags: ['europe', 'australia'], icon: '🦘',
    tiers: [
      { id: 't3', need: 5, label: '5个欧/澳', conservation: 5 },
      { id: 't2', need: 4, label: '4个欧/澳', conservation: 4 },
      { id: 't1', need: 2, label: '2个欧/澳', conservation: 2 }
    ],
    photoUrl: './assets/cards/ani_425.jpg',
    palette: ['#1d4ed8', '#dbeafe']
  },
  {
    id: 'prj_119', type: 'project', number: 119,
    name: '熊科高山栖息地保护',
    desc: '统计你拥有的熊科 🐻 标识总数。',
    checkMode: 'tag_count', targetTag: 'bear', icon: '🐻',
    tiers: [
      { id: 't3', need: 4, label: '4个熊科', conservation: 5 },
      { id: 't2', need: 3, label: '3个熊科', conservation: 4 },
      { id: 't1', need: 2, label: '2个熊科', conservation: 2 }
    ],
    photoUrl: './assets/cards/prj_119.jpg',
    palette: ['#5c2d0c', '#f5ebe0']
  }
];

// ============================================================================
// 终局计分卡 (Final Scoring Cards — 暗红烫金)
// ============================================================================
export const FINAL_SCORING_CARDS = [
  {
    id: 'fin_01',
    name: '科研先锋动物园',
    icon: '🔬',
    desc: '终局结算时，根据你拥有的【科研标识 🔬】数量获得额外保护点数：3个→+1🛡️，4个→+2🛡️，5个→+3🛡️，6+个→+4🛡️。',
    evaluate(player, helpers) {
      const cnt = helpers.countTag(player, 'science');
      const pts = cnt >= 6 ? 4 : cnt >= 5 ? 3 : cnt >= 4 ? 2 : cnt >= 3 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 个科研标识 🔬 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_02',
    name: '巨兽生态动物园',
    icon: '🐘',
    desc: '终局结算时，根据你园内已打出的【尺寸 ≥ 4 大型动物】数量获得保护点数：1只→+1🛡️，2只→+2🛡️，3只→+3🛡️，4+只→+4🛡️。',
    evaluate(player) {
      const cnt = player.zooAnimals.filter(a => (a.size || 0) >= 4).length;
      const pts = Math.min(4, cnt);
      return { conservation: pts, detail: `拥有 ${cnt} 只大型巨兽 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_03',
    name: '精致小型动物乐园',
    icon: '🦊',
    desc: '终局结算时，根据你园内已打出的【尺寸 ≤ 2 或爱宠动物】数量获得保护点数：2只→+1🛡️，4只→+2🛡️，5只→+3🛡️，6+只→+4🛡️。',
    evaluate(player) {
      const cnt = player.zooAnimals.filter(a => (a.size || 0) <= 2 || a.reqPettingZoo).length;
      const pts = cnt >= 6 ? 4 : cnt >= 5 ? 3 : cnt >= 4 ? 2 : cnt >= 2 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 只小型/爱宠动物 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_04',
    name: '建筑大师动物园',
    icon: '🏗️',
    desc: '终局结算时，根据你版图上【已覆盖建造的六边形总格数】获得保护点数：14格→+1🛡️，18格→+2🛡️，22格→+3🛡️，26+格→+4🛡️。',
    evaluate(player) {
      const cnt = player.occupiedHexKeys.size;
      const pts = cnt >= 26 ? 4 : cnt >= 22 ? 3 : cnt >= 18 ? 2 : cnt >= 14 ? 1 : 0;
      return { conservation: pts, detail: `园区建设覆盖 ${cnt} 格 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_05',
    name: '赞助商战略伙伴',
    icon: '🏛️',
    desc: '终局结算时，根据你已打出的【赞助商卡数量】获得保护点数：2张→+1🛡️，3张→+2🛡️，4张→+3🛡️，5+张→+4🛡️。',
    evaluate(player) {
      const cnt = player.sponsors.length;
      const pts = cnt >= 5 ? 4 : cnt >= 4 ? 3 : cnt >= 3 ? 2 : cnt >= 2 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 张赞助商卡 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_06',
    name: '学术声望动物园',
    icon: '📖',
    desc: '终局结算时，根据你的【声望等级 📖】获得保护点数：6级→+1🛡️，9级→+2🛡️，12级→+3🛡️，15级→+4🛡️。',
    evaluate(player) {
      const r = player.reputation;
      const pts = r >= 15 ? 4 : r >= 12 ? 3 : r >= 9 ? 2 : r >= 6 ? 1 : 0;
      return { conservation: pts, detail: `声望达到 ${r} 级 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_07',
    name: '保护项目领航者',
    icon: '🛡️',
    desc: '终局结算时，根据你已支持的【保护项目方块数量】获得保护点数：1个→+1🛡️，2个→+2🛡️，3个→+3🛡️，4+个→+4🛡️。',
    evaluate(player) {
      const cnt = player.supportedProjectsCount;
      const pts = Math.min(4, cnt);
      return { conservation: pts, detail: `共支持 ${cnt} 项保护计划 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_08',
    name: '生态多样性先锋',
    icon: '🧬',
    desc: '终局结算时，根据你园内拥有的【不同动物分类标识种类数】获得保护点数：4种→+1🛡️，5种→+2🛡️，6种→+3🛡️，7+种→+4🛡️。',
    evaluate(player, helpers) {
      const baseCats = ['predator', 'herbivore', 'bird', 'reptile', 'primate', 'bear', 'petting'];
      const cats = (helpers && helpers.pack && helpers.pack.marineExpansion)
        ? [...baseCats, 'sea']
        : baseCats;
      const cnt = cats.filter(c => helpers.countTag(player, c) > 0).length;
      const pts = cnt >= 7 ? 4 : cnt >= 6 ? 3 : cnt >= 5 ? 2 : cnt >= 4 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 种不同动物分类 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_09',
    name: '环水生态示范园',
    icon: '💧',
    desc: '终局结算时，根据你拥有的【水域标识 💧】总数获得保护点数：2个→+1🛡️，3个→+2🛡️，4个→+3🛡️，5+个→+4🛡️。',
    evaluate(player, helpers) {
      const cnt = helpers.countTag(player, 'water');
      const pts = cnt >= 5 ? 4 : cnt >= 4 ? 3 : cnt >= 3 ? 2 : cnt >= 2 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 个水域标识 💧 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_10',
    name: '国际同盟动物园',
    icon: '🤝',
    desc: '终局结算时，根据你拥有的【合作动物园 + 合作大学总数】获得保护点数：3个→+1🛡️，4个→+2🛡️，5个→+3🛡️，6+个→+4🛡️。',
    evaluate(player) {
      const cnt = (player.partners ? player.partners.length : 0) + (player.universities ? player.universities.length : 0);
      const pts = cnt >= 6 ? 4 : cnt >= 5 ? 3 : cnt >= 4 ? 2 : cnt >= 3 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 项合作园与大学 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_11',
    name: '自然山石景观园',
    icon: '🪨',
    desc: '终局结算时，根据你拥有的【岩石标识 🪨】总数获得保护点数：2个→+1🛡️，3个→+2🛡️，4个→+3🛡️，5+个→+4🛡️。',
    evaluate(player, helpers) {
      const cnt = helpers.countTag(player, 'rock');
      const pts = cnt >= 5 ? 4 : cnt >= 4 ? 3 : cnt >= 3 ? 2 : cnt >= 2 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 个岩石标识 🪨 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_12',
    name: '草食群落生态园',
    icon: '🌿',
    desc: '终局结算时，根据你拥有的【食草动物标识 🌿】总数获得保护点数：3个→+1🛡️，4个→+2🛡️，5个→+3🛡️，6+个→+4🛡️。',
    evaluate(player, helpers) {
      const cnt = helpers.countTag(player, 'herbivore');
      const pts = cnt >= 6 ? 4 : cnt >= 5 ? 3 : cnt >= 4 ? 2 : cnt >= 3 ? 1 : 0;
      return { conservation: pts, detail: `拥有 ${cnt} 个食草动物标识 🌿 (+${pts}🛡️)` };
    }
  },
  {
    id: 'fin_13',
    name: '观景亭阁游乐园',
    icon: '🏛️',
    desc: '终局结算时，根据你园内建成的【售货亭 + 观景凉亭总数】获得保护点数：3座→+1🛡️，4座→+2🛡️，5座→+3🛡️，6+座→+4🛡️。',
    evaluate(player) {
      const cnt = (player.buildings || []).filter(b => b.type === 'kiosk' || b.type === 'pavilion').length;
      const pts = cnt >= 6 ? 4 : cnt >= 5 ? 3 : cnt >= 4 ? 2 : cnt >= 3 ? 1 : 0;
      return { conservation: pts, detail: `建成 ${cnt} 座售货亭与凉亭 (+${pts}🛡️)` };
    }
  }
];

// 支持保护项目时可解锁的玩家版图左侧 7 槽位奖励（原版区分：紫色每轮休息持续奖励 4 格 + 黄色一次性即时奖励 3 格）
export const CONSERVATION_UNLOCK_BONUSES = [
  {
    id: 'rec_coins_5',
    timing: 'recurring',
    shortLabel: '休息 +5¤',
    name: '每轮 +5 金币',
    icon: '💰',
    desc: '解锁当下立即 +5 💰，且此后每次咖啡休息自动再获 +5 💰！'
  },
  {
    id: 'rec_snap',
    timing: 'recurring',
    shortLabel: '休息截胡',
    name: '每轮免费截胡 1 牌',
    icon: '🃏',
    desc: '解锁当下无视声望从收藏夹免费自选 1 张牌，且此后每次咖啡休息再触发 1 次！'
  },
  {
    id: 'rec_enc_2',
    timing: 'recurring',
    shortLabel: '休息2格围栏',
    name: '每轮免费 2 格围栏',
    icon: '🏗️',
    desc: '解锁当下免费建造 1 座 2 格标准围栏（无空地改领 +4 💰），且此后每次咖啡休息再触发 1 次！'
  },
  {
    id: 'rec_pouch_appeal',
    timing: 'recurring',
    shortLabel: '休息育儿袋',
    name: '每轮育儿袋 +2 魅力',
    icon: '🎟️',
    desc: '解锁当下可选 1 张手牌塞入育儿袋换 +2 🎟️ 魅力（放弃或无牌改领 +2 💰），此后每次休息再触发 1 次！'
  },
  {
    id: 'gain_worker',
    timing: 'instant',
    shortLabel: '+1 员工',
    name: '招募 1 名协会员工',
    icon: '👷',
    desc: '立即永久获得 1 名立即可用的协会员工（上限 4 名；满员改领 +4 💰）。'
  },
  {
    id: 'coins_12',
    timing: 'instant',
    shortLabel: '+12¤',
    name: '一次性 +12 金币',
    icon: '💰',
    desc: '立即获得 +12 💰 高额现金爆发（仅生效本次，休息阶段不重复）。'
  },
  {
    id: 'x_tokens_3',
    timing: 'instant',
    shortLabel: '+3 X',
    name: '一次性 +3 枚 X 标记',
    icon: '✖️',
    desc: '立即获得 +3 ✖️ 增强标记大幅提升后续回合爆发（仅生效本次，休息不重复）。'
  }
];

// 保护轨 5 / 8 点公共抢占奖励板块池（原版高还原 8 枚，不含升级以严格守护 5 选 4 上限；每局随机抽 4 枚，5 点与 8 点各摆 2 枚，先到先得拿走即永久移除）
export const CONSERVATION_BONUS_TILES = [
  {
    id: 'bt_enc3',
    name: '免费 3 格标准围栏',
    shortLabel: '免费3格围栏',
    icon: 'hex',
    desc: '在沙盘上免费建造 1 座 3 格标准围栏（0 金币并可领取覆盖格奖励；无空地或跳过改领 +4 金币）。'
  },
  {
    id: 'bt_pav_kiosk',
    name: '免费凉亭或售货亭',
    shortLabel: '免费亭阁',
    icon: 'pavilion',
    desc: '在沙盘上免费建造 1 座凉亭（+1 魅力）或售货亭（休息按邻接收益建筑产币），并领覆盖格奖励。'
  },
  {
    id: 'bt_rep2',
    name: '声望 +2',
    shortLabel: '+2 声望',
    icon: 'reputation',
    desc: '立即提升 +2 点声望，解锁更高展示区触及范围与声望轨里程碑！'
  },
  {
    id: 'bt_x3',
    name: '+3 枚 X 标记',
    shortLabel: '+3 X 标记',
    icon: 'xtoken',
    desc: '立即获得 +3 枚 X 增强标记，大幅强化后续关键行动！'
  },
  {
    id: 'bt_snap',
    name: '免费精准截胡 1 张牌',
    shortLabel: '精准截胡',
    icon: 'snap',
    desc: '无视声望限制，立即从中央 6 张展示区免费任选 1 张牌加入手牌！'
  },
  {
    id: 'bt_clever_x1',
    name: '+1 X 标记并机敏滑移',
    shortLabel: '+1X + 机敏',
    icon: 'clever',
    desc: '立即获得 +1 枚 X 标记，并可将任意 1 张行动卡滑移至 1 号槽位重排冷却节奏！'
  },
  {
    id: 'bt_pouch2',
    name: '育儿袋收纳至多 2 牌',
    shortLabel: '育儿袋 ×2',
    icon: 'pouch',
    desc: '可将至多 2 张手牌塞入育儿袋，每张立即提供 +2 魅力（若放弃或无手牌改领 +2 金币）。'
  },
  {
    id: 'bt_draw2_appeal2',
    name: '抽 2 张牌 + 2 魅力',
    shortLabel: '抽2牌+2魅',
    icon: 'cards',
    desc: '立即从主牌库抽取 2 张牌加入手牌，并获得 +2 点魅力！'
  }
];
