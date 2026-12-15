// ============================================================================
// 《方舟动物园》全套官方地图（基础 A/0/1~8 + 地图包1 9~10 + 地图包2 11~14 + 海洋珊瑚礁 C）
// 及 1:1 对应的霍格沃茨魔法世界全套 16 张奇兽保护区版图
// 每张版图均拥有独特的非对称有机轮廓、差异化岩水结构与完整官方被动规则！
// ============================================================================

/**
 * 通用不规则六边形网格构造器（支持任意缺口 omit 与外延 extra，彻底打破统一 9x6 矩形！）
 * 采用平顶 Odd-Q 坐标：q = col, r = row - Math.floor(col / 2)
 */
export function buildHexMap({
  omit = [],
  extra = [],
  terrain = {},
  bonuses = {},
  lvl2 = [],
  zones = null,
  startingBuildings = null,
  startingCoins = 0
} = {}) {
  const omitSet = new Set(omit);
  const lvl2Set = new Set(lvl2);
  const seen = new Set();
  const cells = [];

  const addCell = (col, row) => {
    const key = `${col},${row}`;
    if (omitSet.has(key) || seen.has(key)) return;
    seen.add(key);
    cells.push({
      col,
      row,
      key,
      q: col,
      r: row - Math.floor(col / 2),
      terrain: terrain[key] || 'grass', // 'grass' | 'water' | 'rock' | 'tower' | 'outdoor' | 'restaurant' | 'harbor' | 'institute'
      bonus: bonuses[key] || null,      // 'coin5' | 'coin2' | 'rep1' | 'xtoken' | 'card1' | 'clever' | 'appeal2' | 'dig' | 'hollywood' | 'icecream' | 'ai_core' | 'cave'
      reqBuild2: lvl2Set.has(key),
      zone: zones ? (zones[key] || null) : null
    });
  };

  for (let col = 0; col < 9; col++) {
    const maxRow = col % 2 === 0 ? 6 : 5;
    for (let row = 0; row < maxRow; row++) {
      addCell(col, row);
    }
  }
  for (const [col, row] of extra) {
    addCell(col, row);
  }

  return {
    cells,
    startingBuildings: startingBuildings || [],
    startingCoins
  };
}

// ============================================================================
// 一、标准版 & 官方地图包 1/2 全 16 张地图（Maps A, 0, 1~14）+ 海洋专属地图 C
// ============================================================================

// Map 9 五大洲分区辅助映射
const MAP_9_ZONES = {
  // 西北美洲区 (americas)
  '0,1': 'americas', '0,2': 'americas', '1,0': 'americas', '1,1': 'americas', '2,0': 'americas', '2,1': 'americas',
  // 西南非洲区 (africa)
  '0,3': 'africa', '0,4': 'africa', '1,2': 'africa', '1,3': 'africa', '2,3': 'africa', '2,4': 'africa',
  // 中央欧洲区 (europe)
  '3,1': 'europe', '3,2': 'europe', '4,1': 'europe', '4,2': 'europe', '4,3': 'europe', '5,2': 'europe',
  // 东北亚洲区 (asia)
  '5,0': 'asia', '5,1': 'asia', '6,0': 'asia', '6,1': 'asia', '7,0': 'asia', '7,1': 'asia',
  // 东南大洋区 (oceania)
  '5,3': 'oceania', '6,2': 'oceania', '6,3': 'oceania', '7,2': 'oceania', '7,3': 'oceania', '8,3': 'oceania'
};

// Map 13 三大蓝图规划区辅助映射
const MAP_13_ZONES = {
  // 西区 (sector_a: 9 格可建)
  '0,1': 'sector_a', '0,2': 'sector_a', '0,3': 'sector_a', '1,0': 'sector_a', '1,1': 'sector_a', '1,2': 'sector_a', '1,3': 'sector_a', '2,1': 'sector_a', '2,2': 'sector_a',
  // 中区 (sector_b: 9 格可建)
  '3,1': 'sector_b', '3,2': 'sector_b', '3,3': 'sector_b', '4,1': 'sector_b', '4,2': 'sector_b', '4,3': 'sector_b', '4,4': 'sector_b', '5,1': 'sector_b', '5,2': 'sector_b',
  // 东区 (sector_c: 9 格可建)
  '6,1': 'sector_c', '6,2': 'sector_c', '6,3': 'sector_c', '7,0': 'sector_c', '7,1': 'sector_c', '7,2': 'sector_c', '7,3': 'sector_c', '8,1': 'sector_c', '8,2': 'sector_c'
};

export const OFFICIAL_ZOO_MAPS = [
  // --- 基础入门 2 张 ---
  {
    id: 'map_a',
    group: '基础入门（官方 Maps A / 0）',
    biomeId: 'map_a',
    shapeTag: '舒展斜坡轮廓',
    name: '地图 A · 晨曦入门园（官方首局）',
    subtitle: '官方教学首局版图：开局即免费自带 1 座 3 格空围栏与 1 座售货亭，零门槛直入高速扩张！',
    passiveId: 'map_a_starter',
    ...buildHexMap({
      omit: ['8,5'],
      extra: [[9, 1], [9, 2]],
      terrain: {
        '0,0': 'rock', '1,0': 'rock', '0,1': 'rock',
        '7,0': 'water', '8,0': 'water', '8,1': 'water',
        '3,4': 'water', '4,5': 'water',
        '7,4': 'rock', '8,4': 'rock'
      },
      bonuses: {
        '2,0': 'xtoken', '4,0': 'card1', '6,1': 'coin5', '9,1': 'rep1',
        '3,2': 'coin5', '5,2': 'clever', '6,3': 'rep1', '5,4': 'xtoken', '7,2': 'card1'
      },
      lvl2: ['5,1', '5,2', '6,1', '6,2', '7,2', '6,3'],
      startingBuildings: [
        { type: 'enc_3', cells: ['0,4', '0,5', '1,4'] },
        { type: 'kiosk', cells: ['1,3'] }
      ]
    })
  },
  {
    id: 'map_0',
    group: '基础入门（官方 Maps A / 0）',
    biomeId: 'map_0',
    shapeTag: '对称皇家林苑轮廓',
    name: '地图 0 · 阳光皇家林苑（标准入门）',
    subtitle: '均衡开阔的皇家园林：开局 +3 💰，每覆盖 1 格版图奖励额外获赠 +1 🎟️ 魅力！',
    passiveId: 'park_resort',
    startingCoins: 3,
    ...buildHexMap({
      omit: ['0,0', '8,5'],
      extra: [[-1, 2], [9, 2]],
      terrain: {
        '0,1': 'water', '1,0': 'water', '0,2': 'water',
        '4,0': 'rock', '5,0': 'rock', '5,1': 'rock',
        '3,4': 'water', '4,5': 'water',
        '7,3': 'rock', '8,3': 'rock', '8,4': 'rock'
      },
      bonuses: {
        '-1,2': 'card1', '2,1': 'xtoken', '2,3': 'coin5', '4,2': 'rep1',
        '5,2': 'clever', '6,1': 'coin5', '6,4': 'rep1', '7,2': 'xtoken', '9,2': 'card1'
      },
      lvl2: ['2,2', '2,3', '4,2', '5,2', '6,1', '6,2']
    })
  },

  // --- 基础进阶 8 张（官方 Maps 1~8） ---
  {
    id: 'map_1',
    group: '基础进阶（官方 Maps 1~8）',
    biomeId: 'map_a',
    shapeTag: '高地悬崖岬角轮廓',
    name: '地图 1 · 翠岭瞭望塔（Observation Tower）',
    subtitle: '全景瞭望塔嵌于东北岩崖：每当紧邻瞭望塔的标准围栏入驻动物时，立即额外 +2 🎟️ 魅力！',
    passiveId: 'observation_tower',
    ...buildHexMap({
      omit: ['0,5', '1,4', '8,5'],
      extra: [[9, 0], [9, 1], [9, 2], [9, 3]],
      terrain: {
        '5,0': 'rock', '6,0': 'rock', '7,0': 'rock',
        '6,1': 'tower',
        '1,1': 'rock', '2,1': 'rock', '1,2': 'rock',
        '2,5': 'water', '3,4': 'water', '4,5': 'water',
        '7,4': 'rock', '8,4': 'water'
      },
      bonuses: {
        '0,2': 'card1', '2,0': 'xtoken', '3,2': 'coin5', '4,3': 'rep1',
        '6,2': 'clever', '7,1': 'coin5', '7,3': 'xtoken', '9,1': 'rep1', '9,3': 'card1'
      },
      lvl2: ['5,1', '6,2', '7,1', '7,2', '5,2', '6,3']
    })
  },
  {
    id: 'map_2',
    group: '基础进阶（官方 Maps 1~8）',
    biomeId: 'map_b',
    shapeTag: '水泽半岛内湾轮廓',
    name: '地图 2 · 湖畔户外园（Outdoor Areas）',
    subtitle: '中央水岸矗立户外栖息区：所有紧邻户外区的标准围栏逻辑容量 +2（1 格可装 3 格兽，3 格可装 5 格巨兽）！',
    passiveId: 'outdoor_areas',
    ...buildHexMap({
      omit: ['0,0', '8,0', '4,5'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '3,2': 'water', '4,3': 'water', '5,2': 'water', '5,3': 'water',
        '4,2': 'outdoor',
        '0,1': 'rock', '1,0': 'rock', '1,1': 'rock',
        '7,1': 'rock', '8,1': 'rock', '8,2': 'rock'
      },
      bonuses: {
        '-1,2': 'card1', '2,1': 'xtoken', '2,3': 'coin5', '3,1': 'rep1',
        '5,1': 'clever', '6,2': 'coin5', '6,4': 'rep1', '7,3': 'xtoken', '9,2': 'card1'
      },
      lvl2: ['3,1', '4,1', '5,1', '6,2', '6,3', '3,3']
    })
  },
  {
    id: 'map_3',
    group: '基础进阶（官方 Maps 1~8）',
    biomeId: 'map_b',
    shapeTag: '月牙银湖港湾轮廓',
    name: '地图 3 · 银湖湿地园（Silver Lake）',
    subtitle: '广阔中央银湖环抱 10 格「+2💰」返现湖岸：覆盖湖岸即刻回血，构建极致流畅的环湖现金流！',
    passiveId: 'silver_lake',
    ...buildHexMap({
      omit: ['4,5', '0,0', '8,0'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '3,2': 'water', '4,2': 'water', '4,3': 'water', '5,2': 'water', '4,4': 'water',
        '0,1': 'rock', '1,0': 'rock', '0,2': 'rock',
        '7,0': 'rock', '8,1': 'rock', '7,4': 'rock'
      },
      bonuses: {
        // 环湖 8 格 +2💰 返现 + 外圈战略奖励
        '2,2': 'coin2', '3,1': 'coin2', '4,1': 'coin2', '5,1': 'coin2',
        '6,2': 'coin2', '6,3': 'coin2', '5,3': 'coin2', '3,3': 'coin2',
        '2,3': 'coin2', '3,4': 'coin2',
        '1,1': 'card1', '2,0': 'xtoken', '6,1': 'clever', '7,2': 'rep1', '8,3': 'coin5', '1,3': 'rep1'
      },
      lvl2: ['4,1', '5,1', '6,2', '5,3', '3,3', '2,2']
    })
  },
  {
    id: 'map_4',
    group: '基础进阶（官方 Maps 1~8）',
    biomeId: 'map_harbor',
    shapeTag: '西南深水港凹口轮廓',
    name: '地图 4 · 商业港口园（Commercial Harbor）',
    subtitle: '贴临左下商业港口后激活：每回合建造/打牌可自动获得商港贸易红利，弃牌即可变现 +3💰（并赠首航补给）！',
    passiveId: 'commercial_harbor',
    ...buildHexMap({
      omit: ['0,5', '1,4', '8,0'],
      extra: [[9, 1], [9, 2], [9, 3]],
      terrain: {
        '0,4': 'harbor',
        '0,3': 'water', '1,3': 'water', '2,4': 'water', '2,5': 'water',
        '6,0': 'water', '7,0': 'water',
        '2,0': 'rock', '3,0': 'rock', '7,3': 'rock', '8,4': 'rock', '8,5': 'rock'
      },
      bonuses: {
        '0,2': 'card1', '2,2': 'coin5', '3,1': 'rep1', '4,2': 'clever',
        '5,1': 'xtoken', '6,2': 'coin5', '6,4': 'rep1', '8,2': 'xtoken', '9,2': 'card1'
      },
      lvl2: ['3,2', '4,2', '5,2', '6,2', '6,3', '7,2']
    })
  },
  {
    id: 'map_5',
    group: '基础进阶（官方 Maps 1~8）',
    biomeId: 'map_0',
    shapeTag: '四翼中心庭院轮廓',
    name: '地图 5 · 中心餐厅园（Park Restaurant）',
    subtitle: '中央矗立全景园区餐厅：每次休息阶段，餐厅周围每有 1 格被建筑覆盖即产 +1💰（合围 6 格稳定 +6💰/轮）！',
    passiveId: 'park_restaurant',
    ...buildHexMap({
      omit: ['0,0', '0,5', '8,0', '8,5'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '4,2': 'restaurant',
        '1,0': 'water', '2,0': 'water', '1,1': 'water',
        '6,4': 'water', '7,4': 'water', '8,4': 'water',
        '0,4': 'rock', '1,4': 'rock', '7,0': 'rock', '8,1': 'rock'
      },
      bonuses: {
        '-1,2': 'card1', '2,2': 'coin5', '3,1': 'xtoken', '4,1': 'rep1',
        '5,2': 'clever', '6,1': 'coin5', '4,4': 'rep1', '7,2': 'xtoken', '9,2': 'card1'
      },
      lvl2: ['3,2', '4,1', '5,1', '5,2', '4,3', '3,3']
    })
  },
  {
    id: 'map_6',
    group: '基础进阶（官方 Maps 1~8）',
    biomeId: 'map_0',
    shapeTag: '学院阶梯半岛轮廓',
    name: '地图 6 · 自然研究所（Research Institute）',
    subtitle: '任意建筑紧邻左下自然研究所后激活：打出动物牌时自动无视 1 项前置条件（标识/合作园/动物II）！',
    passiveId: 'research_institute',
    ...buildHexMap({
      omit: ['0,0', '1,0', '8,5'],
      extra: [[9, 0], [9, 1], [9, 2]],
      terrain: {
        '0,4': 'institute',
        '0,1': 'rock', '0,2': 'rock', '1,1': 'rock',
        '4,0': 'water', '5,0': 'water', '5,1': 'water',
        '3,4': 'water', '4,5': 'water',
        '7,3': 'rock', '8,3': 'rock', '8,4': 'rock'
      },
      bonuses: {
        '2,1': 'card1', '2,3': 'xtoken', '3,2': 'coin5', '4,2': 'rep1',
        '5,2': 'clever', '6,1': 'coin5', '6,4': 'rep1', '8,1': 'xtoken', '9,1': 'card1'
      },
      lvl2: ['2,2', '2,3', '4,2', '5,2', '6,1', '6,2']
    })
  },
  {
    id: 'map_7',
    group: '基础进阶（官方 Maps 1~8）',
    biomeId: 'map_0',
    shapeTag: '三瓣扇形广场轮廓',
    name: '地图 7 · 冰激凌广场（Ice Cream Parlors）',
    subtitle: '三象限分布 3 处冷饮摊位：每覆盖 1 处 +2💰；3 处全清后，每次休息全园每座售货亭额外 +1💰！',
    passiveId: 'ice_cream_parlors',
    ...buildHexMap({
      omit: ['4,0', '0,5', '8,5'],
      extra: [[-1, 2], [9, 2], [4, 6]],
      terrain: {
        '0,0': 'rock', '1,0': 'rock',
        '7,0': 'water', '8,0': 'water', '8,1': 'water',
        '2,4': 'water', '3,4': 'water',
        '6,3': 'rock', '7,4': 'rock', '8,4': 'rock'
      },
      bonuses: {
        '1,2': 'icecream', '6,1': 'icecream', '4,4': 'icecream',
        '-1,2': 'card1', '2,1': 'xtoken', '3,2': 'coin5', '5,2': 'clever',
        '7,2': 'rep1', '5,4': 'coin5', '9,2': 'card1', '2,3': 'rep1'
      },
      lvl2: ['3,2', '4,2', '5,2', '6,1', '4,4', '5,3']
    })
  },
  {
    id: 'map_8',
    group: '基础进阶（官方 Maps 1~8）',
    biomeId: 'map_canyon',
    shapeTag: '好莱坞阶梯山脊轮廓',
    name: '地图 8 · 好莱坞山丘（Hollywood Hills）',
    subtitle: '山丘高地分布 3 处星光 [H] 格：每覆盖 1 处检索 1 张赞助商入库；全部 3 处覆盖后所有赞助商等级需求永久 -1！',
    passiveId: 'hollywood_hills',
    ...buildHexMap({
      omit: ['0,5', '8,0', '8,1'],
      extra: [[-1, 1], [-1, 2], [9, 3], [9, 4]],
      terrain: {
        '0,0': 'rock', '1,0': 'rock', '2,0': 'rock',
        '4,1': 'rock', '5,1': 'rock',
        '0,4': 'water', '1,4': 'water', '2,5': 'water',
        '6,4': 'water', '7,4': 'water', '8,5': 'rock'
      },
      bonuses: {
        '2,2': 'hollywood', '5,2': 'hollywood', '7,2': 'hollywood',
        '-1,1': 'card1', '3,1': 'xtoken', '3,3': 'coin5', '4,4': 'rep1',
        '6,1': 'coin5', '6,3': 'clever', '8,3': 'rep1', '9,3': 'xtoken'
      },
      lvl2: ['4,2', '5,2', '6,2', '7,2', '5,3', '6,3']
    })
  },

  // --- 官方地图包 1（Maps 9~10） ---
  {
    id: 'map_9',
    group: '官方地图包 1（Maps 9~10）',
    biomeId: 'map_b',
    shapeTag: '五大洲色块拼图轮廓',
    name: '地图 9 · 地理分区园（Geographical Zoo）',
    subtitle: '版图划为五大洲生态色块区：动物入驻覆盖对应大洲区立即领洲奖（+3💰 & +1声望），集齐 5 洲再赠 +1 保护点！',
    passiveId: 'geographical_zoo',
    ...buildHexMap({
      omit: ['0,0', '0,5', '8,0', '8,5'],
      extra: [[4, 6], [8, 1], [8, 2], [8, 4]],
      terrain: {
        '3,0': 'rock', '4,0': 'rock',
        '2,2': 'water', '3,3': 'water',
        '6,4': 'water', '7,4': 'water',
        '8,1': 'rock', '8,2': 'rock'
      },
      bonuses: {
        '1,0': 'card1', '1,3': 'xtoken', '4,2': 'clever', '6,1': 'coin5',
        '7,2': 'rep1', '2,4': 'coin5', '5,3': 'rep1', '3,4': 'xtoken', '5,0': 'card1'
      },
      lvl2: ['3,2', '4,2', '5,2', '4,3', '6,2', '5,1'],
      zones: MAP_9_ZONES
    })
  },
  {
    id: 'map_10',
    group: '官方地图包 1（Maps 9~10）',
    biomeId: 'map_canyon',
    shapeTag: '峡谷救助营地轮廓',
    name: '地图 10 · 野生救助站（Rescue Station）',
    subtitle: '园内散布 5 处「挖掘」营地格：覆盖即翻牌库顶收容动物至救助档案，永久保留其全部大洲与分类标识！',
    passiveId: 'rescue_station',
    ...buildHexMap({
      omit: ['0,5', '4,0', '8,5'],
      extra: [[-1, 2], [9, 2], [4, 6]],
      terrain: {
        '0,0': 'rock', '0,1': 'rock', '1,0': 'rock',
        '7,0': 'rock', '8,0': 'rock', '8,1': 'rock',
        '3,2': 'water', '4,3': 'water', '5,2': 'water',
        '1,4': 'water', '2,5': 'water'
      },
      bonuses: {
        '1,2': 'dig', '3,1': 'dig', '5,1': 'dig', '6,3': 'dig', '4,5': 'dig',
        '-1,2': 'card1', '2,3': 'coin5', '6,2': 'clever', '7,2': 'rep1', '8,3': 'coin5', '9,2': 'xtoken'
      },
      lvl2: ['4,2', '5,1', '6,2', '6,3', '5,3', '3,3']
    })
  },

  // --- 官方地图包 2（Maps 11~14） ---
  {
    id: 'map_11',
    group: '官方地图包 2（Maps 11~14）',
    biomeId: 'map_cavern',
    shapeTag: '双崖天然溶洞轮廓',
    name: '地图 11 · 奇岩溶洞园（Caves）',
    subtitle: '山崖四周散布 4 处溶洞储藏格：每覆盖 1 处溶洞永久手牌上限 +1 并立即获得 +2💰 洞穴藏宝收益！',
    passiveId: 'caves',
    ...buildHexMap({
      omit: ['0,0', '8,0', '4,5'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '1,0': 'rock', '2,0': 'rock', '1,1': 'rock',
        '6,0': 'rock', '7,0': 'rock', '7,1': 'rock',
        '0,5': 'rock', '1,4': 'rock',
        '3,3': 'water', '4,3': 'water', '5,3': 'water'
      },
      bonuses: {
        '2,1': 'cave', '6,1': 'cave', '1,3': 'cave', '7,2': 'cave',
        '-1,2': 'card1', '3,2': 'coin5', '5,2': 'clever', '6,3': 'rep1', '8,3': 'coin5', '4,1': 'xtoken', '9,2': 'rep1'
      },
      lvl2: ['5,2', '6,1', '3,1', '7,2', '2,2', '2,3']
    })
  },
  {
    id: 'map_12',
    group: '官方地图包 2（Maps 11~14）',
    biomeId: 'map_tech',
    shapeTag: '六角方舟核心轮廓',
    name: '地图 12 · 智械方舟园（Artificial Intelligence）',
    subtitle: '中枢分布 4 处「智械核」节点：每覆盖 1 处立即获得 +1 X 标记与 +2 🎟️ 魅力，解锁行动强力爆发！',
    passiveId: 'artificial_intelligence',
    ...buildHexMap({
      omit: ['0,0', '0,5', '8,0', '8,5'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '1,0': 'water', '2,0': 'water', '7,0': 'rock', '8,1': 'rock',
        '1,4': 'rock', '2,5': 'rock', '6,4': 'water', '7,4': 'water',
        '4,0': 'rock', '4,5': 'water'
      },
      bonuses: {
        '2,2': 'ai_core', '4,2': 'ai_core', '6,2': 'ai_core', '4,4': 'ai_core',
        '-1,2': 'card1', '3,1': 'coin5', '5,1': 'rep1', '3,3': 'clever', '5,3': 'coin5', '9,2': 'card1'
      },
      lvl2: ['3,2', '4,2', '5,2', '4,3', '5,3', '3,3']
    })
  },
  {
    id: 'map_13',
    group: '官方地图包 2（Maps 11~14）',
    biomeId: 'map_tech',
    shapeTag: '三舱几何蓝图轮廓',
    name: '地图 13 · 蓝图规划园（Drawing Board）',
    subtitle: '版图分为西/中/东 3 大几何规划区：每完整填满 1 个规划区立即获赠 +1 🌿 保护点与 +4💰 竣工奖金！',
    passiveId: 'drawing_board',
    ...buildHexMap({
      omit: ['0,0', '0,5', '8,0', '8,5'],
      extra: [[4, 6]],
      terrain: {
        '2,0': 'rock', '3,0': 'rock', '2,4': 'water', '2,5': 'water',
        '5,0': 'water', '6,0': 'water', '5,4': 'rock', '6,4': 'rock',
        '0,4': 'water', '8,4': 'rock'
      },
      bonuses: {
        '1,1': 'coin5', '1,3': 'xtoken', '4,1': 'card1', '4,3': 'clever',
        '7,1': 'coin5', '7,3': 'rep1', '3,2': 'rep1', '6,2': 'xtoken', '4,5': 'card1'
      },
      lvl2: ['3,2', '4,2', '5,2', '4,3', '6,2', '2,2'],
      zones: MAP_13_ZONES
    })
  },
  {
    id: 'map_14',
    group: '官方地图包 2（Maps 11~14）',
    biomeId: 'map_c',
    shapeTag: '双湾珊瑚泻湖轮廓',
    name: '地图 14 · 碧波泻湖园（Lagoon）',
    subtitle: '南北双湾珊瑚泻湖切入中腹：每当紧邻泻湖入驻动物或建成水族馆，立即额外获赠 +2💰（满级水族馆 +1 声望）！',
    passiveId: 'lagoon',
    ...buildHexMap({
      omit: ['4,0', '4,5', '0,0', '8,5'],
      extra: [[-1, 2], [-1, 3], [9, 1], [9, 2]],
      terrain: {
        '3,1': 'water', '4,1': 'water', '5,1': 'water',
        '3,4': 'water', '4,4': 'water', '5,4': 'water',
        '0,1': 'rock', '1,0': 'rock', '7,3': 'rock', '8,3': 'rock', '8,4': 'rock'
      },
      bonuses: {
        '-1,2': 'card1', '2,1': 'coin5', '2,3': 'rep1', '4,2': 'clever',
        '4,3': 'coin5', '6,2': 'xtoken', '7,1': 'rep1', '6,3': 'xtoken', '9,2': 'card1'
      },
      lvl2: ['2,2', '2,3', '3,2', '6,1', '7,2', '5,3']
    })
  }
];

// 海洋世界扩展联动专属地图 C（月牙环礁轮廓，非 9x6 矩形！）
export const MARINE_MAP_C = {
  id: 'map_c',
  group: '《海洋世界》联动专属',
  biomeId: 'map_c',
  shapeTag: '月牙珊瑚环礁轮廓',
  name: '地图 C · 珊瑚礁环礁生态园（海洋世界）',
  subtitle: '阳光浅海活体珊瑚礁与暖白珊瑚沙盘环抱：极易建造水族馆，每次邻水建成围栏/水族馆额外 +1 🎟️ 魅力！',
  passiveId: 'coral_cove',
  ...buildHexMap({
    omit: ['0,5', '4,0', '8,5'],
    extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
    terrain: {
      '0,0': 'water', '0,1': 'water', '1,0': 'water',
      '2,4': 'water', '3,4': 'water', '4,5': 'water',
      '7,0': 'water', '8,0': 'water', '8,1': 'water',
      '3,0': 'rock', '4,1': 'rock', '7,3': 'rock', '8,3': 'rock', '8,4': 'rock'
    },
    bonuses: {
      '-1,2': 'card1', '1,1': 'coin5', '2,2': 'rep1', '3,2': 'xtoken',
      '5,1': 'clever', '5,3': 'coin5', '6,2': 'rep1', '7,2': 'card1', '9,2': 'xtoken'
    },
    lvl2: ['4,2', '5,2', '5,3', '6,2', '3,3', '2,2']
  })
};

// ============================================================================
// 二、霍格沃茨魔法世界全套 16 张对应版图（1:1 映射官方 Maps A/0/1~14）
// 全部采用魔法世界专属生物群系（纯黑火山熔岩 / 黑曜黑湖 / 纽特琥珀皮箱）与专属不规则轮廓！
// ============================================================================

const WIZ_MAP_9_ZONES = {
  // 霍格沃茨（europe）、布斯巴顿（africa）、伊法魔尼（americas）、魔法所（asia）、德姆斯特朗（oceania）
  ...MAP_9_ZONES
};

export const WIZARDING_MAPS = [
  // --- 魔法入门 2 张 ---
  {
    id: 'wiz_map_a',
    group: '魔法入门（对应 Maps A / 0）',
    biomeId: 'wiz_highland',
    shapeTag: '霍格莫德林谷轮廓',
    name: '魔法 A · 霍格莫德迎宾保护区',
    subtitle: '对应官方 Map A：开局免费自带 1 座 3 格生态箱与 1 座霍格莫德小摊，轻松开启奇兽收集之旅！',
    passiveId: 'map_a_starter',
    ...buildHexMap({
      omit: ['8,5'],
      extra: [[9, 1], [9, 2]],
      terrain: {
        '0,0': 'rock', '1,0': 'rock', '0,1': 'rock',
        '7,0': 'water', '8,0': 'water', '8,1': 'water',
        '3,4': 'water', '4,5': 'water',
        '7,4': 'rock', '8,4': 'rock'
      },
      bonuses: {
        '2,0': 'xtoken', '4,0': 'card1', '6,1': 'coin5', '9,1': 'rep1',
        '3,2': 'coin5', '5,2': 'clever', '6,3': 'rep1', '5,4': 'xtoken', '7,2': 'card1'
      },
      lvl2: ['5,1', '5,2', '6,1', '6,2', '7,2', '6,3'],
      startingBuildings: [
        { type: 'enc_3', cells: ['0,4', '0,5', '1,4'] },
        { type: 'kiosk', cells: ['1,3'] }
      ]
    })
  },
  {
    id: 'wiz_map_0',
    group: '魔法入门（对应 Maps A / 0）',
    biomeId: 'wiz_map_0',
    shapeTag: '双翼蝴蝶扣皮箱轮廓',
    name: '魔法 0 · 纽特的无痕伸展皮箱',
    subtitle: '对应官方 Map 0：双翼蝴蝶扣手提箱轮廓！开局 +3 加隆，每覆盖 1 格皮箱奖励格额外 +1 奇观度！',
    passiveId: 'park_resort',
    startingCoins: 3,
    ...buildHexMap({
      omit: ['4,0', '4,5'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '0,0': 'rock', '1,0': 'rock', '0,1': 'rock', '2,1': 'rock', '4,1': 'rock',
        '7,0': 'water', '8,0': 'water', '8,1': 'water', '6,3': 'water', '4,4': 'water'
      },
      bonuses: {
        '-1,2': 'card1', '2,2': 'coin5', '3,1': 'rep1', '3,3': 'xtoken',
        '5,1': 'coin5', '5,3': 'clever', '6,2': 'rep1', '7,2': 'xtoken', '9,2': 'card1'
      },
      lvl2: ['4,2', '5,1', '2,3', '6,3', '2,2', '6,2']
    })
  },

  // --- 魔法进阶 8 张（对应官方 Maps 1~8） ---
  {
    id: 'wiz_map_1',
    group: '魔法进阶（对应 Maps 1~8）',
    biomeId: 'wiz_map_a',
    shapeTag: '黑曜火山悬崖轮廓',
    name: '魔法 1 · 黑曜龙渊天文塔',
    subtitle: '对应官方 Map 1：纯黑火山玄武岩与炽热熔岩裂谷环抱！紧邻天文塔的标准生态箱入驻奇兽时额外 +2 奇观度！',
    passiveId: 'observation_tower',
    ...buildHexMap({
      omit: ['0,5', '1,4', '8,5'],
      extra: [[9, 0], [9, 1], [9, 2], [9, 3]],
      terrain: {
        '5,0': 'rock', '6,0': 'rock', '7,0': 'rock',
        '6,1': 'tower',
        '1,1': 'rock', '2,1': 'rock', '1,2': 'rock',
        '2,5': 'water', '3,4': 'water', '4,5': 'water',
        '7,4': 'rock', '8,4': 'water'
      },
      bonuses: {
        '0,2': 'card1', '2,0': 'xtoken', '3,2': 'coin5', '4,3': 'rep1',
        '6,2': 'clever', '7,1': 'coin5', '7,3': 'xtoken', '9,1': 'rep1', '9,3': 'card1'
      },
      lvl2: ['5,1', '6,2', '7,1', '7,2', '5,2', '6,3']
    })
  },
  {
    id: 'wiz_map_2',
    group: '魔法进阶（对应 Maps 1~8）',
    biomeId: 'wiz_map_b',
    shapeTag: '黑湖秘境半岛轮廓',
    name: '魔法 2 · 隐秘水泽栖息地',
    subtitle: '对应官方 Map 2：中央水泽秘境可令紧邻的所有标准生态箱逻辑容量 +2（1 格箱可安放 3 格奇兽）！',
    passiveId: 'outdoor_areas',
    ...buildHexMap({
      omit: ['0,0', '8,0', '4,5'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '3,2': 'water', '4,3': 'water', '5,2': 'water', '5,3': 'water',
        '4,2': 'outdoor',
        '0,1': 'rock', '1,0': 'rock', '1,1': 'rock',
        '7,1': 'rock', '8,1': 'rock', '8,2': 'rock'
      },
      bonuses: {
        '-1,2': 'card1', '2,1': 'xtoken', '2,3': 'coin5', '3,1': 'rep1',
        '5,1': 'clever', '6,2': 'coin5', '6,4': 'rep1', '7,3': 'xtoken', '9,2': 'card1'
      },
      lvl2: ['3,1', '4,1', '5,1', '6,2', '6,3', '3,3']
    })
  },
  {
    id: 'wiz_map_3',
    group: '魔法进阶（对应 Maps 1~8）',
    biomeId: 'wiz_map_b',
    shapeTag: '月牙黑湖港湾轮廓',
    name: '魔法 3 · 黑曜火山黑湖圣地',
    subtitle: '对应官方 Map 3：纯黑玄武岩孤岛怀抱发光黑湖！环湖 10 格月光岸格覆盖即返 +2 加隆，极速滚起经济！',
    passiveId: 'silver_lake',
    ...buildHexMap({
      omit: ['4,5', '0,0', '8,0'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '3,2': 'water', '4,2': 'water', '4,3': 'water', '5,2': 'water', '4,4': 'water',
        '0,1': 'rock', '1,0': 'rock', '0,2': 'rock',
        '7,0': 'rock', '8,1': 'rock', '7,4': 'rock'
      },
      bonuses: {
        '2,2': 'coin2', '3,1': 'coin2', '4,1': 'coin2', '5,1': 'coin2',
        '6,2': 'coin2', '6,3': 'coin2', '5,3': 'coin2', '3,3': 'coin2',
        '2,3': 'coin2', '3,4': 'coin2',
        '1,1': 'card1', '2,0': 'xtoken', '6,1': 'clever', '7,2': 'rep1', '8,3': 'coin5', '1,3': 'rep1'
      },
      lvl2: ['4,1', '5,1', '6,2', '5,3', '3,3', '2,2']
    })
  },
  {
    id: 'wiz_map_4',
    group: '魔法进阶（对应 Maps 1~8）',
    biomeId: 'wiz_map_b',
    shapeTag: '对角巷码港凹口轮廓',
    name: '魔法 4 · 对角巷商贸港',
    subtitle: '对应官方 Map 4：贴临西南对角巷商港节点后激活，行动时享受魔法集市贸易红利，变现手牌换取 +3 加隆！',
    passiveId: 'commercial_harbor',
    ...buildHexMap({
      omit: ['0,5', '1,4', '8,0'],
      extra: [[9, 1], [9, 2], [9, 3]],
      terrain: {
        '0,4': 'harbor',
        '0,3': 'water', '1,3': 'water', '2,4': 'water', '2,5': 'water',
        '6,0': 'water', '7,0': 'water',
        '2,0': 'rock', '3,0': 'rock', '7,3': 'rock', '8,4': 'rock', '8,5': 'rock'
      },
      bonuses: {
        '0,2': 'card1', '2,2': 'coin5', '3,1': 'rep1', '4,2': 'clever',
        '5,1': 'xtoken', '6,2': 'coin5', '6,4': 'rep1', '8,2': 'xtoken', '9,2': 'card1'
      },
      lvl2: ['3,2', '4,2', '5,2', '6,2', '6,3', '7,2']
    })
  },
  {
    id: 'wiz_map_5',
    group: '魔法进阶（对应 Maps 1~8）',
    biomeId: 'wiz_highland',
    shapeTag: '三把扫帚庭院轮廓',
    name: '魔法 5 · 三把扫帚酒馆广场',
    subtitle: '对应官方 Map 5：中央矗立三把扫帚酒馆地标，每次黄油啤酒休息周围每有 1 格被建筑覆盖即产 +1 加隆！',
    passiveId: 'park_restaurant',
    ...buildHexMap({
      omit: ['0,0', '0,5', '8,0', '8,5'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '4,2': 'restaurant',
        '1,0': 'water', '2,0': 'water', '1,1': 'water',
        '6,4': 'water', '7,4': 'water', '8,4': 'water',
        '0,4': 'rock', '1,4': 'rock', '7,0': 'rock', '8,1': 'rock'
      },
      bonuses: {
        '-1,2': 'card1', '2,2': 'coin5', '3,1': 'xtoken', '4,1': 'rep1',
        '5,2': 'clever', '6,1': 'coin5', '4,4': 'rep1', '7,2': 'xtoken', '9,2': 'card1'
      },
      lvl2: ['3,2', '4,1', '5,1', '5,2', '4,3', '3,3']
    })
  },
  {
    id: 'wiz_map_6',
    group: '魔法进阶（对应 Maps 1~8）',
    biomeId: 'wiz_map_a',
    shapeTag: '火山秘殿阶梯轮廓',
    name: '魔法 6 · 神秘事务司研究所',
    subtitle: '对应官方 Map 6：任意建筑紧邻左下神秘事务司后激活，召唤奇兽时自动无视 1 项前置条件（标识/学院/奇兽II）！',
    passiveId: 'research_institute',
    ...buildHexMap({
      omit: ['0,0', '1,0', '8,5'],
      extra: [[9, 0], [9, 1], [9, 2]],
      terrain: {
        '0,4': 'institute',
        '0,1': 'rock', '0,2': 'rock', '1,1': 'rock',
        '4,0': 'water', '5,0': 'water', '5,1': 'water',
        '3,4': 'water', '4,5': 'water',
        '7,3': 'rock', '8,3': 'rock', '8,4': 'rock'
      },
      bonuses: {
        '2,1': 'card1', '2,3': 'xtoken', '3,2': 'coin5', '4,2': 'rep1',
        '5,2': 'clever', '6,1': 'coin5', '6,4': 'rep1', '8,1': 'xtoken', '9,1': 'card1'
      },
      lvl2: ['2,2', '2,3', '4,2', '5,2', '6,1', '6,2']
    })
  },
  {
    id: 'wiz_map_7',
    group: '魔法进阶（对应 Maps 1~8）',
    biomeId: 'wiz_highland',
    shapeTag: '蜂蜜公爵三瓣广场轮廓',
    name: '魔法 7 · 蜂蜜公爵糖果摊群',
    subtitle: '对应官方 Map 7：分布 3 处蜂蜜公爵糖果摊，每覆盖 1 处 +2 加隆；全清后每次休息每座霍格莫德小摊额外 +1 加隆！',
    passiveId: 'ice_cream_parlors',
    ...buildHexMap({
      omit: ['4,0', '0,5', '8,5'],
      extra: [[-1, 2], [9, 2], [4, 6]],
      terrain: {
        '0,0': 'rock', '1,0': 'rock',
        '7,0': 'water', '8,0': 'water', '8,1': 'water',
        '2,4': 'water', '3,4': 'water',
        '6,3': 'rock', '7,4': 'rock', '8,4': 'rock'
      },
      bonuses: {
        '1,2': 'icecream', '6,1': 'icecream', '4,4': 'icecream',
        '-1,2': 'card1', '2,1': 'xtoken', '3,2': 'coin5', '5,2': 'clever',
        '7,2': 'rep1', '5,4': 'coin5', '9,2': 'card1', '2,3': 'rep1'
      },
      lvl2: ['3,2', '4,2', '5,2', '6,1', '4,4', '5,3']
    })
  },
  {
    id: 'wiz_map_8',
    group: '魔法进阶（对应 Maps 1~8）',
    biomeId: 'wiz_map_a',
    shapeTag: '熔岩火山高脊轮廓',
    name: '魔法 8 · 魔法部荣誉高地',
    subtitle: '对应官方 Map 8：黑曜山脊分布 3 处魔法部勋章格，覆盖即检索支援机构入库；全清后支援机构等级需求永久 -1！',
    passiveId: 'hollywood_hills',
    ...buildHexMap({
      omit: ['0,5', '8,0', '8,1'],
      extra: [[-1, 1], [-1, 2], [9, 3], [9, 4]],
      terrain: {
        '0,0': 'rock', '1,0': 'rock', '2,0': 'rock',
        '4,1': 'rock', '5,1': 'rock',
        '0,4': 'water', '1,4': 'water', '2,5': 'water',
        '6,4': 'water', '7,4': 'water', '8,5': 'rock'
      },
      bonuses: {
        '2,2': 'hollywood', '5,2': 'hollywood', '7,2': 'hollywood',
        '-1,1': 'card1', '3,1': 'xtoken', '3,3': 'coin5', '4,4': 'rep1',
        '6,1': 'coin5', '6,3': 'clever', '8,3': 'rep1', '9,3': 'xtoken'
      },
      lvl2: ['4,2', '5,2', '6,2', '7,2', '5,3', '6,3']
    })
  },

  // --- 魔法扩展包 1（对应 Maps 9~10） ---
  {
    id: 'wiz_map_9',
    group: '魔法地图包 1（对应 Maps 9~10）',
    biomeId: 'wiz_highland',
    shapeTag: '五大学院拼图轮廓',
    name: '魔法 9 · 五大魔法学院分区',
    subtitle: '对应官方 Map 9：版图划为五大魔法学院色块区，奇兽入驻对应学院区即领奖励（+3加隆 & +1部望），集齐 5 院 +1 保育！',
    passiveId: 'geographical_zoo',
    ...buildHexMap({
      omit: ['0,0', '0,5', '8,0', '8,5'],
      extra: [[4, 6], [8, 1], [8, 2], [8, 4]],
      terrain: {
        '3,0': 'rock', '4,0': 'rock',
        '2,2': 'water', '3,3': 'water',
        '6,4': 'water', '7,4': 'water',
        '8,1': 'rock', '8,2': 'rock'
      },
      bonuses: {
        '1,0': 'card1', '1,3': 'xtoken', '4,2': 'clever', '6,1': 'coin5',
        '7,2': 'rep1', '2,4': 'coin5', '5,3': 'rep1', '3,4': 'xtoken', '5,0': 'card1'
      },
      lvl2: ['3,2', '4,2', '5,2', '4,3', '6,2', '5,1'],
      zones: WIZ_MAP_9_ZONES
    })
  },
  {
    id: 'wiz_map_10',
    group: '魔法地图包 1（对应 Maps 9~10）',
    biomeId: 'wiz_map_0',
    shapeTag: '秘境寻踪营地轮廓',
    name: '魔法 10 · 神奇动物救助站',
    subtitle: '对应官方 Map 10：散布 5 处「寻踪」营地格，覆盖即翻牌库顶收容奇兽至名录档案，永久保留其全部标识！',
    passiveId: 'rescue_station',
    ...buildHexMap({
      omit: ['0,5', '4,0', '8,5'],
      extra: [[-1, 2], [9, 2], [4, 6]],
      terrain: {
        '0,0': 'rock', '0,1': 'rock', '1,0': 'rock',
        '7,0': 'rock', '8,0': 'rock', '8,1': 'rock',
        '3,2': 'water', '4,3': 'water', '5,2': 'water',
        '1,4': 'water', '2,5': 'water'
      },
      bonuses: {
        '1,2': 'dig', '3,1': 'dig', '5,1': 'dig', '6,3': 'dig', '4,5': 'dig',
        '-1,2': 'card1', '2,3': 'coin5', '6,2': 'clever', '7,2': 'rep1', '8,3': 'coin5', '9,2': 'xtoken'
      },
      lvl2: ['4,2', '5,1', '6,2', '6,3', '5,3', '3,3']
    })
  },

  // --- 魔法扩展包 2（对应 Maps 11~14） ---
  {
    id: 'wiz_map_11',
    group: '魔法地图包 2（对应 Maps 11~14）',
    biomeId: 'wiz_map_a',
    shapeTag: '古灵阁火山溶洞轮廓',
    name: '魔法 11 · 古灵阁黑曜溶洞',
    subtitle: '对应官方 Map 11：火山岩崖散布 4 处藏宝窟，每覆盖 1 处永久手牌上限 +1 并立即获得 +2 加隆！',
    passiveId: 'caves',
    ...buildHexMap({
      omit: ['0,0', '8,0', '4,5'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '1,0': 'rock', '2,0': 'rock', '1,1': 'rock',
        '6,0': 'rock', '7,0': 'rock', '7,1': 'rock',
        '0,5': 'rock', '1,4': 'rock',
        '3,3': 'water', '4,3': 'water', '5,3': 'water'
      },
      bonuses: {
        '2,1': 'cave', '6,1': 'cave', '1,3': 'cave', '7,2': 'cave',
        '-1,2': 'card1', '3,2': 'coin5', '5,2': 'clever', '6,3': 'rep1', '8,3': 'coin5', '4,1': 'xtoken', '9,2': 'rep1'
      },
      lvl2: ['5,2', '6,1', '3,1', '7,2', '2,2', '2,3']
    })
  },
  {
    id: 'wiz_map_12',
    group: '魔法地图包 2（对应 Maps 11~14）',
    biomeId: 'wiz_map_a',
    shapeTag: '预言厅六角魔阵轮廓',
    name: '魔法 12 · 预言厅魔导阵列',
    subtitle: '对应官方 Map 12：黑曜大阵嵌入 4 处「魔导核」，每覆盖 1 处即刻获得 +1 时间沙粒与 +2 奇观度！',
    passiveId: 'artificial_intelligence',
    ...buildHexMap({
      omit: ['0,0', '0,5', '8,0', '8,5'],
      extra: [[-1, 2], [-1, 3], [9, 2], [9, 3]],
      terrain: {
        '1,0': 'water', '2,0': 'water', '7,0': 'rock', '8,1': 'rock',
        '1,4': 'rock', '2,5': 'rock', '6,4': 'water', '7,4': 'water',
        '4,0': 'rock', '4,5': 'water'
      },
      bonuses: {
        '2,2': 'ai_core', '4,2': 'ai_core', '6,2': 'ai_core', '4,4': 'ai_core',
        '-1,2': 'card1', '3,1': 'coin5', '5,1': 'rep1', '3,3': 'clever', '5,3': 'coin5', '9,2': 'card1'
      },
      lvl2: ['3,2', '4,2', '5,2', '4,3', '5,3', '3,3']
    })
  },
  {
    id: 'wiz_map_13',
    group: '魔法地图包 2（对应 Maps 11~14）',
    biomeId: 'wiz_highland',
    shapeTag: '活点地图三舱轮廓',
    name: '魔法 13 · 活点地图规划区',
    subtitle: '对应官方 Map 13：版图分为 3 大活点地图区块，每完整填满 1 区块立即获赠 +1 保育评级与 +4 加隆！',
    passiveId: 'drawing_board',
    ...buildHexMap({
      omit: ['0,0', '0,5', '8,0', '8,5'],
      extra: [[4, 6]],
      terrain: {
        '2,0': 'rock', '3,0': 'rock', '2,4': 'water', '2,5': 'water',
        '5,0': 'water', '6,0': 'water', '5,4': 'rock', '6,4': 'rock',
        '0,4': 'water', '8,4': 'rock'
      },
      bonuses: {
        '1,1': 'coin5', '1,3': 'xtoken', '4,1': 'card1', '4,3': 'clever',
        '7,1': 'coin5', '7,3': 'rep1', '3,2': 'rep1', '6,2': 'xtoken', '4,5': 'card1'
      },
      lvl2: ['3,2', '4,2', '5,2', '4,3', '6,2', '2,2'],
      zones: MAP_13_ZONES
    })
  },
  {
    id: 'wiz_map_14',
    group: '魔法地图包 2（对应 Maps 11~14）',
    biomeId: 'wiz_map_b',
    shapeTag: '双湾黑湖泻湖轮廓',
    name: '魔法 14 · 迷雾双湾黑湖泻湖',
    subtitle: '对应官方 Map 14：南北双湾发光黑湖切入中腹，每次紧邻黑湖入驻奇兽立即额外获得 +2 加隆！',
    passiveId: 'lagoon',
    ...buildHexMap({
      omit: ['4,0', '4,5', '0,0', '8,5'],
      extra: [[-1, 2], [-1, 3], [9, 1], [9, 2]],
      terrain: {
        '3,1': 'water', '4,1': 'water', '5,1': 'water',
        '3,4': 'water', '4,4': 'water', '5,4': 'water',
        '0,1': 'rock', '1,0': 'rock', '7,3': 'rock', '8,3': 'rock', '8,4': 'rock'
      },
      bonuses: {
        '-1,2': 'card1', '2,1': 'coin5', '2,3': 'rep1', '4,2': 'clever',
        '4,3': 'coin5', '6,2': 'xtoken', '7,1': 'rep1', '6,3': 'xtoken', '9,2': 'card1'
      },
      lvl2: ['2,2', '2,3', '3,2', '6,1', '7,2', '5,3']
    })
  }
];

// 兼容旧版 mapId 别名映射（避免旧本地配置或默认座位失效）
export const MAP_ID_ALIASES = {
  map_b: 'map_3',
  wiz_map_b: 'wiz_map_3'
};
