// ============================================================================
// 《方舟动物园》Ark Nova — 核心规则与状态引擎
// ============================================================================

import {
  CARDS_TABLE_L1,
  CARDS_TABLE_L2,
  CONSERVATION_UNLOCK_BONUSES,
  CONSERVATION_BONUS_TILES,
  DONATION_COSTS,
  DONATION_OVERFLOW_COST,
  getCrossoverAppeal,
  getAppealIncome,
  getReputationReach
} from './data.js?v=3.4.7-8';
import { buildActivePack, MAP_ID_ALIASES } from './packs.js?v=3.4.7-8';

const ACTION_IDS = ['cards', 'build', 'animals', 'association', 'sponsors'];

export const AUTOSAVE_KEY = 'ark_nova_autosave_v1';

// 历史旧存档保护奖励 ID 平滑迁移映射
const LEGACY_UNLOCK_BONUS_ALIASES = {
  coins_5: 'rec_coins_5',
  snap_card: 'rec_snap',
  free_enc2: 'rec_enc_2',
  x2_coins3: 'x_tokens_3'
};

const DEFAULT_AVATARS = [
  './assets/avatars/darwin.jpg',
  './assets/avatars/goodall.jpg',
  './assets/avatars/linnaeus.jpg',
  './assets/avatars/attenborough.jpg'
];

const BUILDING_ISO_IMAGE = {
  enc_1: './assets/iso/hab_empty.png',
  enc_2: './assets/iso/hab_empty.png',
  enc_3: './assets/iso/hab_empty.png',
  enc_4: './assets/iso/hab_empty.png',
  enc_5: './assets/iso/hab_empty.png',
  petting_zoo: './assets/iso/petting_zoo.png',
  kiosk: './assets/iso/kiosk.png',
  pavilion: './assets/iso/pavilion.png',
  aviary: './assets/iso/aviary.png',
  reptile_house: './assets/iso/reptile_house.png',
  aquarium_small: './assets/iso/aquarium_small.png',
  aquarium_dome: './assets/iso/aquarium_dome.png'
};

const AXIAL_DIRS = [
  [1, 0], [1, -1], [0, -1],
  [-1, 0], [-1, 1], [0, 1]
];

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function rotateAxial([dq, dr], steps = 0) {
  let q = dq;
  let r = dr;
  const s = ((steps % 6) + 6) % 6;
  for (let i = 0; i < s; i++) {
    const nq = -r;
    const nr = q + r;
    q = nq;
    r = nr;
  }
  return [q, r];
}

export function axialDistance(a, b) {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}

export class ArkNovaEngine {
  constructor(onUpdate = () => {}, onSound = () => {}) {
    this.onUpdate = onUpdate;
    this.onSound = onSound;
    this.state = null;
    this.pack = buildActivePack({ themeId: 'real_world', marineExpansion: false });
    this._summarySeq = 0;
    this._decisionSeq = 0;
  }

  _nextDecisionId(prefix = 'dec') {
    this._decisionSeq = (this._decisionSeq || 0) + 1;
    return `${prefix}_${Date.now()}_${this._decisionSeq}`;
  }

  _scoreCardForAI(card) {
    if (!card) return 0;
    let s = (card.appeal || 0) + (card.conservation || 0) * 3.5 + (card.rep || 0) * 1.5;
    if (card.type === 'sponsor') s += (card.incomeCoins || 0) * 2 + (card.immediateCoins || 0) * 0.5 + 3;
    if (card.type === 'project') s += 4;
    return s;
  }

  getPack() {
    if (!this.pack) {
      this.pack = buildActivePack({
        themeId: (this.state && this.state.themeId) || 'real_world',
        marineExpansion: Boolean(this.state && this.state.marineExpansion),
        playerCount: (this.state && Array.isArray(this.state.players) && this.state.players.length) || 2
      });
    }
    return this.pack;
  }

  _getBuildingVisualUrl(buildingType) {
    const pack = this.getPack();
    const override = pack.preset && pack.preset.buildingSpriteOverrides && pack.preset.buildingSpriteOverrides[buildingType];
    if (override) return `./assets/iso/${override}.png`;
    return BUILDING_ISO_IMAGE[buildingType] || './assets/iso/hab_empty.png';
  }

  getMaxPublicProjects(playerCount = null) {
    const n = playerCount || (this.state && Array.isArray(this.state.players) ? this.state.players.length : 2);
    return n === 4 ? 4 : 3;
  }

  // --------------------------------------------------------------------------
  // 初始化对局
  // --------------------------------------------------------------------------
  startNewGame(config) {
    // config: { themeId, marineExpansion, seats: [{ name, type: 'human'|'ai', aiLevel, color, mapId, avatar }] }
    const themeId = config.themeId || 'real_world';
    const marineExpansion = themeId === 'real_world' ? Boolean(config.marineExpansion) : false;
    const activeSeats = config.seats.filter(s => s.type !== 'off');
    const playerCount = activeSeats.length;
    this.pack = buildActivePack({ themeId, marineExpansion, playerCount });
    const pack = this.pack;
    const terms = pack.preset.terms;
    const breakMax = playerCount === 1 ? 9 : playerCount === 2 ? 9 : playerCount === 3 ? 12 : 15;

    // 组建主牌库 (动物/奇兽 + 赞助商/支援机构 + 保护项目；硬性隔离基础公共项目，绝不混入主抽牌堆)
    const baseProjectIds = new Set((pack.baseProjects || []).map(p => p.id));
    const baseProjectNames = new Set((pack.baseProjects || []).map(p => p.name));
    const cleanDeckProjects = (pack.deckProjects || []).filter(
      c => !c.isBase && !baseProjectIds.has(c.id) && !baseProjectNames.has(c.name)
    );
    const rawDeck = shuffle([
      ...pack.animals.map(c => ({ ...c })),
      ...pack.sponsors.map(c => ({ ...c })),
      ...cleanDeckProjects.map(c => ({ ...c }))
    ]);
    const initialMainDeckTotal = rawDeck.length;

    const finalCardsDeck = shuffle(pack.finalCards.map(c => ({ ...c })));
    const maxPublic = this.getMaxPublicProjects(playerCount);
    const shuffledBase = shuffle([...pack.baseProjects]);
    const baseProjects = shuffledBase.slice(0, maxPublic).map(p => ({
      ...p,
      tierClaims: { t3: [], t2: [], t1: [] } // playerIds / '__neutral__'
    }));
    // 原版 2 人局规则：开局在 3 张基础保护项目上中立封锁左卡最高档、中卡中档、右卡最低档（1 人单人局与 3~4 人局不封锁）
    if (playerCount === 2 && baseProjects.length >= 3) {
      baseProjects[0].tierClaims.t3 = ['__neutral__'];
      baseProjects[1].tierClaims.t2 = ['__neutral__'];
      baseProjects[2].tierClaims.t1 = ['__neutral__'];
    }
    const unselectedBaseProjects = shuffledBase.slice(maxPublic).map(p => ({
      ...p,
      tierClaims: { t3: [], t2: [], t1: [] }
    }));

    // 保护轨 5 / 8 点公共抢占奖励板块（每局从 8 枚中洗牌抽取 4 枚，5 点与 8 点各摆 2 枚）
    const drawnBonusTiles = shuffle(CONSERVATION_BONUS_TILES.map(t => ({ ...t, claimedBy: null }))).slice(0, 4);
    const conservationBonusTiles = {
      c5: drawnBonusTiles.slice(0, 2),
      c8: drawnBonusTiles.slice(2, 4)
    };
    // 协会版图捐赠区 5 个单占方块槽位（2 / 5 / 7 / 10 / 12）
    const donationSlots = DONATION_COSTS.map((cost, idx) => ({ idx, cost, claimedBy: null }));

    // 中央6张展示区
    const display = [];
    for (let i = 0; i < 6; i++) {
      if (rawDeck.length) display.push(rawDeck.pop());
    }

    // 协会/魔法部版图公共供应区（原版规则：无论 1~4 人局，每项大洲与每所大学在协会版图上同时仅摆放 1 枚，盒内总库存各 4 枚；本轮被抢签后即空缺，直至下次咖啡休息从备用库补回 1 枚，全员均已拥有时不再补回）
    const partnerPool = {};
    Object.keys(pack.continents).forEach(cid => {
      partnerPool[cid] = 1;
    });
    const uniPool = {};
    pack.universities.forEach(u => {
      uniPool[u.id] = 1;
    });
    const partnerTakenThisBreak = {};
    const uniTakenThisBreak = {};

    const defaultSeats = pack.preset.defaultSeats || [];
    const players = activeSeats.map((seat, idx) => {
      const resolvedMapId = MAP_ID_ALIASES[seat.mapId] || seat.mapId;
      const mapDef = pack.maps.find(m => m.id === resolvedMapId) || pack.maps[0];
      const dealt = [];
      for (let k = 0; k < 6; k++) {
        if (rawDeck.length) dealt.push(rawDeck.pop());
      }

      // 起始行动卡顺序：Animals 在 1 号位，其余 4 张随机排列在 2~5 号位（遵循原版规则）
      const otherActions = shuffle(['cards', 'build', 'association', 'sponsors']);
      const actionOrder = ['animals', ...otherActions];
      const actionUpgrades = {
        cards: false,
        build: false,
        animals: false,
        association: false,
        sponsors: false
      };

      const dealtFinalCards = [finalCardsDeck.pop(), finalCardsDeck.pop()].filter(Boolean);
      const startBonusCoins = (mapDef.startingCoins || 0) || (mapDef.passiveId === 'park_resort' ? 3 : 0);
      const fallbackAvatar = (defaultSeats[idx % defaultSeats.length] && defaultSeats[idx % defaultSeats.length].avatar)
        || DEFAULT_AVATARS[idx % DEFAULT_AVATARS.length];

      const playerObj = {
        id: `p${idx}`,
        index: idx,
        name: seat.name,
        avatar: seat.avatar || fallbackAvatar,
        isAI: seat.type === 'ai',
        aiLevel: seat.aiLevel || 'standard',
        color: seat.color,
        mapId: mapDef.id,
        coins: 25 + startBonusCoins,
        appeal: idx, // 原版顺位补偿：0, 1, 2, 3 起始魅力
        conservation: 0,
        reputation: 1,
        xTokens: idx >= 2 ? 1 : 0,
        totalWorkers: 1,
        availableWorkers: 1,
        handLimit: 3,
        actionOrder, // index 0 -> Slot 1, index 4 -> Slot 5
        actionUpgrades,
        actionTokens: this._createDefaultActionTokens(),
        _clearedVenomThisTurn: false,
        _pendingBonusChains: [],
        upgradeCount: 0,
        hand: seat.type === 'ai' ? this._aiPickStartingHand(dealt) : dealt,
        needsInitialMulligan: seat.type !== 'ai',
        finalCards: dealtFinalCards,
        finalCard: dealtFinalCards[0] || null,
        finalCardId: dealtFinalCards[0] ? dealtFinalCards[0].id : null,
        partners: [],     // ['africa', ...]
        universities: [], // ['uni_rep2', ...]
        buildings: [],    // [{ id, type, size, cells:[key], occupants:[card], waterAdj, rockAdj }]
        occupiedHexKeys: new Set(),
        zooAnimals: [],
        sponsors: [],
        rescuedCards: [],
        mapZonesClaimed: [],
        hollywoodCount: 0,
        iceCreamCount: 0,
        harborActivated: false,
        instituteActivated: false,
        fullMapAwarded: false,
        pouchedCards: 0,
        supportedProjectsCount: 0,
        unlockedBonuses: [], // ids from CONSERVATION_UNLOCK_BONUSES
        milestonesClaimed: {
          cons2: false, cons5: false, cons8: false,
          rep3: false, rep5: false, rep8: false, rep10: false, rep12: false, rep13: false, rep15: false
        },
        assocTasksUsedThisBreak: [] // 记录本轮协会已占用槽位
      };

      // Map A / 魔法 A 等带预设起手建筑的地图：自动落位免费预建建筑
      if (mapDef.startingBuildings && mapDef.startingBuildings.length > 0) {
        mapDef.startingBuildings.forEach((sb, sbIdx) => {
          const cat = pack.buildingCatalog.find(b => b.type === sb.type);
          if (!cat) return;
          const cellObjs = sb.cells.map(k => mapDef.cells.find(c => c.key === k)).filter(Boolean);
          if (cellObjs.length !== sb.cells.length) return;
          const adjWaterSet = new Set();
          const adjRockSet = new Set();
          for (const c of cellObjs) {
            playerObj.occupiedHexKeys.add(c.key);
            for (const [dq, dr] of AXIAL_DIRS) {
              const nb = mapDef.cells.find(x => x.q === c.q + dq && x.r === c.r + dr);
              if (nb && nb.terrain === 'water') adjWaterSet.add(nb.key);
              if (nb && nb.terrain === 'rock') adjRockSet.add(nb.key);
            }
          }
          playerObj.buildings.push({
            id: `bld_start_${idx}_${sbIdx}`,
            type: sb.type,
            name: cat.name,
            size: cat.size,
            capacity: cat.capacity,
            usedSlots: 0,
            cells: sb.cells.slice(),
            occupants: [],
            waterAdj: adjWaterSet.size,
            rockAdj: adjRockSet.size,
            touchesTower: false,
            touchesOutdoor: false
          });
        });
      }

      return playerObj;
    });

    const discardPile = [];

    this.state = {
      round: 1,
      turnCount: 1,
      activePlayerIndex: 0,
      themeId,
      marineExpansion,
      playerCount,
      deckProfile: pack.deckProfile ? { ...pack.deckProfile } : null,
      players,
      deck: rawDeck,
      discardPile,
      display, // length 6 (Slot 1 .. Slot 6)
      baseProjects,
      activeProjects: [...baseProjects],
      unselectedBaseProjects,
      removedProjects: [],
      finalCardsDeck,
      markedDisplayCards: {},
      partnerPool,
      uniPool,
      partnerTakenThisBreak,
      uniTakenThisBreak,
      conservationBonusTiles,
      donationSlots,
      donationIndex: 0,
      breakMax,
      breakCounter: breakMax,
      breaksCount: 0,
      pendingQueue: [], // [{ playerId, type, title, ... }]
      finalCardDiscardTriggered: false,
      awaitingFinalDiscardBeforeGameOver: false,
      multiplierChain: null, // null 或 { playerId, actionId, lockedStrength }
      bonusActionChain: null, // null 或 { kind: 'hypnosis'|'extra_action', playerId, targetOpponentId, allowedActions, actionId, lockedStrength }
      finalRoundTriggered: false,
      triggeringPlayerIndex: null,
      finalTurnsRemaining: 0,
      gameOver: false,
      standings: null,
      lastTurnSummary: null,
      logs: []
    };

    const modeDesc = themeId === 'wizarding'
      ? '霍格沃茨魔法世界全转换'
      : (marineExpansion ? '现代自然方舟 + 海洋世界扩展' : '现代自然方舟基础版');
    this.log(
      `🌿 《${terms.gameTitle}》新对局开启！【${modeDesc}】共 ${playerCount} 位守护者竞逐桂冠（动态主牌库 ${initialMainDeckTotal} 张 · 原版标准规则 · 5选4升级）。`,
      'system'
    );
    if (playerCount === 2 && baseProjects.length >= 3) {
      this.log(
        `🔒 2 人局原版封锁规则生效：基础保护项目已中立封锁【${baseProjects[0].name}】最高档、【${baseProjects[1].name}】中档与【${baseProjects[2].name}】最低档！`,
        'system'
      );
    }

    // 为人类玩家加入起手 6 选 4 提示
    players.forEach(p => {
      if (p.needsInitialMulligan) {
        this.state.pendingQueue.push({
          id: `init_${p.id}`,
          playerId: p.id,
          type: 'initial_draft',
          keepCount: 4,
          title: `${p.name}：起手规划（请从 6 张起手牌中勾选保留 4 张）`
        });
      }
    });

    this.emitUpdate();
  }

  _aiPickStartingHand(cards) {
    const scored = cards.map(c => {
      let score = 0;
      if (c.type === 'animal') {
        score += 12 - Math.max(0, c.cost - 14) * 0.5;
        if (!c.reqPartner && !c.reqAnimLvl2 && (!c.prereqTags || c.prereqTags.length === 0)) score += 6;
      } else if (c.type === 'sponsor') {
        score += 10 + (c.incomeCoins || 0) * 1.5;
      } else {
        score += 5;
      }
      return { c, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 4).map(x => x.c);
  }

  // --------------------------------------------------------------------------
  // 基础查询辅助方法
  // --------------------------------------------------------------------------
  getActivePlayer() {
    return this.state.players[this.state.activePlayerIndex];
  }

  getPlayer(playerId) {
    return this.state.players.find(p => p.id === playerId);
  }

  getMap(player) {
    const pack = this.getPack();
    const resolvedId = MAP_ID_ALIASES[player.mapId] || player.mapId;
    return pack.maps.find(m => m.id === resolvedId) || pack.maps[0];
  }

  getMapCell(map, key) {
    return map.cells.find(c => c.key === key) || null;
  }

  getMapCellByAxial(map, q, r) {
    return map.cells.find(c => c.q === q && c.r === r) || null;
  }

  getNeighbors(map, cell) {
    const out = [];
    for (const [dq, dr] of AXIAL_DIRS) {
      const nb = this.getMapCellByAxial(map, cell.q + dq, cell.r + dr);
      if (nb) out.push(nb);
    }
    return out;
  }

  isBorderCell(map, cell) {
    // 严格官方拓扑边界法则：任意不规则轮廓下，地图邻格少于 6 格即为真实外缘边界格
    return this.getNeighbors(map, cell).length < 6;
  }

  _createDefaultActionTokens() {
    return {
      cards: { multiplier: false, constriction: false, venom: false },
      build: { multiplier: false, constriction: false, venom: false },
      animals: { multiplier: false, constriction: false, venom: false },
      association: { multiplier: false, constriction: false, venom: false },
      sponsors: { multiplier: false, constriction: false, venom: false }
    };
  }

  _normalizeActionTokens(rawTokens) {
    const out = this._createDefaultActionTokens();
    if (!rawTokens || typeof rawTokens !== 'object') return out;
    for (const aid of ACTION_IDS) {
      const src = rawTokens[aid];
      if (src && typeof src === 'object') {
        out[aid] = {
          multiplier: Boolean(src.multiplier),
          constriction: Boolean(src.constriction),
          venom: Boolean(src.venom)
        };
      }
    }
    return out;
  }

  ensureActionTokens(player) {
    if (!player) return this._createDefaultActionTokens();
    if (!player.actionTokens || typeof player.actionTokens !== 'object') {
      player.actionTokens = this._createDefaultActionTokens();
    } else {
      for (const aid of ACTION_IDS) {
        const src = player.actionTokens[aid];
        if (!src || typeof src !== 'object') {
          player.actionTokens[aid] = { multiplier: false, constriction: false, venom: false };
        } else {
          src.multiplier = Boolean(src.multiplier);
          src.constriction = Boolean(src.constriction);
          src.venom = Boolean(src.venom);
        }
      }
    }
    return player.actionTokens;
  }

  _syncPlayerFinalCard(player) {
    if (!player) return;
    if (!Array.isArray(player.finalCards)) {
      player.finalCards = player.finalCard ? [player.finalCard] : [];
    }
    player.finalCard = player.finalCards[0] || null;
    player.finalCardId = player.finalCard ? player.finalCard.id : null;
  }

  _evalFinalCard(player, fc) {
    if (!fc || typeof fc.evaluate !== 'function') {
      return { conservation: 0, detail: '未达标 (+0🛡️)' };
    }
    return fc.evaluate(player, {
      countTag: (a, b) => (typeof a === 'string' ? this.countTag(player, a) : this.countTag(a || player, b)),
      engine: this,
      pack: this.getPack()
    });
  }

  getActionStrength(player, actionId, xBoost = 0) {
    const bChain = this.state && this.state.bonusActionChain;
    if (bChain && bChain.playerId === player.id && bChain.kind === 'hypnosis' && bChain.actionId === actionId) {
      const opp = this.getPlayer(bChain.targetOpponentId);
      const oppTok = opp ? this.ensureActionTokens(opp)[actionId] : null;
      const penalty = oppTok && oppTok.constriction ? 2 : 0;
      return bChain.lockedStrength - penalty + xBoost;
    }
    const chain = this.state && this.state.multiplierChain;
    if (chain && chain.playerId === player.id && chain.actionId === actionId) {
      return chain.lockedStrength + xBoost;
    }
    const idx = player.actionOrder.indexOf(actionId);
    const tok = this.ensureActionTokens(player)[actionId];
    const penalty = tok && tok.constriction ? 2 : 0;
    return (idx + 1) - penalty + xBoost;
  }

  canUseActionCardNow(player, actionId) {
    if (!player || !actionId) return { ok: false, reason: '无效的玩家或行动卡' };
    const chain = this.state && this.state.multiplierChain;
    if (chain && chain.playerId === player.id && chain.actionId !== actionId) {
      return { ok: false, reason: '正在执行【双重行动 (×2)】第 2 次行动，请先完成或跳过当前双重行动' };
    }
    const bChain = this.state && this.state.bonusActionChain;
    if (bChain && bChain.playerId === player.id) {
      if (bChain.kind === 'hypnosis' && bChain.actionId !== actionId) {
        return { ok: false, reason: '正在执行【催眠】借用行动，请先完成或跳过催眠行动' };
      }
      if (bChain.kind === 'extra_action' && Array.isArray(bChain.allowedActions) && !bChain.allowedActions.includes(actionId)) {
        return { ok: false, reason: '当前【果敢额外行动】不允许选择该行动卡' };
      }
    }
    return { ok: true };
  }

  getMinXBoostForStrength(player, actionId, minStrength = 1) {
    return Math.max(0, minStrength - this.getActionStrength(player, actionId, 0));
  }

  isActionUpgraded(player, actionId) {
    return Boolean(player.actionUpgrades[actionId]);
  }

  getMaxUpgrades() {
    return 4;
  }

  canUpgradeMore(player) {
    if (!player) return false;
    const upgradedCount = Object.values(player.actionUpgrades).filter(Boolean).length;
    return upgradedCount < this.getMaxUpgrades() && upgradedCount < 5;
  }

  getConservationUnlockPool() {
    return [...CONSERVATION_UNLOCK_BONUSES];
  }

  hasSponsorPassive(player, passiveId) {
    return player.sponsors.some(s => s.passive === passiveId);
  }

  // 统计玩家拥有的某类标识总数 (动物 + 赞助商 + 合作动物园 + 合作大学)
  countTag(player, tag) {
    const pack = this.getPack();
    let count = 0;
    for (const p of player.partners) {
      if (p === tag) count++;
    }
    for (const uid of player.universities) {
      const u = pack.universities.find(x => x.id === uid);
      if (u && u.tags) {
        count += u.tags.filter(t => t === tag).length;
      }
    }
    for (const ani of player.zooAnimals) {
      if (ani.continent === tag) count++;
      if (ani.category === tag) count++;
      if (ani.extraTags) {
        count += ani.extraTags.filter(t => t === tag).length;
      }
      if (tag === 'rock' && (ani.rock || 0) > 0 && !(ani.extraTags && ani.extraTags.includes('rock'))) count++;
      if (tag === 'water' && (ani.water || 0) > 0 && !(ani.extraTags && ani.extraTags.includes('water'))) count++;
    }
    for (const sp of player.sponsors) {
      if (sp.tags) {
        count += sp.tags.filter(t => t === tag).length;
      }
    }
    for (const rc of (player.rescuedCards || [])) {
      if (rc.continent === tag) count++;
      if (rc.category === tag) count++;
      if (rc.extraTags) {
        count += rc.extraTags.filter(t => t === tag).length;
      }
      if (tag === 'rock' && (rc.rock || 0) > 0 && !(rc.extraTags && rc.extraTags.includes('rock'))) count++;
      if (tag === 'water' && (rc.water || 0) > 0 && !(rc.extraTags && rc.extraTags.includes('water'))) count++;
    }
    return count;
  }

  getAllTagCounts(player) {
    const pack = this.getPack();
    const keys = [...Object.keys(pack.continents), ...Object.keys(pack.categories)];
    const res = {};
    keys.forEach(k => {
      res[k] = this.countTag(player, k);
    });
    return res;
  }

  _onDisplayCardFlushed(card, reason = '淘汰') {
    if (!card || !this.state) return false;
    const marks = this.state.markedDisplayCards || {};
    const ownerId = marks[card.id];
    if (ownerId) {
      delete marks[card.id];
      const owner = this.getPlayer(ownerId);
      if (owner) {
        owner.hand.push(card);
        this.log(`🎯 洄游信标触发！被${reason}的【${card.name}】直接飞入 ${owner.name} 手牌！`, 'highlight');
        return true;
      }
    }
    this.state.discardPile.push(card);
    return false;
  }

  _onDisplayCardTaken(card, takerPlayer = null) {
    if (!card || !this.state) return;
    const marks = this.state.markedDisplayCards || {};
    const ownerId = marks[card.id];
    if (ownerId) {
      delete marks[card.id];
      const owner = this.getPlayer(ownerId);
      if (owner) {
        owner.coins += 2;
        const coinUnit = this.getPack().preset.terms.coin;
        this.log(`🎯 洄游信标触发！【${card.name}】被 ${takerPlayer ? takerPlayer.name : '园长'} 拿走/打出，${owner.name} 立即获得 +2 ${coinUnit}！`, 'highlight');
      }
    }
  }

  _pushToDisplay(card, allowWave = true) {
    if (!card || !this.state) return;
    this.state.display.push(card);
    // 海洋世界扩展机制：海浪 (Wave) —— 当带海浪标记的牌补入展示区时，淘汰 1 号位旧牌并补 1 张新牌（单次防连锁）
    if (allowWave && card.wave && this.state.display.length > 1) {
      const flushed = this.state.display.shift();
      if (flushed) {
        const rescued = this._onDisplayCardFlushed(flushed, '海浪冲刷');
        if (!rescued) {
          this.log(`🌊 海浪潮汐触发！补入【${card.name}】冲刷淘汰了 1 号位【${flushed.name}】，展示区加速流动！`, 'info');
        }
      }
      const replacement = this.drawFromDeck(1)[0];
      if (replacement) {
        this.state.display.push(replacement);
      }
    }
  }

  drawFromDeck(count = 1) {
    const drawn = [];
    for (let i = 0; i < count; i++) {
      if (this.state.deck.length === 0 && this.state.discardPile.length > 0) {
        this.state.deck = shuffle(this.state.discardPile);
        this.state.discardPile = [];
        this.log('🔄 牌库已耗尽，弃牌堆重新洗混作为新牌库。', 'system');
      }
      if (this.state.deck.length > 0) {
        drawn.push(this.state.deck.pop());
      }
    }
    return drawn;
  }

  _snapshotRes(player) {
    return {
      coins: player.coins,
      appeal: player.appeal,
      conservation: player.conservation,
      reputation: player.reputation,
      xTokens: player.xTokens,
      hand: player.hand.length
    };
  }

  _diffResDeltas(before, after, extra = []) {
    const out = [];
    const dCoins = after.coins - before.coins;
    const dAppeal = after.appeal - before.appeal;
    const dCons = after.conservation - before.conservation;
    const dRep = after.reputation - before.reputation;
    const dX = after.xTokens - before.xTokens;
    if (dCoins !== 0) out.push({ icon: 'coin', label: `${dCoins > 0 ? '+' : ''}${dCoins}`, tone: dCoins > 0 ? 'gold' : 'spend' });
    if (dAppeal !== 0) out.push({ icon: 'appeal', label: `${dAppeal > 0 ? '+' : ''}${dAppeal}`, tone: 'gold' });
    if (dCons !== 0) out.push({ icon: 'conservation', label: `${dCons > 0 ? '+' : ''}${dCons}`, tone: 'emerald' });
    if (dRep !== 0) out.push({ icon: 'reputation', label: `${dRep > 0 ? '+' : ''}${dRep}`, tone: 'sky' });
    if (dX !== 0) out.push({ icon: 'xtoken', label: `${dX > 0 ? '+' : ''}${dX} X`, tone: 'violet' });
    return [...out, ...extra];
  }

  _recordTurnSummary(summary) {
    if (!this.state) return;
    this._summarySeq = (this._summarySeq || 0) + 1;
    this.state.lastTurnSummary = {
      id: `sum_${Date.now()}_${this._summarySeq}`,
      round: this.state.round,
      ...summary
    };
  }

  recordMultiBuildSummary(player, builtInfos, beforeSnap) {
    if (!player || !builtInfos || builtInfos.length === 0) return;
    const afterSnap = this._snapshotRes(player);
    const lastBld = builtInfos[builtInfos.length - 1];
    const names = builtInfos.map(b => b.name).join(' + ');
    const pack = this.getPack();
    const buildName = pack.actionDefs.build ? pack.actionDefs.build.name : '建造';
    this._recordTurnSummary({
      kind: 'build',
      actor: { id: player.id, name: player.name, avatar: player.avatar, color: player.color, isAI: player.isAI },
      title: `${buildName} · ${names}`,
      subtitle: builtInfos.length > 1 ? `${buildName} II 连建 ${builtInfos.length} 座不同类型设施` : (lastBld.desc || '完成园区设施建设'),
      visualType: 'building',
      visualUrl: this._getBuildingVisualUrl(lastBld.type),
      deltas: this._diffResDeltas(beforeSnap, afterSnap)
    });
  }

  log(text, category = 'info') {
    this.state.logs.unshift({
      id: `${Date.now()}_${Math.random()}`,
      round: this.state.round,
      text,
      category
    });
    if (this.state.logs.length > 90) {
      this.state.logs.length = 90;
    }
  }

  emitUpdate() {
    if (this.state) {
      this._pruneInvalidPendingDecisions();
      this.saveToStorage();
    }
    this.onUpdate(this.state);
  }

  // --------------------------------------------------------------------------
  // localStorage 自动存档与断点续玩序列化 / 反序列化
  // --------------------------------------------------------------------------
  serializeState() {
    if (!this.state) return null;
    const raw = {
      ...this.state,
      finalCardsDeck: (this.state.finalCardsDeck || []).map(fc => ({ id: fc.id, name: fc.name, desc: fc.desc, icon: fc.icon })),
      markedDisplayCards: { ...(this.state.markedDisplayCards || {}) },
      bonusActionChain: this.state.bonusActionChain ? { ...this.state.bonusActionChain } : null,
      players: this.state.players.map(p => {
        this._syncPlayerFinalCard(p);
        const fCards = (p.finalCards || []).map(fc => ({ id: fc.id, name: fc.name, desc: fc.desc, icon: fc.icon }));
        return {
          ...p,
          occupiedHexKeys: Array.from(p.occupiedHexKeys || []),
          actionTokens: this._normalizeActionTokens(p.actionTokens),
          _pendingBonusChains: Array.isArray(p._pendingBonusChains) ? p._pendingBonusChains.map(x => ({ ...x })) : [],
          finalCards: fCards,
          finalCardIds: fCards.map(fc => fc.id),
          finalCardId: p.finalCard ? p.finalCard.id : (p.finalCardId || null),
          finalCard: p.finalCard ? { id: p.finalCard.id, name: p.finalCard.name, desc: p.finalCard.desc, icon: p.finalCard.icon } : null
        };
      }),
      waitingTurnAdvance: Boolean(this._waitingTurnAdvance),
      savedAt: Date.now(),
      version: 2
    };
    return raw;
  }

  deserializeState(raw) {
    if (!raw || !Array.isArray(raw.players) || raw.players.length === 0) return null;
    const themeId = raw.themeId || 'real_world';
    const marineExpansion = themeId === 'real_world' ? Boolean(raw.marineExpansion) : false;
    const playerCount = raw.playerCount || raw.players.length;
    this.pack = buildActivePack({ themeId, marineExpansion, playerCount });
    const pack = this.pack;
    const defaultSeats = pack.preset.defaultSeats || [];

    // 从最新主题包构建全量卡牌索引，水合恢复存档中全部卡图与活画元数据，彻底杜绝旧路径 404 及跨人数存档漏匹配
    const cardLookup = new Map();
    [
      ...(pack.fullAnimals || pack.animals || []),
      ...(pack.fullSponsors || pack.sponsors || []),
      ...(pack.baseProjects || []),
      ...(pack.fullDeckProjects || pack.deckProjects || [])
    ].forEach(c => {
      if (c && c.id) cardLookup.set(c.id, c);
    });
    const activeTableIds = new Set(
      Array.isArray(raw.activeProjects) ? raw.activeProjects.map(p => p && p.id).filter(Boolean) : []
    );
    const hydrateCard = (card, { isTableProject = false } = {}) => {
      if (!card || typeof card !== 'object' || !card.id) return card;
      const fresh = cardLookup.get(card.id);
      if (!fresh) return card;
      const next = {
        ...card,
        photoUrl: fresh.photoUrl || card.photoUrl
      };
      // 热更新存档兼容：对已在桌面生效的公共项目（可能已有玩家占档）保留其存档原有机制与档位，仅将未打出的牌库/展示区/手牌项目热升级至最新放归机制
      const keepExistingTableRule =
        fresh.type === 'project' &&
        (isTableProject || activeTableIds.has(card.id)) &&
        card.checkMode &&
        card.checkMode !== fresh.checkMode;
      if (fresh.type === 'project' && !keepExistingTableRule) {
        next.name = fresh.name;
        next.desc = fresh.desc;
        next.checkMode = fresh.checkMode;
        next.icon = fresh.icon;
        next.tiers = fresh.tiers.map(t => ({ ...t }));
        if (fresh.isBase !== undefined) next.isBase = fresh.isBase;
        else delete next.isBase;
        if (fresh.targetTag !== undefined) next.targetTag = fresh.targetTag;
        else delete next.targetTag;
        if (fresh.targetTags !== undefined) next.targetTags = [...fresh.targetTags];
        else delete next.targetTags;
      }
      if (fresh.ability !== undefined) next.ability = { ...fresh.ability };
      if (fresh.flock !== undefined) next.flock = Boolean(fresh.flock);
      if (fresh.animSpriteUrl !== undefined) next.animSpriteUrl = fresh.animSpriteUrl;
      else delete next.animSpriteUrl;
      if (fresh.animFrames !== undefined) next.animFrames = fresh.animFrames;
      else delete next.animFrames;
      if (fresh.animStyle !== undefined) next.animStyle = fresh.animStyle;
      else delete next.animStyle;
      return next;
    };
    const hydrateList = (arr, opts) => (Array.isArray(arr) ? arr.map(c => hydrateCard(c, opts)) : arr);

    const players = raw.players.map((p, idx) => {
      const rawFcIds = Array.isArray(p.finalCardIds) && p.finalCardIds.length > 0
        ? p.finalCardIds
        : (Array.isArray(p.finalCards) && p.finalCards.length > 0
          ? p.finalCards.map(fc => fc && fc.id).filter(Boolean)
          : []);
      let boundFinals = rawFcIds
        .map(id => pack.finalCards.find(fc => fc.id === id))
        .filter(Boolean)
        .map(fc => ({ ...fc }));
      if (boundFinals.length === 0) {
        const fcId = p.finalCardId || (p.finalCard && p.finalCard.id) || null;
        const single = pack.finalCards.find(fc => fc.id === fcId) || pack.finalCards[0];
        if (single) boundFinals = [{ ...single }];
      }
      const fallbackAvatar = (defaultSeats[(p.index ?? idx) % defaultSeats.length] && defaultSeats[(p.index ?? idx) % defaultSeats.length].avatar)
        || DEFAULT_AVATARS[(p.index ?? idx) % DEFAULT_AVATARS.length];
      const buildings = Array.isArray(p.buildings)
        ? p.buildings.map(b => (b && Array.isArray(b.occupants) ? { ...b, occupants: hydrateList(b.occupants) } : b))
        : [];
      return {
        ...p,
        avatar: p.avatar || fallbackAvatar,
        occupiedHexKeys: new Set(Array.isArray(p.occupiedHexKeys) ? p.occupiedHexKeys : []),
        actionTokens: this._normalizeActionTokens(p.actionTokens),
        _clearedVenomThisTurn: Boolean(p._clearedVenomThisTurn),
        _pendingBonusChains: Array.isArray(p._pendingBonusChains) ? p._pendingBonusChains.map(x => ({ ...x })) : [],
        hand: hydrateList(p.hand) || [],
        zooAnimals: hydrateList(p.zooAnimals) || [],
        sponsors: hydrateList(p.sponsors) || [],
        rescuedCards: hydrateList(p.rescuedCards) || [],
        unlockedBonuses: [...new Set(
          (Array.isArray(p.unlockedBonuses) ? p.unlockedBonuses : [])
            .map(id => LEGACY_UNLOCK_BONUS_ALIASES[id] || id)
            .filter(Boolean)
        )],
        buildings,
        finalCards: boundFinals,
        finalCard: boundFinals[0] || null,
        finalCardId: boundFinals[0] ? boundFinals[0].id : null
      };
    });

    const heldFinalIds = new Set();
    players.forEach(p => (p.finalCards || []).forEach(fc => { if (fc && fc.id) heldFinalIds.add(fc.id); }));
    const restoredFinalDeck = Array.isArray(raw.finalCardsDeck)
      ? raw.finalCardsDeck
          .map(fc => pack.finalCards.find(x => x.id === (fc && fc.id ? fc.id : fc)))
          .filter(Boolean)
          .map(fc => ({ ...fc }))
      : shuffle(pack.finalCards.filter(fc => !heldFinalIds.has(fc.id)).map(fc => ({ ...fc })));

    const restoredActiveProjects = hydrateList(raw.activeProjects, { isTableProject: true }) || [];
    const restoredRemoved = Array.isArray(raw.removedProjects) ? [...raw.removedProjects] : [];
    const usedBaseIds = new Set([
      ...restoredActiveProjects.map(p => p && p.id).filter(Boolean),
      ...restoredRemoved,
      ...players.flatMap(p => (p.hand || []).filter(c => c && c.type === 'project').map(c => c.id))
    ]);
    const restoredUnselectedBase = Array.isArray(raw.unselectedBaseProjects)
      ? hydrateList(raw.unselectedBaseProjects)
      : (pack.baseProjects || [])
          .filter(bp => !usedBaseIds.has(bp.id))
          .map(bp => ({ ...bp, tierClaims: { t3: [], t2: [], t1: [] } }));

    const pendingQueue = Array.isArray(raw.pendingQueue)
      ? raw.pendingQueue.map(item => {
          if (!item) return item;
          const copy = { ...item };
          if (copy.type === 'generic_option_pick' && copy.subKind === 'free_enc2_pick') {
            const reason = copy.reason || '版图紫槽【每轮免费 2 格围栏】';
            return {
              id: copy.id || this._nextDecisionId('free_enc2'),
              playerId: copy.playerId,
              type: 'free_map_build',
              subKind: 'free_enc2',
              allowedTypes: ['enc_2'],
              availableTypes: ['enc_2'],
              remaining: 1,
              totalCount: 1,
              fallbackCoinsOnSkip: 4,
              reason,
              title: `${reason}：在沙盘上免费建造 1 座 2 格标准围栏`,
              subtitle: '零花费落位并立即领取覆盖格版图奖励；若暂不建造将改领 +4 金币',
              sourceBadge: '版图紫槽 · 免费建造',
              allowSkip: true,
              skipLabel: '暂不建造（改领 +4 金币）'
            };
          }
          if (copy.type === 'generic_option_pick' && copy.subKind === 'posturing_pick') {
            const rem = Math.max(1, Number(copy.remaining) || 1);
            const pavName = (pack.buildingCatalog.find(b => b.type === 'pavilion') || { name: '凉亭' }).name;
            const kioskName = (pack.buildingCatalog.find(b => b.type === 'kiosk') || { name: '售货亭' }).name;
            const cardName = copy.cardName || '';
            return {
              id: copy.id || this._nextDecisionId('ab_post'),
              playerId: copy.playerId,
              type: 'free_map_build',
              subKind: 'posturing',
              allowedTypes: ['pavilion', 'kiosk'],
              availableTypes: ['pavilion', 'kiosk'],
              remaining: rem,
              totalCount: Number(copy.totalCount) || rem,
              fallbackCoinsOnSkip: 0,
              cardName,
              reason: `${cardName || '炫耀'}技能`,
              title: `${cardName || '炫耀'}（剩余 ${rem} 座）：在沙盘上免费建造${pavName}或${kioskName}`,
              subtitle: `零花费落位并立即领取覆盖格版图奖励（${kioskName}不可紧邻另一座${kioskName}）`,
              sourceBadge: '动物技能 · 免费建造',
              allowSkip: true,
              skipLabel: '放弃剩余免费建造'
            };
          }
          if (Array.isArray(copy.allowedTypes)) copy.allowedTypes = [...copy.allowedTypes];
          if (Array.isArray(copy.availableTypes)) copy.availableTypes = [...copy.availableTypes];
          if (Array.isArray(copy.candidates)) copy.candidates = hydrateList(copy.candidates);
          if (Array.isArray(copy.newCardIds)) copy.newCardIds = [...copy.newCardIds];
          if (Array.isArray(copy.drawnFinalCards)) {
            copy.drawnFinalCards = copy.drawnFinalCards
              .map(fc => pack.finalCards.find(x => x.id === (fc && fc.id ? fc.id : fc)))
              .filter(Boolean)
              .map(fc => ({ ...fc }));
          }
          return copy;
        })
      : [];

    const restoredPartnerTaken = (raw.partnerTakenThisBreak && typeof raw.partnerTakenThisBreak === 'object')
      ? { ...raw.partnerTakenThisBreak }
      : {};
    const restoredUniTaken = (raw.uniTakenThisBreak && typeof raw.uniTakenThisBreak === 'object')
      ? { ...raw.uniTakenThisBreak }
      : {};
    const restoredPartnerPool = {};
    Object.keys(pack.continents).forEach(cid => {
      const ownedCount = players.filter(p => Array.isArray(p.partners) && p.partners.includes(cid)).length;
      const allDone = players.length > 0 && (ownedCount >= players.length || ownedCount >= 4);
      const wasZero = raw.partnerPool && raw.partnerPool[cid] === 0;
      restoredPartnerPool[cid] = (allDone || wasZero || Boolean(restoredPartnerTaken[cid])) ? 0 : 1;
    });
    const restoredUniPool = {};
    pack.universities.forEach(u => {
      const ownedCount = players.filter(p => Array.isArray(p.universities) && p.universities.includes(u.id)).length;
      const allDone = players.length > 0 && (ownedCount >= players.length || ownedCount >= 4);
      const wasZero = raw.uniPool && raw.uniPool[u.id] === 0;
      restoredUniPool[u.id] = (allDone || wasZero || Boolean(restoredUniTaken[u.id])) ? 0 : 1;
    });

    const tileLookup = new Map(CONSERVATION_BONUS_TILES.map(t => [t.id, t]));
    const hydrateTileList = (list) => (Array.isArray(list) ? list : [])
      .map(t => {
        if (!t || !t.id) return null;
        const fresh = tileLookup.get(t.id) || t;
        return { ...fresh, claimedBy: t.claimedBy || null };
      })
      .filter(Boolean);
    let restoredBonusTiles;
    if (
      raw.conservationBonusTiles &&
      Array.isArray(raw.conservationBonusTiles.c5) &&
      Array.isArray(raw.conservationBonusTiles.c8)
    ) {
      restoredBonusTiles = {
        c5: hydrateTileList(raw.conservationBonusTiles.c5),
        c8: hydrateTileList(raw.conservationBonusTiles.c8)
      };
    } else {
      const drawn = shuffle(CONSERVATION_BONUS_TILES.map(t => ({ ...t, claimedBy: null }))).slice(0, 4);
      restoredBonusTiles = { c5: drawn.slice(0, 2), c8: drawn.slice(2, 4) };
    }

    const rawDonIdx = Math.max(0, Number(raw.donationIndex) || 0);
    const restoredDonationSlots = (Array.isArray(raw.donationSlots) && raw.donationSlots.length === DONATION_COSTS.length)
      ? raw.donationSlots.map((s, idx) => ({
          idx,
          cost: DONATION_COSTS[idx],
          claimedBy: s && s.claimedBy ? s.claimedBy : null
        }))
      : DONATION_COSTS.map((cost, idx) => ({
          idx,
          cost,
          claimedBy: idx < rawDonIdx ? '__legacy__' : null
        }));
    const restoredDonationIndex = Math.max(
      rawDonIdx,
      restoredDonationSlots.filter(s => s.claimedBy).length
    );

    const restored = {
      ...raw,
      themeId,
      marineExpansion,
      playerCount,
      deckProfile: pack.deckProfile ? { ...pack.deckProfile } : (raw.deckProfile || null),
      conservationBonusTiles: restoredBonusTiles,
      donationSlots: restoredDonationSlots,
      donationIndex: restoredDonationIndex,
      finalCardDiscardTriggered: Boolean(raw.finalCardDiscardTriggered),
      awaitingFinalDiscardBeforeGameOver: Boolean(raw.awaitingFinalDiscardBeforeGameOver),
      multiplierChain: raw.multiplierChain && raw.multiplierChain.actionId ? { ...raw.multiplierChain } : null,
      bonusActionChain: raw.bonusActionChain && raw.bonusActionChain.kind ? { ...raw.bonusActionChain } : null,
      finalCardsDeck: restoredFinalDeck,
      unselectedBaseProjects: restoredUnselectedBase,
      markedDisplayCards: (raw.markedDisplayCards && typeof raw.markedDisplayCards === 'object') ? { ...raw.markedDisplayCards } : {},
      partnerPool: restoredPartnerPool,
      uniPool: restoredUniPool,
      partnerTakenThisBreak: restoredPartnerTaken,
      uniTakenThisBreak: restoredUniTaken,
      deck: hydrateList(raw.deck) || [],
      display: hydrateList(raw.display) || [],
      discardPile: hydrateList(raw.discardPile) || [],
      activeProjects: restoredActiveProjects,
      removedProjects: restoredRemoved,
      players,
      pendingQueue,
      logs: Array.isArray(raw.logs) ? raw.logs : []
    };
    delete restored.relaxedMode;
    delete restored.waitingTurnAdvance;
    delete restored.savedAt;
    delete restored.version;

    this.state = restored;
    this._waitingTurnAdvance = Boolean(raw.waitingTurnAdvance);
    this._pruneInvalidPendingDecisions();
    this._checkPostPendingTurnAdvance();
    return this.state;
  }

  saveToStorage() {
    if (!this.state || typeof localStorage === 'undefined') return false;
    try {
      const payload = this.serializeState();
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  getSavedGameSummary() {
    if (typeof localStorage === 'undefined') return null;
    try {
      const text = localStorage.getItem(AUTOSAVE_KEY);
      if (!text) return null;
      const data = JSON.parse(text);
      if (!data || data.gameOver || !Array.isArray(data.players) || data.players.length === 0) {
        return null;
      }
      const activeP = data.players[data.activePlayerIndex] || data.players[0];
      return {
        round: data.round || 1,
        turnCount: data.turnCount || 1,
        playersCount: data.players.length,
        activePlayerName: activeP ? activeP.name : '园长',
        themeId: data.themeId || 'real_world',
        marineExpansion: Boolean(data.marineExpansion),
        savedAt: data.savedAt || Date.now()
      };
    } catch (_) {
      return null;
    }
  }

  loadFromStorage() {
    if (typeof localStorage === 'undefined') return false;
    try {
      const text = localStorage.getItem(AUTOSAVE_KEY);
      if (!text) return false;
      const data = JSON.parse(text);
      const ok = this.deserializeState(data);
      if (!ok) return false;
      this.emitUpdate();
      return true;
    } catch (_) {
      return false;
    }
  }

  clearSavedGame() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.removeItem(AUTOSAVE_KEY);
    } catch (_) {}
  }

  // 自动清理队首已失效/无选项的待决弹窗，彻底杜绝死锁
  _pruneInvalidPendingDecisions() {
    if (!this.state || !Array.isArray(this.state.pendingQueue)) return;
    while (this.state.pendingQueue.length > 0) {
      const item = this.state.pendingQueue[0];
      const player = item ? this.getPlayer(item.playerId) : null;
      if (!item || !player) {
        this.state.pendingQueue.shift();
        continue;
      }

      if (item.type === 'upgrade_action') {
        if (!this.canUpgradeMore(player)) {
          const maxUpg = this.getMaxUpgrades();
          player.coins += 4;
          this.log(`💰 ${player.name} 已达行动卡升级上限 (${player.upgradeCount}/${maxUpg})，改为领取 +4 💰 补偿！`, 'highlight');
          this.state.pendingQueue.shift();
          continue;
        }
      } else if (item.type === 'conservation_unlock') {
        const poolIds = new Set(this.getConservationUnlockPool().map(b => b.id));
        const avail = (item.options || []).filter(b => poolIds.has(b.id) && !player.unlockedBonuses.includes(b.id));
        item.options = avail;
        if (avail.length === 0) {
          player.coins += 4;
          this.log(`💰 ${player.name} 版图保护奖励已全部解锁，改为领取 +4 💰 补偿！`, 'highlight');
          this.state.pendingQueue.shift();
          continue;
        }
      } else if (item.type === 'milestone_choice') {
        if (item.milestoneKey === 'c2') {
          if (!this.canUpgradeMore(player) && player.totalWorkers >= 4) {
            player.coins += 5;
            this.log(`💰 ${player.name} 升级与员工均已达上限，保护轨 2 点里程碑改为领取 +5 💰 补偿！`, 'highlight');
            this.state.pendingQueue.shift();
            continue;
          }
        } else if (item.milestoneKey === 'c5' || item.milestoneKey === 'c8') {
          const liveTiles = (this.state.conservationBonusTiles && this.state.conservationBonusTiles[item.milestoneKey]) || [];
          item.tiles = liveTiles.map(t => ({ ...t }));
          item.options = [...liveTiles.filter(t => !t.claimedBy).map(t => t.id), 'coins5'];
        }
      } else if (item.type === 'assoc_donation') {
        const donInfo = this.getNextDonationInfo();
        if (!this.isActionUpgraded(player, 'association') || player.coins < donInfo.cost) {
          this.state.pendingQueue.shift();
          continue;
        }
        item.cost = donInfo.cost;
        item.slotIndex = donInfo.slotIndex;
        item.isOverflow = donInfo.isOverflow;
        item.unlocksBoardBonus = donInfo.unlocksBoardBonus;
        item.options = donInfo.unlocksBoardBonus
          ? this.getConservationUnlockPool().filter(b => !player.unlockedBonuses.includes(b.id))
          : [];
      } else if (item.type === 'discard_to_limit') {
        const need = Math.min(item.discardCount || 0, player.hand.length);
        if (need <= 0) {
          this.state.pendingQueue.shift();
          continue;
        }
      } else if (item.type === 'pick_drawn_cards') {
        const cands = item.candidates || [];
        if (cands.length === 0) {
          this.state.pendingQueue.shift();
          continue;
        }
        if (cands.length <= (item.keepCount || 0)) {
          player.hand.push(...cands);
          this.state.pendingQueue.shift();
          continue;
        }
      } else if (item.type === 'discard_final_card') {
        this._syncPlayerFinalCard(player);
        if (!Array.isArray(player.finalCards) || player.finalCards.length <= 1) {
          this.state.pendingQueue.shift();
          continue;
        }
      } else if (item.type === 'place_multiplier_token') {
        const tok = this.ensureActionTokens(player);
        const pack = this.getPack();
        const cleanOpts = ACTION_IDS
          .filter(aid => !tok[aid].multiplier && !tok[aid].constriction && !tok[aid].venom)
          .map(aid => {
            const actDef = pack.actionDefs[aid] || { name: aid };
            const slot = player.actionOrder.indexOf(aid) + 1;
            return { id: aid, name: actDef.name, desc: `当前位于 ${slot} 号槽位` };
          });
        item.options = cleanOpts;
        if (cleanOpts.length === 0) {
          player.xTokens += 1;
          this.log(`✖️ ${player.name} 所有行动卡均已携带标记，【双重 (×2)】改为获得 +1 ✖️ 标记补偿！`, 'highlight');
          this.state.pendingQueue.shift();
          continue;
        }
      } else if (item.type === 'pouch_cards' || item.type === 'sunbathing_cards') {
        if (player.hand.length === 0) {
          if (item.type === 'pouch_cards' && item.fallbackCoinsOnSkip > 0) {
            player.coins += item.fallbackCoinsOnSkip;
            this.log(`💰 ${player.name} 无手牌可塞入育儿袋，改为领取 +${item.fallbackCoinsOnSkip} 💰！`);
          }
          this.state.pendingQueue.shift();
          continue;
        }
        item.maxCount = Math.min(item.rawMaxCount || item.maxCount || 1, player.hand.length);
      } else if (item.type === 'free_map_build') {
        const allowed = Array.isArray(item.allowedTypes) && item.allowedTypes.length > 0
          ? item.allowedTypes
          : (item.subKind === 'posturing' ? ['pavilion', 'kiosk'] : (item.subKind === 'free_enc3' ? ['enc_3'] : ['enc_2']));
        item.allowedTypes = allowed;
        const avail = this._getAvailableFreeBuildTypes(player, allowed);
        item.availableTypes = avail;
        if (avail.length === 0) {
          const fallback = Number(item.fallbackCoinsOnSkip) || 0;
          if (fallback > 0) {
            player.coins += fallback;
            const coinUnit = this.getPack().themeId === 'wizarding' ? '加隆' : '💰';
            this.log(`💰 ${player.name} 园区暂无合法免费建空地，自动改为领取 +${fallback} ${coinUnit} 补偿！`);
          } else {
            this.log(`🦚 ${player.name}（${item.cardName || item.reason || '免费建造'}）园区暂无可免费落位的空地，已自动结束。`);
          }
          this.state.pendingQueue.shift();
          continue;
        }
      } else if (item.type === 'pick_pool_cards') {
        if (item.subKind === 'snapping') {
          item.candidates = this.state.display.filter(Boolean).map(c => ({ ...c }));
          if (item.candidates.length === 0) {
            this.state.pendingQueue.shift();
            continue;
          }
        } else if (item.subKind === 'shark_attack') {
          const reach = getReputationReach(player.reputation);
          item.candidates = this.state.display.slice(0, reach).filter(c => c && c.type === 'animal').map(c => ({ ...c }));
          if (item.candidates.length === 0) {
            player.coins += 2;
            this.log(`🦈 ${player.name} 声望范围内已无动物可捕食，改为获得 +2 💰 补偿！`);
            this.state.pendingQueue.shift();
            continue;
          }
        } else if (item.subKind === 'mark') {
          item.candidates = this.state.display.filter(c => c && c.type === 'animal').map(c => ({ ...c }));
          if (item.candidates.length === 0) {
            this.state.pendingQueue.shift();
            continue;
          }
        } else if (item.subKind === 'assertion') {
          item.candidates = (this.state.unselectedBaseProjects || []).map(p => ({ ...p }));
          if (item.candidates.length === 0) {
            player.coins += 5;
            this.log(`🦏 ${player.name} 退盒基础项目已空，改为获得 +5 💰 补偿！`);
            this.state.pendingQueue.shift();
            continue;
          }
        } else if (item.subKind === 'digging_discard_hand') {
          item.candidates = player.hand.map(c => ({ ...c }));
          if (item.candidates.length === 0) {
            this.state.pendingQueue.shift();
            if ((item.remainingAfter || 0) > 0) {
              this._enqueueDiggingStep(player, item.remainingAfter, item.cardName, true);
            }
            continue;
          }
        } else if (item.subKind === 'cards_l2_display_pick') {
          const reach = getReputationReach(player.reputation);
          item.candidates = this.state.display.slice(0, reach).filter(Boolean).map(c => ({ ...c }));
          item.maxPickCount = Math.min(item.totalDrawCount || 1, item.candidates.length);
          if (item.candidates.length === 0) {
            this.state.pendingQueue.shift();
            const drawn = this.drawFromDeck(item.totalDrawCount || 1);
            player.hand.push(...drawn);
            this.log(`📖 ${player.name} 从牌库直接抽取了 ${drawn.length} 张牌。`);
            if ((item.discardAfter || 0) > 0 && player.hand.length > 0) {
              this.state.pendingQueue.unshift({
                id: this._nextDecisionId('cards_disc'),
                playerId: player.id,
                type: 'discard_to_limit',
                discardCount: Math.min(item.discardAfter, player.hand.length),
                newCardIds: drawn.map(c => c.id),
                title: `📖 卡牌行动：请从手牌中选择弃置 ${Math.min(item.discardAfter, player.hand.length)} 张牌`
              });
            }
            continue;
          }
        } else if (item.subKind === 'science_lab_break') {
          const reach = getReputationReach(player.reputation);
          item.candidates = this.state.display.slice(0, reach).filter(Boolean).map(c => ({ ...c }));
          item.maxPickCount = Math.min(1, item.candidates.length);
          if (item.candidates.length === 0) {
            this.state.pendingQueue.shift();
            const drawn = this.drawFromDeck(1);
            player.hand.push(...drawn);
            this.log(`🔬 ${player.name} 科学实验室从牌库顶抽取了 ${drawn.length} 张牌。`);
            const over = player.hand.length - player.handLimit;
            if (over > 0) {
              this.state.pendingQueue.unshift({
                id: this._nextDecisionId(`brk_disc_${player.id}`),
                playerId: player.id,
                type: 'discard_to_limit',
                discardCount: over,
                newCardIds: drawn.map(c => c.id),
                title: `☕ 休息阶段：你的手牌超出上限 (${player.hand.length}/${player.handLimit})，请选择弃置 ${over} 张手牌`
              });
            }
            continue;
          }
        } else if (item.subKind === 'rescue_station_dig' && item.source === 'display') {
          item.candidates = this.state.display.filter(c => c && c.type === 'animal').map(c => ({ ...c }));
          if (item.candidates.length === 0) {
            const deckAnimals = [];
            for (let i = 0; i < this.state.deck.length && deckAnimals.length < 3; ) {
              if (this.state.deck[i] && this.state.deck[i].type === 'animal') {
                deckAnimals.push(this.state.deck.splice(i, 1)[0]);
              } else {
                i++;
              }
            }
            if (deckAnimals.length > 0) {
              item.source = 'deck';
              item.candidates = deckAnimals;
              item.subtitle = '收藏夹暂无动物牌，改从牌库检索以下动物牌任选 1 只收容（其余洗回牌库）';
            } else {
              player.coins += 3;
              this.log(`🏕️ ${player.name} 救助站暂无可收容动物，改为获得 +3 💰 补给！`);
              this.state.pendingQueue.shift();
              continue;
            }
          }
        } else if (item.subKind === 'scavenging') {
          const liveIds = new Set(this.state.discardPile.map(c => c && c.id));
          item.candidates = (item.candidates || []).filter(c => c && liveIds.has(c.id));
          if (item.candidates.length === 0) {
            this.state.pendingQueue.shift();
            continue;
          }
        } else if (!Array.isArray(item.candidates) || item.candidates.length === 0) {
          this.state.pendingQueue.shift();
          continue;
        }
      } else if (item.type === 'generic_option_pick') {
        if (!Array.isArray(item.options) || item.options.length === 0) {
          this.state.pendingQueue.shift();
          continue;
        }
      }

      break;
    }
  }

  // --------------------------------------------------------------------------
  // 轨道推进与里程碑奖励
  // --------------------------------------------------------------------------
  gainAppeal(player, amount, reason = '') {
    if (!amount || amount <= 0) return;
    player.appeal = Math.min(113, player.appeal + amount);
    if (reason) {
      this.log(`🎟️ ${player.name} ${reason}，魅力 +${amount}（当前 ${player.appeal}）`);
    }
  }

  gainConservation(player, amount, reason = '') {
    if (!amount || amount <= 0) return;
    const prev = player.conservation;
    player.conservation = Math.min(41, player.conservation + amount);
    this.onSound('conservation');
    if (reason) {
      this.log(`🛡️ ${player.name} ${reason}，保护点数 +${amount}（当前 ${player.conservation}）`, 'highlight');
    }

    // 检查保护轨 2 / 5 / 8 里程碑（原版规则：2 点为升级/员工 2 选 1；5/8 点为公共抢占板块 2 枚 + 无限 +5 金币）
    if (prev < 2 && player.conservation >= 2 && !player.milestonesClaimed.cons2) {
      player.milestonesClaimed.cons2 = true;
      this._enqueueMilestone(player, '保护轨达到 2 点里程碑', ['upgrade', 'worker'], 'c2');
    }
    if (prev < 5 && player.conservation >= 5 && !player.milestonesClaimed.cons5) {
      player.milestonesClaimed.cons5 = true;
      this._enqueueBonusTileMilestone(player, 'c5', '保护轨达到 5 点里程碑');
    }
    if (prev < 8 && player.conservation >= 8 && !player.milestonesClaimed.cons8) {
      player.milestonesClaimed.cons8 = true;
      this._enqueueBonusTileMilestone(player, 'c8', '保护轨达到 8 点里程碑');
    }

    // 首次任意玩家达到保护轨 10 点里程碑：全局触发终局计分卡 2 选 1 舍弃
    if (!this.state.finalCardDiscardTriggered && player.conservation >= 10) {
      this.state.finalCardDiscardTriggered = true;
      this._triggerAllPlayersFinalCardDiscard(`${player.name} 率先达成保护轨 10 点里程碑`);
    }
  }

  _triggerAllPlayersFinalCardDiscard(reason = '') {
    let humanPendingAdded = 0;
    if (reason) {
      this.log(`🏆 ${reason}！全体玩家须从 2 张终局计分卡中舍弃 1 张，锁定另 1 张参与终局计分！`, 'highlight');
    }
    for (const p of this.state.players) {
      this._syncPlayerFinalCard(p);
      if (!Array.isArray(p.finalCards) || p.finalCards.length <= 1) continue;

      if (p.isAI) {
        const scored = p.finalCards.map(fc => ({
          fc,
          ev: this._evalFinalCard(p, fc)
        }));
        scored.sort((a, b) => (b.ev.conservation || 0) - (a.ev.conservation || 0));
        const kept = scored[0].fc;
        const dropped = scored.slice(1).map(s => s.fc);
        p.finalCards = [kept];
        this._syncPlayerFinalCard(p);
        this.log(`🏆 ${p.name} 锁定保留终局计分卡【${kept.name}】，舍弃了【${dropped.map(d => d.name).join('、')}】。`);
      } else {
        const alreadyQueued = this.state.pendingQueue.some(d => d.type === 'discard_final_card' && d.playerId === p.id);
        if (alreadyQueued) {
          humanPendingAdded += 1;
          continue;
        }
        const options = p.finalCards.map(fc => {
          const ev = this._evalFinalCard(p, fc);
          return {
            id: fc.id,
            name: `舍弃【${fc.name}】`,
            cardTitle: fc.name,
            icon: fc.icon || '🏆',
            desc: fc.desc,
            projectedConservation: ev.conservation,
            projectedDetail: ev.detail
          };
        });
        this.state.pendingQueue.push({
          id: this._nextDecisionId(`discard_final_${p.id}`),
          playerId: p.id,
          type: 'discard_final_card',
          title: '保护轨达成 10 点里程碑！请选择要【舍弃】的 1 张终局计分卡（保留另 1 张参与终局结算）',
          options
        });
        humanPendingAdded += 1;
      }
    }
    return humanPendingAdded;
  }

  gainReputation(player, amount, reason = '') {
    if (!amount || amount <= 0) return;
    const pack = this.getPack();
    const terms = pack.preset.terms;
    const cardsName = (pack.actionDefs.cards && pack.actionDefs.cards.name) || '卡牌';
    const cardsUpgraded = this.isActionUpgraded(player, 'cards');
    const prev = player.reputation;

    let overflowAppeal = 0;
    if (!cardsUpgraded) {
      if (prev >= 9) {
        this.log(`📖 ${player.name}${reason ? `（${reason}）` : ''}未升级【${cardsName} II】，${terms.reputation}卡在上限 9 点（需升级【${cardsName} II】才可突破至 10~15）`);
        return;
      }
      const raw = prev + amount;
      const cappedAt9 = raw > 9;
      player.reputation = Math.min(9, raw);
      if (player.reputation > prev && reason) {
        const capNote = cappedAt9 ? `（未升级【${cardsName} II】上限 9 点，超出部分不生效）` : '';
        this.log(`📖 ${player.name} ${reason}，${terms.reputation}提升至 ${player.reputation}${capNote}`);
      }
    } else {
      const raw = prev + amount;
      overflowAppeal = Math.max(0, raw - 15);
      player.reputation = Math.min(15, raw);
      if (player.reputation > prev && reason) {
        this.log(`📖 ${player.name} ${reason}，${terms.reputation}提升至 ${player.reputation}`);
      }
    }

    if (player.reputation > prev) {
      if (prev < 3 && player.reputation >= 3 && !player.milestonesClaimed.rep3) {
        player.milestonesClaimed.rep3 = true;
        const cards = this.drawFromDeck(1);
        player.hand.push(...cards);
        this.log(`🃏 ${player.name} ${terms.reputation}达到 3 级，从牌库免费抽 1 张牌！`, 'highlight');
      }
      if (prev < 5 && player.reputation >= 5 && !player.milestonesClaimed.rep5) {
        player.milestonesClaimed.rep5 = true;
        this._enqueueUpgradeCard(player, `${terms.reputation}达到 5 级奖励：升级 1 张行动卡`);
      }
      if (prev < 8 && player.reputation >= 8 && !player.milestonesClaimed.rep8) {
        player.milestonesClaimed.rep8 = true;
        this._grantWorker(player, `${terms.reputation}达到 8 级`);
      }
      if (cardsUpgraded) {
        if (prev < 10 && player.reputation >= 10 && !player.milestonesClaimed.rep10) {
          player.milestonesClaimed.rep10 = true;
          player.xTokens += 1;
          player.coins += 2;
          this.log(`✖️ ${player.name} ${terms.reputation}达 10 级，获得 +1 ✖️ 标记与 +2 💰！`);
        }
        if (prev < 12 && player.reputation >= 12 && !player.milestonesClaimed.rep12) {
          player.milestonesClaimed.rep12 = true;
          player.hand.push(...this.drawFromDeck(1));
          this.log(`🃏 ${player.name} ${terms.reputation}达 12 级，免费抽 1 张牌！`);
        }
        if (prev < 13 && player.reputation >= 13 && !player.milestonesClaimed.rep13) {
          player.milestonesClaimed.rep13 = true;
          this.gainConservation(player, 1, `${terms.reputation}达到 13 级`);
        }
        if (prev < 15 && player.reputation >= 15 && !player.milestonesClaimed.rep15) {
          player.milestonesClaimed.rep15 = true;
          this.gainConservation(player, 1, `${terms.reputation}登顶 15 级`);
        }
      }
    }

    if (overflowAppeal > 0) {
      this.gainAppeal(player, overflowAppeal, `${terms.reputation}满 15 点溢出转化 (+${overflowAppeal})`);
    }
  }

  _grantWorker(player, reason = '') {
    if (player.totalWorkers < 4) {
      player.totalWorkers += 1;
      player.availableWorkers += 1;
      this.log(`👷 ${player.name} (${reason}) 招募了第 ${player.totalWorkers} 名协会员工！`, 'highlight');
    } else {
      player.coins += 4;
      this.log(`💰 ${player.name} 员工已满4名，改为获得 +4 💰。`);
    }
  }

  _enqueueUpgradeCard(player, title) {
    const unupgraded = Object.keys(player.actionUpgrades).filter(k => !player.actionUpgrades[k]);
    if (!this.canUpgradeMore(player) || unupgraded.length === 0) {
      const maxUpg = this.getMaxUpgrades();
      player.coins += 4;
      this.log(`💰 ${player.name} 已达行动卡升级上限 (${player.upgradeCount}/${maxUpg})，${title ? `(${title}) ` : ''}改为领取 +4 💰 补偿！`, 'highlight');
      return;
    }
    if (player.isAI) {
      const priority = (player.reputation >= 8 && !player.actionUpgrades.cards)
        ? ['cards', 'animals', 'build', 'association', 'sponsors']
        : ['animals', 'build', 'association', 'cards', 'sponsors'];
      const pick = priority.find(k => !player.actionUpgrades[k]) || unupgraded[0];
      this.upgradeActionCard(player, pick, title);
    } else {
      this.state.pendingQueue.push({
        id: this._nextDecisionId('upg'),
        playerId: player.id,
        type: 'upgrade_action',
        title
      });
    }
  }

  _enqueueMilestone(player, title, options, milestoneKey = 'c2') {
    const canUpg = options.includes('upgrade') && this.canUpgradeMore(player);
    const canWork = options.includes('worker') && player.totalWorkers < 4;
    if (milestoneKey === 'c2' && !canUpg && !canWork) {
      player.coins += 5;
      this.log(`💰 ${player.name}（${title}）行动卡升级与员工均已满上限，自动获得 +5 💰 补偿！`, 'highlight');
      return;
    }
    if (player.isAI) {
      if (canUpg) {
        this._enqueueUpgradeCard(player, title);
      } else if (canWork) {
        this._grantWorker(player, title);
      } else {
        player.coins += 5;
        this.log(`💰 ${player.name}（${title}）选择获得 +5 💰。`);
      }
      return;
    }
    this.state.pendingQueue.push({
      id: this._nextDecisionId('ms'),
      playerId: player.id,
      type: 'milestone_choice',
      milestoneKey,
      title,
      options
    });
  }

  _pickAiBonusTile(player, unclaimedTiles) {
    if (!Array.isArray(unclaimedTiles) || unclaimedTiles.length === 0) return null;
    const scoreTile = (t) => {
      switch (t.id) {
        case 'bt_enc3': return this._getFreeEnclosurePlacements(player, 'enc_3').length > 0 ? 100 : 20;
        case 'bt_x3': return 92;
        case 'bt_rep2': return player.reputation < 12 ? 90 : 40;
        case 'bt_draw2_appeal2': return 86;
        case 'bt_clever_x1': return 82;
        case 'bt_snap': return (this.state.display && this.state.display.length > 0) ? 80 : 15;
        case 'bt_pav_kiosk': return (this._getFreeSingleHexPlacements(player, 'kiosk').length > 0 || this._getFreeSingleHexPlacements(player, 'pavilion').length > 0) ? 78 : 10;
        case 'bt_pouch2': return player.hand.length >= 2 ? 76 : 30;
        default: return 50;
      }
    };
    return [...unclaimedTiles].sort((a, b) => scoreTile(b) - scoreTile(a))[0];
  }

  _enqueueBonusTileMilestone(player, milestoneKey, title) {
    if (!this.state.conservationBonusTiles) {
      const drawn = shuffle(CONSERVATION_BONUS_TILES.map(t => ({ ...t, claimedBy: null }))).slice(0, 4);
      this.state.conservationBonusTiles = { c5: drawn.slice(0, 2), c8: drawn.slice(2, 4) };
    }
    const slotTiles = this.state.conservationBonusTiles[milestoneKey] || [];
    const unclaimed = slotTiles.filter(t => !t.claimedBy);

    if (player.isAI) {
      if (unclaimed.length > 0) {
        const picked = this._pickAiBonusTile(player, unclaimed);
        if (picked) {
          picked.claimedBy = player.id;
          this.log(`🏅 ${player.name}（${title}）率先抢占公共奖励板块【${picked.name}】！`, 'highlight');
          this._applyConservationBonusTile(player, picked, title);
          return;
        }
      }
      player.coins += 5;
      this.log(`💰 ${player.name}（${title}）板块已领完，领取保底 +5 💰 金币。`);
      return;
    }

    this.state.pendingQueue.push({
      id: this._nextDecisionId(`ms_${milestoneKey}`),
      playerId: player.id,
      type: 'milestone_choice',
      milestoneKey,
      title,
      tiles: slotTiles.map(t => ({ ...t })),
      options: [...unclaimed.map(t => t.id), 'coins5']
    });
  }

  _applyConservationBonusTile(player, tile, reason = '保护轨奖励板块') {
    if (!tile) return;
    switch (tile.id) {
      case 'bt_enc3':
        this._enqueueFreeSize3EnclosureStep(player, `保护轨板块【${tile.name}】`);
        break;
      case 'bt_pav_kiosk':
        this._enqueuePosturingStep(player, 1, `保护轨板块【${tile.name}】`);
        break;
      case 'bt_rep2':
        this.gainReputation(player, 2, `抢占保护轨板块【${tile.name}】`);
        break;
      case 'bt_x3':
        player.xTokens += 3;
        this.log(`✖️ ${player.name} 通过保护轨板块【${tile.name}】获得 +3 ✖️ 增强标记！`, 'highlight');
        break;
      case 'bt_snap':
        this._enqueueSnappingStep(player, 1, `保护轨板块【${tile.name}】`, false);
        break;
      case 'bt_clever_x1':
        player.xTokens += 1;
        this.log(`✖️ ${player.name} 通过保护轨板块【${tile.name}】获得 +1 ✖️ 标记并触发机敏滑移！`, 'highlight');
        this._triggerClever(player, `保护轨板块【${tile.name}】`);
        break;
      case 'bt_pouch2':
        if (player.hand.length === 0) {
          player.coins += 2;
          this.log(`💰 ${player.name}（${tile.name}）当前无手牌可收纳，改为领取 +2 💰！`);
        } else if (player.isAI) {
          const take = Math.min(2, Math.max(0, player.hand.length - 1));
          if (take > 0) {
            const sorted = [...player.hand].sort((a, b) => this._scoreCardForAI(a) - this._scoreCardForAI(b));
            const dropIds = new Set(sorted.slice(0, take).map(c => c.id));
            player.hand = player.hand.filter(c => !dropIds.has(c.id));
            player.pouchedCards = (player.pouchedCards || 0) + take;
            this.gainAppeal(player, take * 2, `保护轨板块【${tile.name}】`);
          } else {
            player.coins += 2;
            this.log(`💰 ${player.name}（${tile.name}）保留手牌，改为领取 +2 💰！`);
          }
        } else {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('bt_pouch'),
            playerId: player.id,
            type: 'pouch_cards',
            rawMaxCount: 2,
            maxCount: Math.min(2, player.hand.length),
            fallbackCoinsOnSkip: 2,
            title: `🏅 保护轨板块【${tile.name}】：可选至多 2 张手牌塞入育儿袋（每张 +2 🎟️ 魅力；跳过改领 +2 💰）`
          });
        }
        break;
      case 'bt_draw2_appeal2': {
        const drawn = this.drawFromDeck(2);
        player.hand.push(...drawn);
        this.gainAppeal(player, 2, `保护轨板块【${tile.name}】`);
        this.log(`🃏 ${player.name} 通过保护轨板块【${tile.name}】抽取 ${drawn.length} 张牌并获得 +2 🎟️ 魅力！`, 'highlight');
        break;
      }
      default:
        player.coins += 5;
        this.log(`💰 ${player.name}（${reason}）领取 +5 💰 补偿。`);
        break;
    }
  }

  getNextDonationInfo() {
    const slots = (this.state && Array.isArray(this.state.donationSlots) && this.state.donationSlots.length === DONATION_COSTS.length)
      ? this.state.donationSlots
      : DONATION_COSTS.map((cost, idx) => ({
          idx,
          cost,
          claimedBy: idx < ((this.state && this.state.donationIndex) || 0) ? '__legacy__' : null
        }));
    const openSlot = slots.find(s => !s.claimedBy);
    if (openSlot) {
      return {
        slotIndex: openSlot.idx,
        cost: openSlot.cost,
        isOverflow: false,
        unlocksBoardBonus: true,
        slots
      };
    }
    return {
      slotIndex: -1,
      cost: DONATION_OVERFLOW_COST,
      isOverflow: true,
      unlocksBoardBonus: false,
      slots
    };
  }

  upgradeActionCard(player, actionId, reason = '') {
    if (!actionId || player.actionUpgrades[actionId] || !this.canUpgradeMore(player)) return false;
    player.actionUpgrades[actionId] = true;
    player.upgradeCount = Object.values(player.actionUpgrades).filter(Boolean).length;
    this.onSound('upgrade');
    const actName = (this.getPack().actionDefs[actionId] || { name: actionId }).name;
    this.log(`⬆️ ${player.name} 将【${actName}】升级至 II 级！${reason ? `(${reason})` : ''}`, 'highlight');
    return true;
  }

  // 滑移行动卡至 1 号槽位（内部纯滑移）
  _slideActionToSlot1Raw(player, actionId) {
    const idx = player.actionOrder.indexOf(actionId);
    if (idx <= 0) return;
    player.actionOrder.splice(idx, 1);
    player.actionOrder.unshift(actionId);
  }

  // 推升行动卡至 5 号满蓄槽位（内部纯推升）
  _moveActionToSlot5Raw(player, actionId) {
    const idx = player.actionOrder.indexOf(actionId);
    if (idx < 0 || idx === player.actionOrder.length - 1) return;
    player.actionOrder.splice(idx, 1);
    player.actionOrder.push(actionId);
  }

  // 滑移行动卡至 1 号槽位（同时兼容 UI 建造 II 直接多建收尾流程）
  slideActionToSlot1(player, actionId) {
    if (
      actionId === 'build' &&
      this._pendingDirectBuild &&
      this._pendingDirectBuild.playerId === player.id
    ) {
      const ctxInfo = this._pendingDirectBuild;
      this._pendingDirectBuild = null;
      const preTok = this._beginActionTokenUse(player, 'build', ctxInfo.effectiveStrength);
      if (preTok.bonusChainKind === 'hypnosis') {
        const opp = this.getPlayer(preTok.hypnosisOpponentId);
        this.state.bonusActionChain = null;
        if (opp) this._slideActionToSlot1Raw(opp, 'build');
        if (this.state.pendingQueue.length === 0 && this._activateNextBonusChain(player)) {
          this._suppressNextFinishTurn = true;
          return;
        }
        if (this.state.breakCounter <= 0 && !this._hasPendingOrActiveBonusChain(player)) {
          this.triggerBreak();
        }
        return;
      }
      if (preTok.bonusChainKind === 'extra_action') {
        this.state.bonusActionChain = null;
      }
      if (preTok.triggersMultiplier) {
        this._suppressNextFinishTurn = true;
        return;
      }
      if (preTok.wasInChain) {
        this.state.multiplierChain = null;
      }
      this._slideActionToSlot1Raw(player, 'build');
      if (this.state.pendingQueue.length === 0 && this._activateNextBonusChain(player)) {
        this._suppressNextFinishTurn = true;
        return;
      }
      if (this.state.breakCounter <= 0 && !this._hasPendingOrActiveBonusChain(player)) {
        this.triggerBreak();
      }
      return;
    }
    this._slideActionToSlot1Raw(player, actionId);
  }

  // --------------------------------------------------------------------------
  // 咖啡休息轨道与完整休息结算 (Coffee Break)
  // --------------------------------------------------------------------------
  advanceBreak(steps, actorOrName = '', opts = {}) {
    if (steps <= 0) return false;
    const prevCounter = this.state.breakCounter;
    this.state.breakCounter = Math.max(0, this.state.breakCounter - steps);
    const actorObj = (actorOrName && typeof actorOrName === 'object') ? actorOrName : null;
    const actorName = actorObj ? actorObj.name : (typeof actorOrName === 'string' ? actorOrName : '');
    if (actorName) {
      this.log(`☕ ${actorName} 推进咖啡休息进度 +${steps} 格（当前 ${this.state.breakMax - this.state.breakCounter}/${this.state.breakMax}，距休息还剩 ${this.state.breakCounter} 格）`);
    }
    if (this.state.breakCounter === 0) {
      if (prevCounter > 0 && opts.grantXOnBreak && actorObj) {
        actorObj.xTokens += 1;
        this.log(`✖️ ${actorObj.name} 推满咖啡休息条，按原版规则额外获得 +1 ✖️ 标记！`, 'highlight');
      }
      const active = this.getActivePlayer();
      const shouldDefer = Boolean(
        opts.deferToTurnEnd ||
        this.state.multiplierChain ||
        this.state.bonusActionChain ||
        (active && Array.isArray(active._pendingBonusChains) && active._pendingBonusChains.length > 0)
      );
      if (shouldDefer) {
        this.log('☕ 咖啡杯已抵达终点，将在本回合连动结束后统一结算休息阶段！', 'break');
        return false;
      }
      this.triggerBreak();
      return true;
    }
    return false;
  }

  triggerBreak() {
    this.state.breaksCount += 1;
    this.onSound('break');
    this.log(`☕ ====== 第 ${this.state.breaksCount} 次咖啡休息阶段 (BREAK) 开始 ======`, 'break');

    // 0. 原版规则：休息阶段清空全场所有玩家行动卡上的全部正面/负面标记（双重 ×2 / 缠绕 / 毒液）
    let clearedAnyToken = false;
    for (const p of this.state.players) {
      const tok = this.ensureActionTokens(p);
      for (const aid of ACTION_IDS) {
        if (tok[aid].multiplier || tok[aid].constriction || tok[aid].venom) {
          clearedAnyToken = true;
        }
        tok[aid].multiplier = false;
        tok[aid].constriction = false;
        tok[aid].venom = false;
      }
      p._clearedVenomThisTurn = false;
    }
    if (clearedAnyToken) {
      this.log('🧹 休息阶段清空了全场行动卡上的所有【双重 (×2) / 缠绕 / 毒液】标记。', 'info');
    }

    // 1. 中央展示区淘汰 1、2 号位，左移并补满 6 张（若带洄游信标 Mark 则直接飞入标记拥有者手牌！）
    const removed = this.state.display.splice(0, 2).filter(Boolean);
    for (const rc of removed) {
      this._onDisplayCardFlushed(rc, '咖啡休息淘汰');
    }
    while (this.state.display.length < 6) {
      const next = this.drawFromDeck(1)[0];
      if (!next) break;
      this._pushToDisplay(next, true);
    }

    // 2. 所有玩家回收协会员工、计算收入、检查手牌上限
    const breakIncomes = [];
    for (const p of this.state.players) {
      p.availableWorkers = p.totalWorkers;
      p.assocTasksUsedThisBreak = [];

      const breakdown = this.calculateBreakIncome(p);
      const hasSciLab = this.hasSponsorPassive(p, 'science_lab');
      p.coins += breakdown.totalCoins;
      if (breakdown.rep > 0) {
        this.gainReputation(p, breakdown.rep, '动物园学校休息收益');
      }
      if (breakdown.draw > 0) {
        p.hand.push(...this.drawFromDeck(breakdown.draw));
      }

      // 赞助商 spo_201 科学实验室休息阶段手动二选一（声望内收藏夹选 1 张，或从牌库顶抽 1 张）
      let deferHandLimitCheck = false;
      if (hasSciLab) {
        const reach = getReputationReach(p.reputation);
        const reachable = this.state.display.slice(0, reach).filter(Boolean);
        if (p.isAI) {
          let bestIdx = -1;
          let bestScore = 8;
          reachable.forEach((c, idx) => {
            const sc = this._scoreCardForAI(c);
            if (sc >= bestScore) { bestScore = sc; bestIdx = idx; }
          });
          if (bestIdx >= 0) {
            const [picked] = this.state.display.splice(bestIdx, 1);
            this._onDisplayCardTaken(picked, p);
            p.hand.push(picked);
            const next = this.drawFromDeck(1)[0];
            if (next) this._pushToDisplay(next, true);
            this.log(`🔬 ${p.name} 科学实验室在休息阶段从收藏夹拿取了【${picked.name}】！`, 'highlight');
          } else {
            p.hand.push(...this.drawFromDeck(1));
            this.log(`🔬 ${p.name} 科学实验室在休息阶段从牌库顶抽取了 1 张牌。`);
          }
        } else if (reachable.length > 0) {
          deferHandLimitCheck = true;
          this.state.pendingQueue.push({
            id: this._nextDecisionId(`sci_lab_${p.id}`),
            playerId: p.id,
            type: 'pick_pool_cards',
            subKind: 'science_lab_break',
            minPickCount: 0,
            maxPickCount: 1,
            checkHandLimitAfter: true,
            allowSkip: true,
            skipLabel: '改为从牌库顶抽 1 张牌',
            ctaLabel: '从收藏夹拿取该牌',
            candidates: reachable.map(c => ({ ...c })),
            title: `🔬 科学实验室休息收益：从声望范围 (1~${reach} 号槽) 收藏夹自选 1 张牌，或改抽牌库顶 1 张`,
            subtitle: '拿到牌后再检查手牌上限并决定弃牌'
          });
        } else {
          p.hand.push(...this.drawFromDeck(1));
          this.log(`🔬 ${p.name} 科学实验室在休息阶段从牌库顶抽取了 1 张牌。`);
        }
      }

      const unlocked = Array.isArray(p.unlockedBonuses) ? p.unlockedBonuses : [];
      const recurringTags = [];
      if (unlocked.includes('rec_coins_5')) {
        recurringTags.push('紫槽+5¤');
      }

      breakIncomes.push({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        coins: breakdown.totalCoins,
        boardIncome: breakdown.boardIncome,
        rep: breakdown.rep,
        draw: breakdown.draw + (hasSciLab ? 1 : 0),
        recurringTags
      });

      const boardNote = breakdown.boardIncome > 0 ? ` + 版图紫槽 ${breakdown.boardIncome}` : '';
      this.log(
        `💰 ${p.name} 休息收入 +${breakdown.totalCoins}💰（魅力基础 ${breakdown.appealIncome} + 售货亭 ${breakdown.kioskIncome} + 赞助商 ${breakdown.sponsorIncome}${boardNote}）`,
        'info'
      );

      // 手牌上限检查（若人类玩家正等待科学实验室选牌，延后至选牌完成后再检查手牌上限）
      if (!deferHandLimitCheck) {
        const over = p.hand.length - p.handLimit;
        if (over > 0) {
          if (p.isAI) {
            // AI 自动弃掉评分最低的牌
            p.hand.sort((a, b) => this._scoreCardForAI(b) - this._scoreCardForAI(a));
            const discarded = p.hand.splice(p.handLimit, over);
            this.state.discardPile.push(...discarded);
            this.log(`🗂️ ${p.name} 按手牌上限弃置了 ${over} 张手牌。`);
          } else {
            this.state.pendingQueue.push({
              id: this._nextDecisionId(`brk_disc_${p.id}`),
              playerId: p.id,
              type: 'discard_to_limit',
              discardCount: over,
              title: `☕ 休息阶段：你的手牌超出上限 (${p.hand.length}/${p.handLimit})，请选择弃置 ${over} 张手牌`
            });
          }
        }
      }

      // 版图左侧紫色每轮休息持续奖励（按官方休息顺序在手牌上限检查之后结算，新截胡牌可保留至下轮）
      if (unlocked.includes('rec_snap')) {
        recurringTags.push('紫槽截胡');
        if (this.state.display.length > 0) {
          this._enqueueSnappingStep(p, 1, '休息紫槽【每轮免费截胡】', false);
        } else {
          p.hand.push(...this.drawFromDeck(1));
          this.log(`🃏 ${p.name}（休息紫槽截胡）收藏夹为空，改为从牌库抽 1 张牌。`);
        }
      }
      if (unlocked.includes('rec_enc_2')) {
        recurringTags.push('紫槽2格栏');
        this._enqueueFreeSize2EnclosureStep(p, '休息紫槽【每轮免费 2 格围栏】');
      }
      if (unlocked.includes('rec_pouch_appeal')) {
        recurringTags.push('紫槽育儿袋');
        this._triggerRecurringPouchStep(p, '休息紫槽【每轮育儿袋 +2 魅力】');
      }
    }

    // 3. 原版协会版图补满：从备用库将空缺的合作动物园与合作大学各补回 1 枚（若全场所有玩家均已拥有该项，或盒内 4 枚耗尽则不再补回）
    const refilledAlliances = this._replenishAssociationAlliancesOnBreak();

    // 4. 重置咖啡标记并记录休息艺术结算浮卡
    const terms = this.getPack().preset.terms;
    this.state.breakCounter = this.state.breakMax;
    const refillNote = refilledAlliances.length > 0
      ? ` · 补齐${refilledAlliances.length}项协会合作名额`
      : '';
    this._recordTurnSummary({
      kind: 'break',
      actor: null,
      title: `第 ${this.state.breaksCount} 次${terms.breakName}阶段结算`,
      subtitle: `全体${terms.association}员工归队${refillNote} · ${terms.folder}刷新 · 领取基础与场馆${terms.coin}`,
      visualType: 'coffee',
      visualIcon: 'coffee',
      playerIncomes: breakIncomes,
      deltas: []
    });
  }

  isAllianceExhaustedForAll(kind, id) {
    if (!this.state || !Array.isArray(this.state.players) || this.state.players.length === 0) {
      return false;
    }
    const listKey = kind === 'partner' ? 'partners' : 'universities';
    const ownedCount = this.state.players.filter(p => Array.isArray(p[listKey]) && p[listKey].includes(id)).length;
    return ownedCount >= this.state.players.length || ownedCount >= 4;
  }

  _replenishAssociationAlliancesOnBreak() {
    if (!this.state) return [];
    const pack = this.getPack();
    this.state.partnerTakenThisBreak = {};
    this.state.uniTakenThisBreak = {};
    if (!this.state.partnerPool) this.state.partnerPool = {};
    if (!this.state.uniPool) this.state.uniPool = {};

    const refilledNames = [];
    for (const [cid, cDef] of Object.entries(pack.continents)) {
      const exhausted = this.isAllianceExhaustedForAll('partner', cid);
      const nextVal = exhausted ? 0 : 1;
      if (nextVal === 1 && (this.state.partnerPool[cid] || 0) < 1) {
        refilledNames.push(cDef.name);
      }
      this.state.partnerPool[cid] = nextVal;
    }
    for (const u of pack.universities) {
      const exhausted = this.isAllianceExhaustedForAll('university', u.id);
      const nextVal = exhausted ? 0 : 1;
      if (nextVal === 1 && (this.state.uniPool[u.id] || 0) < 1) {
        refilledNames.push(u.name);
      }
      this.state.uniPool[u.id] = nextVal;
    }

    if (refilledNames.length > 0) {
      this.log(`🏛️ 协会版图休息补货：【${refilledNames.join('、')}】已重新补回各 1 个在场竞争名额！`, 'info');
    }
    return refilledNames;
  }

  calculateBreakIncome(player) {
    const appealIncome = getAppealIncome(player.appeal);
    const map = this.getMap(player);

    // 售货亭收益：每座售货亭周围相邻的每座【已入驻围栏 / 凉亭】+1（Map 7 全清冷饮摊额外 +1/亭）
    let kioskIncome = 0;
    const kioskBoost = (this.hasSponsorPassive(player, 'kiosk_boost') ? 1 : 0)
      + ((map.passiveId === 'ice_cream_parlors' && (player.iceCreamCount || 0) >= 3) ? 1 : 0);
    const kiosks = player.buildings.filter(b => b.type === 'kiosk');

    for (const k of kiosks) {
      const kCell = this.getMapCell(map, k.cells[0]);
      if (!kCell) continue;
      const nbs = this.getNeighbors(map, kCell);
      const countedBuildingIds = new Set();
      let adjCount = 0;

      for (const nb of nbs) {
        const bld = player.buildings.find(b => b.id !== k.id && b.cells.includes(nb.key));
        if (bld && !countedBuildingIds.has(bld.id)) {
          const isProductive =
            bld.type === 'pavilion' ||
            (bld.occupants && bld.occupants.length > 0);
          if (isProductive) {
            countedBuildingIds.add(bld.id);
            adjCount += 1;
          }
        }
      }
      kioskIncome += adjCount + (adjCount > 0 || (map.passiveId === 'ice_cream_parlors' && (player.iceCreamCount || 0) >= 3) ? kioskBoost : 0);
    }

    // Map 5 园区餐厅 / 三把扫帚酒馆：周围每有 1 格被建筑覆盖即产 +1 金币/加隆
    if (map.passiveId === 'park_restaurant') {
      for (const c of map.cells) {
        if (c.terrain === 'restaurant') {
          const coveredNbs = this.getNeighbors(map, c).filter(nb => player.occupiedHexKeys.has(nb.key)).length;
          kioskIncome += coveredNbs;
        }
      }
    }
    // Map 4 商业港口 / 对角巷商贸港：激活后每次休息固定提供 +2 贸易红利
    if (map.passiveId === 'commercial_harbor' && player.harborActivated) {
      kioskIncome += 2;
    }

    // 赞助商收入
    let sponsorIncome = 0;
    let rep = 0;
    let draw = 0;
    for (const sp of player.sponsors) {
      sponsorIncome += sp.incomeCoins || 0;
      rep += sp.incomeRep || 0;
      // 科学实验室 (science_lab) 改由 triggerBreak 统一触发手动二选一，避免旧存档双抽
      if (sp.passive !== 'science_lab') {
        draw += sp.incomeDraw || 0;
      }
      if (sp.passive === 'cable_car') {
        const rockOccupied = player.buildings.filter(b => b.occupants.length > 0 && b.rockAdj > 0).length;
        sponsorIncome += Math.max(0, rockOccupied - 1);
      }
      if (sp.passive === 'reef_income') {
        const reefCnt = this.countTag(player, 'reef');
        sponsorIncome += Math.max(0, reefCnt - (sp.incomeCoins || 0));
      }
    }

    // 玩家版图左侧紫色每轮休息持续收益（+5 金币）
    const boardIncome = (player.unlockedBonuses || []).includes('rec_coins_5') ? 5 : 0;

    return {
      appealIncome,
      kioskIncome,
      sponsorIncome,
      boardIncome,
      totalCoins: appealIncome + kioskIncome + sponsorIncome + boardIncome,
      rep,
      draw
    };
  }

  // --------------------------------------------------------------------------
  // 建造系统几何与合法性校验
  // --------------------------------------------------------------------------
  getFootprint(map, anchorKey, buildingType, shapeVariant = 0, rotation = 0) {
    const anchor = this.getMapCell(map, anchorKey);
    if (!anchor) return null;
    const shapes = this.getPack().buildingShapes;
    const variants = shapes[buildingType] || [[[0, 0]]];
    const shape = variants[shapeVariant % variants.length];

    const cells = [];
    for (const offset of shape) {
      const [rq, rr] = rotateAxial(offset, rotation);
      const target = this.getMapCellByAxial(map, anchor.q + rq, anchor.r + rr);
      if (!target) return null;
      cells.push(target);
    }
    return cells;
  }

  getBuildCost(player, size) {
    let raw = size * 2;
    if (this.hasSponsorPassive(player, 'build_discount_2')) {
      raw = Math.max(0, raw - 2);
    }
    return raw;
  }

  validateBuild(player, buildingType, anchorKey, shapeVariant = 0, rotation = 0, maxStrength = 5, options = {}) {
    const isFree = Boolean(options && options.isFree);
    const pack = this.getPack();
    const terms = pack.preset.terms;
    const cat = pack.buildingCatalog.find(b => b.type === buildingType);
    if (!cat) return { ok: false, reason: '未知建筑类型' };

    const upgraded = this.isActionUpgraded(player, 'build');
    const buildName = pack.actionDefs.build ? pack.actionDefs.build.name : '建造';
    if (cat.reqLvl2 && !upgraded) {
      return { ok: false, reason: `需要升级【${buildName} II】行动卡才能建造此特殊场馆` };
    }
    if (!isFree && cat.size > maxStrength) {
      return { ok: false, reason: `当前建造强度为 ${maxStrength}，不足以建造 ${cat.size} 格建筑` };
    }

    // 限建1座检查
    if (['petting_zoo', 'aviary', 'reptile_house', 'aquarium_small', 'aquarium_dome'].includes(buildingType)) {
      if (player.buildings.some(b => b.type === buildingType)) {
        return { ok: false, reason: `每座${terms.zoo}最多只能建造 1 座${cat.name}` };
      }
    }

    const rawCost = this.getBuildCost(player, cat.size);
    const cost = isFree ? 0 : rawCost;
    if (!isFree && player.coins < rawCost) {
      return { ok: false, reason: `${terms.coin}不足（需 ${rawCost}💰，当前 ${player.coins}💰）` };
    }

    const map = this.getMap(player);
    const cells = this.getFootprint(map, anchorKey, buildingType, shapeVariant, rotation);
    if (!cells) {
      return { ok: false, reason: `超出${terms.zoo}园区边界` };
    }

    for (const c of cells) {
      if (c.terrain !== 'grass') {
        return { ok: false, reason: '不可在岩石山峰、水域/熔岩或固定地标上建造' };
      }
      if (player.occupiedHexKeys.has(c.key)) {
        return { ok: false, reason: '该区域已有其它建筑' };
      }
      if (c.reqBuild2 && !upgraded) {
        return { ok: false, reason: `红色施工区需要升级【${buildName} II】后才可开发` };
      }
    }

    // 统计邻接水域/岩石格数（同时用于海洋水族馆水域邻接校验与预览提示）
    const adjWater = new Set();
    const adjRock = new Set();
    for (const c of cells) {
      for (const nb of this.getNeighbors(map, c)) {
        if (nb.terrain === 'water') adjWater.add(nb.key);
        if (nb.terrain === 'rock') adjRock.add(nb.key);
      }
    }
    if (cat.reqWaterAdj && cat.reqWaterAdj > 0 && adjWater.size < cat.reqWaterAdj) {
      return { ok: false, reason: `【${cat.name}】必须至少紧邻 ${cat.reqWaterAdj} 格水域地形 💧` };
    }

    // 首座建筑必须贴边，后续建筑必须紧邻已有建筑
    if (player.occupiedHexKeys.size === 0) {
      const touchesBorder = cells.some(c => this.isBorderCell(map, c));
      if (!touchesBorder) {
        return { ok: false, reason: '园区首座建筑必须紧贴园区边缘或自然山水地形建造' };
      }
    } else {
      const touchesExisting = cells.some(c =>
        this.getNeighbors(map, c).some(nb => player.occupiedHexKeys.has(nb.key))
      );
      if (!touchesExisting) {
        return { ok: false, reason: '新建筑必须与园区内已有建筑紧邻相接' };
      }
    }

    // 售货亭不可紧邻另一座售货亭
    if (buildingType === 'kiosk') {
      const c0 = cells[0];
      const existingKiosks = player.buildings.filter(b => b.type === 'kiosk');
      for (const ek of existingKiosks) {
        const ekCell = this.getMapCell(map, ek.cells[0]);
        if (ekCell && axialDistance(c0, ekCell) <= 1) {
          return { ok: false, reason: '售货亭之间不可直接紧邻，请保持至少 1 格间距' };
        }
      }
    }

    const bonuses = cells.map(c => c.bonus).filter(Boolean);
    return {
      ok: true,
      cells,
      cost,
      cat,
      bonuses,
      waterAdj: adjWater.size,
      rockAdj: adjRock.size
    };
  }

  placeBuilding(player, buildingType, anchorKey, shapeVariant = 0, rotation = 0, options = {}) {
    const isFree = Boolean(options && options.isFree);
    const map = this.getMap(player);
    const check = this.validateBuild(player, buildingType, anchorKey, shapeVariant, rotation, 99, { isFree });
    if (!check.ok) return check;

    const { cells, cost, cat } = check;
    if (!isFree && cost > 0) {
      player.coins -= cost;
    }

    // 统计该建筑相邻的水域格数、岩石格数与特殊地标邻接
    const adjWaterSet = new Set();
    const adjRockSet = new Set();
    let touchesTower = false;
    let touchesOutdoor = false;
    let touchesHarbor = false;
    let touchesInstitute = false;

    for (const c of cells) {
      player.occupiedHexKeys.add(c.key);
      for (const nb of this.getNeighbors(map, c)) {
        if (nb.terrain === 'water') adjWaterSet.add(nb.key);
        if (nb.terrain === 'rock') adjRockSet.add(nb.key);
        if (nb.terrain === 'tower') touchesTower = true;
        if (nb.terrain === 'outdoor') touchesOutdoor = true;
        if (nb.terrain === 'harbor') touchesHarbor = true;
        if (nb.terrain === 'institute') touchesInstitute = true;
      }
    }

    const pack = this.getPack();
    const terms = pack.preset.terms;
    const isWiz = pack.themeId === 'wizarding';
    const coinUnit = isWiz ? '加隆' : '💰';

    const building = {
      id: `bld_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      type: buildingType,
      name: cat.name,
      size: cat.size,
      capacity: cat.capacity,
      usedSlots: 0,
      cells: cells.map(c => c.key),
      occupants: [],
      waterAdj: adjWaterSet.size,
      rockAdj: adjRockSet.size,
      touchesTower,
      touchesOutdoor
    };
    player.buildings.push(building);
    this.onSound('build');
    if (isFree) {
      this.log(`🏗️ ${player.name} 免费建造了【${cat.name}】`, 'highlight');
    } else {
      this.log(`🏗️ ${player.name} 花费 ${cost} ${coinUnit} 建造了【${cat.name}】`);
    }

    if (buildingType === 'pavilion') {
      this.gainAppeal(player, 1, `建成${cat.name}`);
    }

    if (adjWaterSet.size > 0 && cat.capacity > 0 && map.passiveId === 'coral_cove') {
      this.gainAppeal(player, 1, '珊瑚礁环礁邻水加成');
    }

    if (map.passiveId === 'lagoon' && (buildingType === 'aquarium_small' || buildingType === 'aquarium_dome')) {
      this.gainReputation(player, 1, '泻湖水族馆落成加成');
    }

    if (touchesHarbor && map.passiveId === 'commercial_harbor' && !player.harborActivated) {
      player.harborActivated = true;
      player.coins += 3;
      this.log(`⚓ ${player.name} 连通${isWiz ? '对角巷商贸港' : '商业港口'}：立即获 +3 ${coinUnit} 商港首航红利，此后每次休息 +2 ${coinUnit}！`, 'highlight');
    }

    if (touchesInstitute && map.passiveId === 'research_institute' && !player.instituteActivated) {
      player.instituteActivated = true;
      this.log(`🔬 ${player.name} 连通${isWiz ? '神秘事务司研究所' : '自然研究所'}：此后打出${terms.animalUnit}牌可自动无视 1 项前置条件！`, 'highlight');
    }

    // 结算覆盖格子的印刷奖励
    for (const c of cells) {
      if (c.bonus) {
        this._grantHexPlacementBonus(player, c.bonus);
        if (map.passiveId === 'park_resort') {
          this.gainAppeal(player, 1, isWiz ? '伸展皮箱奖励格加成' : '皇家林苑奖励格开发加成');
        }
      }
    }

    // Map 13 蓝图规划园 / 活点地图：检查是否完整填满任一规划区
    if (map.passiveId === 'drawing_board') {
      const zoneNames = isWiz
        ? { sector_a: '西翼密道区', sector_b: '中央礼堂区', sector_c: '东翼塔楼区' }
        : { sector_a: '西规划区', sector_b: '中规划区', sector_c: '东规划区' };
      player.mapZonesClaimed = player.mapZonesClaimed || [];
      for (const zId of ['sector_a', 'sector_b', 'sector_c']) {
        if (player.mapZonesClaimed.includes(zId)) continue;
        const zCells = map.cells.filter(x => x.zone === zId && x.terrain === 'grass');
        if (zCells.length > 0 && zCells.every(x => player.occupiedHexKeys.has(x.key))) {
          player.mapZonesClaimed.push(zId);
          player.coins += 4;
          this.gainConservation(player, 1, `完成${zoneNames[zId]}`);
          this.log(`📐 ${player.name} 完整填满【${zoneNames[zId]}】，获赠 +1 ${terms.conservation} 与 +4 ${coinUnit}！`, 'highlight');
        }
      }
    }

    // 官方满图闭环奖励：完全覆盖全图所有可建格，立即 +7 魅力/奇观！
    if (!player.fullMapAwarded) {
      const buildable = map.cells.filter(c => c.terrain === 'grass');
      if (buildable.length > 0 && buildable.every(c => player.occupiedHexKeys.has(c.key))) {
        player.fullMapAwarded = true;
        this.gainAppeal(player, 7, `完整铺满${terms.zoo}全图`);
        this.log(`🏆 ${player.name} 达成满图闭环壮举，立即获赠 +7 ${terms.appeal}！`, 'highlight');
      }
    }

    // 若 UI 建造 II 直接分步调用 placeBuilding（未走 executeBuildAction），记录其初始锁定强度供收尾联动
    if (!isFree && !this._inExecuteBuild && (!this._pendingDirectBuild || this._pendingDirectBuild.playerId !== player.id)) {
      this._pendingDirectBuild = {
        playerId: player.id,
        effectiveStrength: Math.max(1, this.getActionStrength(player, 'build', 0))
      };
    }

    return { ok: true, building };
  }

  getHexBonusLabel(bonusId) {
    const pack = this.getPack();
    const terms = pack.preset.terms;
    const isWiz = pack.themeId === 'wizarding';
    const coinUnit = isWiz ? '加隆' : '金币';
    switch (bonusId) {
      case 'coin5': return `+5 ${coinUnit}`;
      case 'coin2': return `+2 ${coinUnit}`;
      case 'rep1': return `+1 ${terms.reputation}`;
      case 'xtoken': return `+1 ${terms.xtoken}`;
      case 'card1': return isWiz ? '抽 1 张典籍牌' : '抽 1 张牌';
      case 'clever': return isWiz ? '灵动滑移' : '机敏滑移';
      case 'appeal2': return `+2 ${terms.appeal}`;
      case 'dig': return isWiz ? '寻踪收容' : '救助站挖掘';
      case 'hollywood': return isWiz ? '魔法部勋章检索' : '星光检索';
      case 'icecream': return isWiz ? '蜂蜜公爵摊位 (+2 加隆)' : '冷饮摊位 (+2 金币)';
      case 'ai_core': return isWiz ? `魔导核心 (+1 ${terms.xtoken}/+2 ${terms.appeal})` : `智械核心 (+1 ${terms.xtoken}/+2 ${terms.appeal})`;
      case 'cave': return isWiz ? '藏宝窟 (手牌上限+1/+2 加隆)' : '奇岩溶洞 (手牌上限+1/+2 金币)';
      default: return bonusId ? String(bonusId) : '';
    }
  }

  _grantHexPlacementBonus(player, bonus) {
    const pack = this.getPack();
    const terms = pack.preset.terms;
    const isWiz = pack.themeId === 'wizarding';
    const coinUnit = isWiz ? '加隆' : '💰';

    switch (bonus) {
      case 'coin5':
        player.coins += 5;
        this.log(`💰 ${player.name} 覆盖版图奖励格，获得 +5 ${coinUnit}！`);
        break;
      case 'coin2':
        player.coins += 2;
        this.log(`💧 ${player.name} 覆盖湖岸返现格，获得 +2 ${coinUnit}！`);
        break;
      case 'rep1':
        this.gainReputation(player, 1, `覆盖版图${terms.reputation}格`);
        break;
      case 'xtoken':
        player.xTokens += 1;
        this.log(`✖️ ${player.name} 覆盖版图奖励格，获得 +1 ${terms.xtoken}！`);
        break;
      case 'card1':
        player.hand.push(...this.drawFromDeck(1));
        this.log(`🃏 ${player.name} 覆盖版图奖励格，抽取 1 张${isWiz ? '典籍牌' : '手牌'}！`);
        break;
      case 'clever':
        this._triggerClever(player, `覆盖版图${isWiz ? '灵动' : '机敏'}奖励格`);
        break;
      case 'appeal2':
        this.gainAppeal(player, 2, `覆盖版图${terms.appeal}格`);
        break;
      case 'dig': {
        player.rescuedCards = player.rescuedCards || [];
        const dispAnimals = this.state.display.filter(c => c && c.type === 'animal');
        if (player.isAI) {
          if (dispAnimals.length > 0) {
            const sorted = [...dispAnimals].sort((a, b) => this._scoreCardForAI(b) - this._scoreCardForAI(a));
            const best = sorted[0];
            const dIdx = this.state.display.findIndex(c => c.id === best.id);
            if (dIdx >= 0) {
              const [rescued] = this.state.display.splice(dIdx, 1);
              this._onDisplayCardTaken(rescued, player);
              player.rescuedCards.push(rescued);
              const next = this.drawFromDeck(1)[0];
              if (next) this._pushToDisplay(next, true);
              this.log(`🏕️ ${player.name} 触发${isWiz ? '寻踪收容' : '救助站挖掘'}：从收藏夹收容【${rescued.name}】入档，永久保留其全部标识！`, 'highlight');
            }
          } else {
            const idx = this.state.deck.findIndex(c => c && c.type === 'animal');
            if (idx >= 0) {
              const [rescued] = this.state.deck.splice(idx, 1);
              player.rescuedCards.push(rescued);
              this.log(`🏕️ ${player.name} 触发${isWiz ? '寻踪收容' : '救助站挖掘'}：收容【${rescued.name}】入档，永久保留其全部标识！`, 'highlight');
            } else {
              player.coins += 3;
              this.log(`🏕️ ${player.name} 触发挖掘补给 +3 ${coinUnit}！`);
            }
          }
        } else if (dispAnimals.length > 0) {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('rescue_dig'),
            playerId: player.id,
            type: 'pick_pool_cards',
            subKind: 'rescue_station_dig',
            source: 'display',
            pickCount: 1,
            allowSkip: false,
            candidates: dispAnimals.map(c => ({ ...c })),
            title: `🏕️ ${isWiz ? '寻踪收容' : '救助站挖掘'}：从收藏夹自选 1 只动物收容入档`,
            subtitle: '该卡直接归档至救助区并永久提供全部标识（不占围栏）',
            ctaLabel: '收容该动物入档'
          });
        } else {
          const deckAnimals = [];
          for (let i = 0; i < this.state.deck.length && deckAnimals.length < 3; ) {
            if (this.state.deck[i] && this.state.deck[i].type === 'animal') {
              deckAnimals.push(this.state.deck.splice(i, 1)[0]);
            } else {
              i++;
            }
          }
          if (deckAnimals.length > 0) {
            this.state.pendingQueue.push({
              id: this._nextDecisionId('rescue_dig'),
              playerId: player.id,
              type: 'pick_pool_cards',
              subKind: 'rescue_station_dig',
              source: 'deck',
              pickCount: 1,
              allowSkip: false,
              candidates: deckAnimals,
              title: `🏕️ ${isWiz ? '寻踪收容' : '救助站挖掘'}：从牌库检索的动物中自选 1 只收容入档`,
              subtitle: '选中后永久提供其全部标识（其余未选动物洗回牌库）',
              ctaLabel: '收容该动物入档'
            });
          } else {
            player.coins += 3;
            this.log(`🏕️ ${player.name} 触发挖掘补给 +3 ${coinUnit}！`);
          }
        }
        break;
      }
      case 'hollywood': {
        player.hollywoodCount = (player.hollywoodCount || 0) + 1;
        const deckSponsors = [];
        for (let i = 0; i < this.state.deck.length && deckSponsors.length < 3; ) {
          if (this.state.deck[i] && this.state.deck[i].type === 'sponsor') {
            deckSponsors.push(this.state.deck.splice(i, 1)[0]);
          } else {
            i++;
          }
        }
        if (deckSponsors.length === 0) {
          player.hand.push(...this.drawFromDeck(1));
        } else if (player.isAI || deckSponsors.length === 1) {
          deckSponsors.sort((a, b) => this._scoreCardForAI(b) - this._scoreCardForAI(a));
          const chosen = deckSponsors[0];
          const rest = deckSponsors.slice(1);
          player.hand.push(chosen);
          if (rest.length > 0) {
            this.state.deck.push(...rest);
            this.state.deck = shuffle(this.state.deck);
          }
          this.log(`⭐ ${player.name} 覆盖${isWiz ? '魔法部勋章格' : '星光 [H] 格'}，检索【${chosen.name}】加入手牌（${player.hollywoodCount}/3）！`, 'highlight');
        } else {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('hollywood_sp'),
            playerId: player.id,
            type: 'pick_pool_cards',
            subKind: 'hollywood_sponsor_pick',
            pickCount: 1,
            allowSkip: false,
            candidates: deckSponsors,
            title: `⭐ ${isWiz ? '魔法部勋章检索' : '好莱坞星光检索'}（${player.hollywoodCount}/3）：从 ${deckSponsors.length} 张${isWiz ? '支援机构' : '赞助商'}中自选 1 张加入手牌`,
            subtitle: '其余未选卡牌将洗回主牌库',
            ctaLabel: '收入手牌'
          });
        }
        if (player.hollywoodCount === 3) {
          this.log(`🌟 ${player.name} 集齐 3 处高地星标：此后所有${isWiz ? '支援机构' : '赞助商'}等级需求永久 -1！`, 'highlight');
        }
        break;
      }
      case 'icecream': {
        player.iceCreamCount = (player.iceCreamCount || 0) + 1;
        player.coins += 2;
        this.log(`🍦 ${player.name} 覆盖${isWiz ? '蜂蜜公爵糖果摊' : '冷饮摊位'} +2 ${coinUnit}（${player.iceCreamCount}/3）！`);
        if (player.iceCreamCount === 3) {
          this.log(`🎉 ${player.name} 全清 3 处摊位：此后每次休息每座${isWiz ? '霍格莫德小摊' : '售货亭'}额外 +1 ${coinUnit}！`, 'highlight');
        }
        break;
      }
      case 'ai_core': {
        player.xTokens += 1;
        this.gainAppeal(player, 2, isWiz ? '激活魔导核' : '激活智械核心');
        this.log(`⚡ ${player.name} 激活${isWiz ? '魔导核心' : '智械核心'}：+1 ${terms.xtoken}、+2 ${terms.appeal}！`, 'highlight');
        break;
      }
      case 'cave': {
        player.handLimit += 1;
        player.coins += 2;
        this.log(`🪨 ${player.name} 开发${isWiz ? '古灵阁藏宝窟' : '奇岩溶洞'}：手牌上限永久 +1（当前 ${player.handLimit}），获 +2 ${coinUnit}！`, 'highlight');
        break;
      }
      default:
        break;
    }
  }

  // --------------------------------------------------------------------------
  // 动物入驻校验与结算
  // --------------------------------------------------------------------------
  getAnimalCost(player, card, displaySlotIndex = null) {
    let cost = card.cost;
    if (card.continent && player.partners.includes(card.continent)) {
      cost -= 3;
    }
    if (this.hasSponsorPassive(player, 'vet_discount_2')) {
      cost -= 2;
    }
    if (displaySlotIndex !== null) {
      // 从展示区直接打出额外支付展位费 (槽位1~6 -> 0,1,1,2,2,3)
      cost += Math.floor(displaySlotIndex / 2);
    }
    return Math.max(0, cost);
  }

  getEligibleEnclosures(player, card) {
    const out = [];
    const hasExtensionCharm = this.hasSponsorPassive(player, 'extension_charm');
    for (const b of player.buildings) {
      if (card.reqPettingZoo) {
        if (b.type === 'petting_zoo' && b.occupants.length < 3) {
          out.push(b);
        }
        continue;
      }

      // 普通标准围栏 (支持无痕伸展咒 +1 容量、Map 2 户外区邻接 +2 容量、鸟蛇自由伸缩 >=2 格、食草群居 flock 0占地合住)
      if (b.type.startsWith('enc_')) {
        const outdoorBonus = (b.touchesOutdoor && this.getMap(player).passiveId === 'outdoor_areas') ? 2 : 0;
        const effectiveSize = b.size + (hasExtensionCharm ? 1 : 0) + outdoorBonus;
        const sizeOk = card.occamyFlex ? (effectiveSize >= 2) : (effectiveSize >= card.size);
        const canFlockCoexist = Boolean(
          card.flock === true &&
          card.category === 'herbivore' &&
          b.occupants.length > 0 &&
          b.occupants.some(o => o.category === 'herbivore')
        );
        if (
          (b.occupants.length === 0 || canFlockCoexist) &&
          sizeOk &&
          b.waterAdj >= (card.water || 0) &&
          b.rockAdj >= (card.rock || 0)
        ) {
          out.push(b);
        }
      } else if ((b.type === 'aquarium_small' || b.type === 'aquarium_dome') && card.seaSlots) {
        // 海洋水族馆：自带水域生态，按剩余海水舱位容纳多只海洋/珊瑚礁生物
        const cap = b.capacity || (b.type === 'aquarium_dome' ? 5 : 2);
        const freeSlots = cap - (b.usedSlots || 0);
        if (
          freeSlots >= card.seaSlots &&
          b.rockAdj >= (card.rock || 0)
        ) {
          out.push(b);
        }
      } else if (b.type === 'aviary' && card.aviarySlots) {
        const freeSlots = (b.capacity || 5) - (b.usedSlots || 0);
        if (
          freeSlots >= card.aviarySlots &&
          b.waterAdj >= (card.water || 0) &&
          b.rockAdj >= (card.rock || 0)
        ) {
          out.push(b);
        }
      } else if (b.type === 'reptile_house' && card.reptileSlots) {
        const freeSlots = (b.capacity || 5) - (b.usedSlots || 0);
        if (
          freeSlots >= card.reptileSlots &&
          b.waterAdj >= (card.water || 0) &&
          b.rockAdj >= (card.rock || 0)
        ) {
          out.push(b);
        }
      }
    }

    // 优先使用群居合住围栏 (0占地) -> 特殊场馆（水族馆/鸟舍/爬行馆）-> 最小刚好够用的空围栏
    const specialTypes = new Set(['aquarium_small', 'aquarium_dome', 'aviary', 'reptile_house']);
    out.sort((a, b) => {
      const aFlock = (card.flock && a.type.startsWith('enc_') && a.occupants.length > 0) ? 0 : 1;
      const bFlock = (card.flock && b.type.startsWith('enc_') && b.occupants.length > 0) ? 0 : 1;
      if (aFlock !== bFlock) return aFlock - bFlock;
      const aSpec = specialTypes.has(a.type) ? 0 : 1;
      const bSpec = specialTypes.has(b.type) ? 0 : 1;
      if (aSpec !== bSpec) return aSpec - bSpec;
      return a.size - b.size;
    });
    return out;
  }

  canPlayAnimal(player, card, displaySlotIndex = null) {
    const pack = this.getPack();
    const terms = pack.preset.terms;
    const aniActName = (pack.actionDefs.animals || { name: '动物' }).name;
    if (card.type !== 'animal') return { ok: false, reason: `不是${terms.animalUnit}卡` };

    if (displaySlotIndex !== null) {
      if (!this.isActionUpgraded(player, 'animals')) {
        return { ok: false, reason: `需升级【${aniActName} II】才可直接从${terms.folder}打出` };
      }
      const reach = getReputationReach(player.reputation);
      if (displaySlotIndex + 1 > reach) {
        return { ok: false, reason: `${terms.reputation}不足以触及${terms.folder} ${displaySlotIndex + 1} 号位` };
      }
    }

    // Map 6 自然研究所 / 神秘事务司：连通后打出动物可自动无视 1 项前置条件（动物II / 合作园 / 1 枚前置标识）
    let ignoreBudget = (player.instituteActivated && this.getMap(player).passiveId === 'research_institute') ? 1 : 0;

    if (card.reqAnimLvl2 && !this.isActionUpgraded(player, 'animals')) {
      if (ignoreBudget > 0) {
        ignoreBudget--;
      } else {
        return { ok: false, reason: `需要升级【${aniActName} II】行动卡` };
      }
    }

    if (card.reqPartner && !player.partners.includes(card.reqPartner)) {
      if (ignoreBudget > 0) {
        ignoreBudget--;
      } else {
        const pName = (pack.continents[card.reqPartner] || { name: card.reqPartner }).name;
        return { ok: false, reason: `需要拥有【${pName}】${terms.partners}` };
      }
    }

    if (card.prereqTags && card.prereqTags.length > 0) {
      const needed = {};
      card.prereqTags.forEach(t => { needed[t] = (needed[t] || 0) + 1; });
      for (const [tag, reqCnt] of Object.entries(needed)) {
        const have = this.countTag(player, tag);
        if (have < reqCnt) {
          const deficit = reqCnt - have;
          if (ignoreBudget >= deficit) {
            ignoreBudget -= deficit;
          } else {
            const tName = (pack.categories[tag] || pack.continents[tag] || { name: tag }).name;
            return { ok: false, reason: `前置标识不足：需要 ${reqCnt} 个【${tName}】（当前 ${have}）` };
          }
        }
      }
    }

    const cost = this.getAnimalCost(player, card, displaySlotIndex);
    if (player.coins < cost) {
      return { ok: false, reason: `${terms.coin}不足（需要 ${cost}💰，当前 ${player.coins}💰）` };
    }

    const enclosures = this.getEligibleEnclosures(player, card);
    if (enclosures.length === 0) {
      if (card.reqPettingZoo) {
        const petBld = pack.buildingCatalog.find(b => b.type === 'petting_zoo');
        return { ok: false, reason: `需要有空余位置的【${petBld ? petBld.name : '爱宠动物园'}】` };
      }
      const wr = [];
      if (card.water) wr.push(`${card.water}格水邻接`);
      if (card.rock) wr.push(`${card.rock}格岩石邻接`);
      const seaHint = card.seaSlots ? ` 或有 ≥${card.seaSlots} 空舱的水族馆` : '';
      return {
        ok: false,
        reason: `缺少可用空围栏（需尺寸 ≥ ${card.occamyFlex ? 2 : card.size}${wr.length ? ' 且满足 ' + wr.join('/') : ''}${seaHint}）`
      };
    }

    return { ok: true, cost, enclosures };
  }

  // 计算单只动物在指定建筑中消耗的舱位数与该建筑在批次模拟中的剩余容量
  _getBuildingSlotUsage(bld, card, simUsedSingleIds, simMultiUsed) {
    if (bld.type.startsWith('enc_')) {
      if (
        card.flock === true &&
        card.category === 'herbivore' &&
        bld.occupants.length > 0 &&
        bld.occupants.some(o => o.category === 'herbivore')
      ) {
        return { need: 0, free: 1, isSingle: false };
      }
      const free = (bld.occupants.length === 0 && !simUsedSingleIds.has(bld.id)) ? 1 : 0;
      return { need: 1, free, isSingle: true };
    }
    if (bld.type === 'petting_zoo') {
      const used = bld.occupants.length + (simMultiUsed.get(bld.id) || 0);
      return { need: 1, free: 3 - used, isSingle: false };
    }
    if (bld.type === 'aviary') {
      const used = (bld.usedSlots || 0) + (simMultiUsed.get(bld.id) || 0);
      return { need: card.aviarySlots || 1, free: (bld.capacity || 5) - used, isSingle: false };
    }
    if (bld.type === 'reptile_house') {
      const used = (bld.usedSlots || 0) + (simMultiUsed.get(bld.id) || 0);
      return { need: card.reptileSlots || 1, free: (bld.capacity || 5) - used, isSingle: false };
    }
    if (bld.type === 'aquarium_small' || bld.type === 'aquarium_dome') {
      const cap = bld.capacity || (bld.type === 'aquarium_dome' ? 5 : 2);
      const used = (bld.usedSlots || 0) + (simMultiUsed.get(bld.id) || 0);
      return { need: card.seaSlots || 1, free: cap - used, isSingle: false };
    }
    return { need: 1, free: 0, isSingle: true };
  }

  // 整批动物行动只读原子前置校验：确保 0 扣费、0 移牌、0 落子、0 泄露 pendingQueue
  validateAnimalsBatch(player, plays = []) {
    const pack = this.getPack();
    const terms = pack.preset.terms;
    if (!Array.isArray(plays) || plays.length === 0) {
      return { ok: false, reason: `未选择要打出的${terms.animalUnit}` };
    }

    const seenCardIds = new Set();
    const seenDisplaySlots = new Set();
    const simUsedSingleIds = new Set();
    const simMultiUsed = new Map();
    let totalCost = 0;

    for (const item of plays) {
      if (!item) return { ok: false, reason: `存在无效的${terms.animalUnit}出牌项` };
      const fromIdx = item.fromDisplayIndex ?? null;
      let card = null;
      if (fromIdx !== null) {
        if (seenDisplaySlots.has(fromIdx)) {
          return { ok: false, reason: `不能在同一回合重复选择展示区 #${fromIdx + 1} 号位` };
        }
        card = this.state.display[fromIdx];
        if (!card || (item.cardId && card.id !== item.cardId)) {
          return { ok: false, reason: `展示区 #${fromIdx + 1} 号位未找到对应${terms.animalUnit}牌` };
        }
        seenDisplaySlots.add(fromIdx);
      } else {
        card = player.hand.find(c => c.id === item.cardId);
        if (!card) return { ok: false, reason: `手牌中未找到对应${terms.animalUnit}牌` };
      }

      if (seenCardIds.has(card.id)) {
        return { ok: false, reason: `不能在同一回合重复打出【${card.name}】` };
      }
      seenCardIds.add(card.id);

      const check = this.canPlayAnimal(player, card, fromIdx);
      if (!check.ok) {
        return { ok: false, reason: `无法引进【${card.name}】：${check.reason}` };
      }

      totalCost += check.cost;

      // 校验围栏/多舱位特殊场馆在本批次内的累计容量（单容量围栏最多容纳 1 只）
      let chosenEnc = null;
      if (item.enclosureId) {
        const reqEnc = check.enclosures.find(e => e.id === item.enclosureId);
        if (!reqEnc) {
          return { ok: false, reason: `所选围栏不满足【${card.name}】的入驻条件` };
        }
        const usage = this._getBuildingSlotUsage(reqEnc, card, simUsedSingleIds, simMultiUsed);
        if (usage.free < usage.need) {
          return { ok: false, reason: `【${reqEnc.name}】容量不足，无法同时容纳【${card.name}】` };
        }
        chosenEnc = reqEnc;
      } else {
        chosenEnc = check.enclosures.find(e => {
          const usage = this._getBuildingSlotUsage(e, card, simUsedSingleIds, simMultiUsed);
          return usage.free >= usage.need;
        });
        if (!chosenEnc) {
          return { ok: false, reason: `空围栏或场馆容量不足，无法同时引进【${card.name}】` };
        }
      }

      const finalUsage = this._getBuildingSlotUsage(chosenEnc, card, simUsedSingleIds, simMultiUsed);
      if (finalUsage.isSingle) {
        simUsedSingleIds.add(chosenEnc.id);
      } else {
        simMultiUsed.set(chosenEnc.id, (simMultiUsed.get(chosenEnc.id) || 0) + finalUsage.need);
      }
    }

    if (totalCost > player.coins) {
      return {
        ok: false,
        reason: `${terms.coin}不足以同时引进这 ${plays.length} 只${terms.animalUnit}（共需 ${totalCost}💰，当前 ${player.coins}💰）`
      };
    }

    return { ok: true, totalCost };
  }

  playAnimal(player, cardId, enclosureId = null, fromDisplayIndex = null) {
    let card = null;
    let liveDisplayIdx = fromDisplayIndex;
    if (fromDisplayIndex !== null) {
      card = this.state.display[fromDisplayIndex];
      if ((!card || (cardId && card.id !== cardId)) && cardId) {
        liveDisplayIdx = this.state.display.findIndex(c => c.id === cardId);
        card = liveDisplayIdx >= 0 ? this.state.display[liveDisplayIdx] : null;
      }
    } else {
      card = player.hand.find(c => c.id === cardId);
    }
    if (!card) return { ok: false, reason: '未找到该动物牌' };

    const check = this.canPlayAnimal(player, card, fromDisplayIndex);
    if (!check.ok) return check;

    const targetEnc =
      (enclosureId && check.enclosures.find(e => e.id === enclosureId)) ||
      check.enclosures[0];

    // 扣款并移除卡牌
    player.coins -= check.cost;
    if (fromDisplayIndex !== null) {
      if (liveDisplayIdx >= 0 && liveDisplayIdx < this.state.display.length) {
        this.state.display.splice(liveDisplayIdx, 1);
      }
      this._onDisplayCardTaken(card, player);
      const refill = this.drawFromDeck(1)[0];
      if (refill) this._pushToDisplay(refill, true);
    } else {
      const idx = player.hand.findIndex(c => c.id === card.id);
      if (idx >= 0) player.hand.splice(idx, 1);
    }

    // 放入围栏 / 特殊场馆
    targetEnc.occupants.push(card);
    if (targetEnc.type === 'aviary') {
      targetEnc.usedSlots = (targetEnc.usedSlots || 0) + (card.aviarySlots || 1);
    } else if (targetEnc.type === 'reptile_house') {
      targetEnc.usedSlots = (targetEnc.usedSlots || 0) + (card.reptileSlots || 1);
    } else if (targetEnc.type === 'aquarium_small' || targetEnc.type === 'aquarium_dome') {
      targetEnc.usedSlots = (targetEnc.usedSlots || 0) + (card.seaSlots || 1);
    }
    player.zooAnimals.push(card);
    this.onSound('animal');

    this.log(`🐾 ${player.name} 花费 ${check.cost}💰 引进【${card.name}】入驻 ${targetEnc.name}！`, 'highlight');

    // 基础数值奖励
    if (card.appeal) this.gainAppeal(player, card.appeal, `引进${card.name}`);
    if (card.conservation) this.gainConservation(player, card.conservation, `引进${card.name}`);
    if (card.rep) this.gainReputation(player, card.rep, `引进${card.name}`);

    // 官方地图入驻被动联动 (Map 1 瞭望塔 / Map 9 地理分区 / Map 14 泻湖)
    const activeMap = this.getMap(player);
    const activePack = this.getPack();
    const isWizMode = activePack.themeId === 'wizarding';
    const coinLbl = isWizMode ? '加隆' : '💰';
    if (activeMap.passiveId === 'observation_tower' && targetEnc.type.startsWith('enc_') && targetEnc.touchesTower) {
      this.gainAppeal(player, 2, isWizMode ? '紧邻天文塔入驻奇兽加成' : '紧邻瞭望塔入驻动物加成');
    }
    if (activeMap.passiveId === 'lagoon' && (targetEnc.waterAdj || 0) > 0) {
      player.coins += 2;
      this.log(`🌊 ${player.name} 紧邻泻湖入驻【${card.name}】，获赠 +2 ${coinLbl}！`);
    }
    if (activeMap.passiveId === 'geographical_zoo' && card.continent) {
      player.mapZonesClaimed = player.mapZonesClaimed || [];
      const bldZones = new Set(
        targetEnc.cells.map(k => this.getMapCell(activeMap, k)).filter(Boolean).map(c => c.zone).filter(Boolean)
      );
      if (bldZones.has(card.continent) && !player.mapZonesClaimed.includes(card.continent)) {
        player.mapZonesClaimed.push(card.continent);
        player.coins += 3;
        this.gainReputation(player, 1, `激活分区【${(activePack.continents[card.continent] || { name: card.continent }).name}】`);
        this.log(`🗺️ ${player.name} 完成地理分区【${(activePack.continents[card.continent] || { name: card.continent }).name}】入驻（${player.mapZonesClaimed.length}/5）：+3 ${coinLbl}、+1 ${activePack.preset.terms.reputation}！`, 'highlight');
        if (player.mapZonesClaimed.length >= 5) {
          this.gainConservation(player, 1, '集齐全部五大分区');
          this.log(`🏆 ${player.name} 集齐全部五大分区，获赠 +1 ${activePack.preset.terms.conservation}！`, 'highlight');
        }
      }
    }

    // 赞助商联动被动
    this._triggerSponsorAnimalPassives(player, card);

    // 珊瑚礁共振联动 (Marine Worlds: 每次打出珊瑚礁生物，全园所有珊瑚礁引擎连锁触发！)
    if (card.reef) {
      this._triggerReefDwellers(player, card);
    }

    // 动物专属技能
    if (card.ability) {
      this._resolveAnimalAbility(player, card);
    }

    return { ok: true, card, enclosure: targetEnc };
  }

  _triggerReefDwellers(player, triggeringCard) {
    const reefCards = player.zooAnimals.filter(a => a.reef && a.reefEffect);
    if (reefCards.length === 0) return;
    let totalAppeal = 0;
    let totalCoins = 0;
    let totalDraw = 0;
    for (const rc of reefCards) {
      const ef = rc.reefEffect;
      if (ef.type === 'appeal') totalAppeal += ef.val || 1;
      else if (ef.type === 'coins' || ef.type === 'xtoken_or_coin') totalCoins += ef.val || 2;
      else if (ef.type === 'draw') totalDraw += ef.val || 1;
    }
    if (totalAppeal > 0) this.gainAppeal(player, totalAppeal, `珊瑚礁共振(${reefCards.length}株)`);
    if (totalCoins > 0) player.coins += totalCoins;
    if (totalDraw > 0) player.hand.push(...this.drawFromDeck(totalDraw));
    const parts = [];
    if (totalAppeal > 0) parts.push(`+${totalAppeal}🎟️`);
    if (totalCoins > 0) parts.push(`+${totalCoins}💰`);
    if (totalDraw > 0) parts.push(`抽${totalDraw}牌`);
    this.log(`🪸 ${player.name} 触发【${triggeringCard.name}】珊瑚礁共振（园内 ${reefCards.length} 只联动）：${parts.join('、')}！`, 'highlight');
  }

  _triggerSponsorAnimalPassives(player, card) {
    if ((card.size || 0) >= 4 && this.hasSponsorPassive(player, 'large_animal_appeal')) {
      this.gainAppeal(player, 2, '大型生物专题加成');
    }
    if ((card.water || 0) > 0 && this.hasSponsorPassive(player, 'water_bonus')) {
      this.gainAppeal(player, 2, '水系生态联动');
      player.coins += 2;
    }
    if (
      (card.category === 'sea' || (card.extraTags && card.extraTags.includes('sea'))) &&
      this.hasSponsorPassive(player, 'sea_research_boost')
    ) {
      player.coins += 2;
      this.gainAppeal(player, 1, '深海科考船联动');
    }
    if (
      (card.category === 'bird' || card.category === 'predator' || (card.extraTags && card.extraTags.includes('predator'))) &&
      this.hasSponsorPassive(player, 'bird_predator_coins')
    ) {
      player.coins += 3;
      this.log(`💰 ${player.name} 触发猛禽繁育基金补贴 +3 💰！`);
    }
    if (card.category === 'primate' && this.hasSponsorPassive(player, 'primate_boost')) {
      this.gainReputation(player, 1, '灵长类行为研究所');
      this.gainAppeal(player, 1, '灵长类行为研究所');
    }
    if (card.category === 'reptile' && this.hasSponsorPassive(player, 'reptile_boost')) {
      this.gainAppeal(player, 2, '爬虫生态温箱');
    }
    if ((card.size || 0) <= 2 && this.hasSponsorPassive(player, 'small_animal_boost')) {
      this.gainAppeal(player, 1, '幼崽/小型物种繁育联动');
      player.coins += 2;
    }
    if (card.category === 'bear' && this.hasSponsorPassive(player, 'bear_boost')) {
      this.gainAppeal(player, 2, '熊科/重甲生态联动');
      player.coins += 2;
    }
  }

  _resolveAnimalAbility(player, card) {
    const ab = card.ability;
    switch (ab.id) {
      case 'clever':
        this._triggerClever(player, `${card.name}【${ab.title}】`);
        break;
      case 'sprint': {
        const drawn = this.drawFromDeck(ab.val || 2);
        if (drawn.length > 0) {
          if (player.isAI || drawn.length === 1) {
            player.hand.push(drawn[0]);
            this.state.discardPile.push(...drawn.slice(1));
            this.log(`⚡ ${player.name} 触发【${ab.title}】，抽取并保留了 1 张新牌。`);
          } else {
            this.state.pendingQueue.push({
              id: this._nextDecisionId('ab_pick'),
              playerId: player.id,
              type: 'pick_drawn_cards',
              candidates: drawn,
              keepCount: 1,
              title: `⚡ ${card.name}【${ab.title}】：请从抽出的 ${drawn.length} 张牌中选择 1 张加入手牌`
            });
          }
        }
        break;
      }
      case 'predator': {
        const drawn = this.drawFromDeck(ab.val || 3);
        const animals = drawn.filter(c => c.type === 'animal');
        const others = drawn.filter(c => c.type !== 'animal');
        this.state.discardPile.push(...others);
        if (animals.length === 0) {
          this.log(`🦁 ${player.name} 触发【${ab.title}】，翻开 ${drawn.length} 张牌但未发现动物牌。`);
        } else if (player.isAI) {
          animals.sort((a, b) => this._scoreCardForAI(b) - this._scoreCardForAI(a));
          player.hand.push(animals[0]);
          this.state.discardPile.push(...animals.slice(1));
          this.log(`🦁 ${player.name} 触发【${ab.title}】，捕获【${animals[0].name}】加入手牌！`);
        } else {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('ab_pred'),
            playerId: player.id,
            type: 'pick_pool_cards',
            subKind: 'drawn_keep_pool',
            minPickCount: 0,
            maxPickCount: 1,
            unpickedToDiscard: true,
            allowSkip: true,
            skipLabel: '放弃不拿（置入弃牌堆）',
            ctaLabel: '捕获加入手牌',
            candidates: animals,
            title: `🦁 ${card.name}【${ab.title}】：翻出 ${animals.length} 张动物牌，可选择捕获 1 张或放弃`,
            subtitle: '未选中的动物牌（或选择放弃）将置入弃牌堆'
          });
        }
        break;
      }
      case 'perception': {
        const drawn = this.drawFromDeck(ab.val || 3);
        if (drawn.length > 0) {
          if (player.isAI || drawn.length === 1) {
            player.hand.push(drawn[0]);
            this.state.discardPile.push(...drawn.slice(1));
          } else {
            this.state.pendingQueue.push({
              id: this._nextDecisionId('ab_perc'),
              playerId: player.id,
              type: 'pick_drawn_cards',
              candidates: drawn,
              keepCount: 1,
              title: `🦅 ${card.name}【${ab.title}】：检视 ${drawn.length} 张牌，任选 1 张加入手牌`
            });
          }
        }
        break;
      }
      case 'pack': {
        const cnt = Math.min(4, this.countTag(player, ab.val));
        if (cnt > 0) {
          this.gainAppeal(player, cnt, `${card.name}【${ab.title}】群体加成`);
        }
        break;
      }
      case 'pouch': {
        const maxPouch = ab.val || 1;
        if (player.hand.length > 0) {
          if (player.isAI) {
            const cnt = Math.min(maxPouch, Math.max(0, player.hand.length - 1));
            for (let i = 0; i < cnt; i++) {
              player.hand.pop();
              player.pouchedCards += 1;
              this.gainAppeal(player, 2, `${card.name}育儿袋`);
            }
          } else {
            this.state.pendingQueue.push({
              id: this._nextDecisionId('ab_pouch'),
              playerId: player.id,
              type: 'pouch_cards',
              rawMaxCount: maxPouch,
              maxCount: Math.min(maxPouch, player.hand.length),
              title: `🦘 ${card.name}【${ab.title}】：可选择最多 ${maxPouch} 张手牌塞入育儿袋（每张换取 +2 🎟️ 魅力）`
            });
          }
        }
        break;
      }
      case 'sunbathing': {
        const maxSell = ab.val || 2;
        if (player.hand.length > 0 && !player.isAI) {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('ab_sun'),
            playerId: player.id,
            type: 'sunbathing_cards',
            rawMaxCount: maxSell,
            maxCount: Math.min(maxSell, player.hand.length),
            title: `☀️ ${card.name}【${ab.title}】：可卖出最多 ${maxSell} 张手牌（每张换取 +4 💰 金币）`
          });
        } else if (player.isAI && player.coins < 8 && player.hand.length > 2) {
          player.hand.pop();
          player.coins += 4;
          this.log(`☀️ ${player.name} 触发日光浴卖出 1 张手牌换取 +4 💰。`);
        }
        break;
      }
      case 'jumping': {
        const steps = ab.val || 2;
        player.coins += steps;
        const coinUnit = this.getPack().preset.terms.coin;
        this.log(`🏔️ ${player.name} 的【${card.name}】触发【${ab.title || '跳跃'}】：获得 +${steps} ${coinUnit} 并推进休息条 ${steps} 格！`, 'highlight');
        this.advanceBreak(steps, player, { grantXOnBreak: true, deferToTurnEnd: true });
        break;
      }
      case 'iconic':
        player.xTokens += 1;
        player.coins += 4;
        this.log(`🌟 ${player.name} 触发【${ab.title}】获得 +4 💰 与 +1 ✖️ 标记！`);
        break;
      case 'full_throated':
        this._grantWorker(player, `${card.name}【${ab.title || '引颈高歌'}】`);
        break;
      case 'digging':
        this._enqueueDiggingStep(player, ab.val || 1, card.name);
        break;
      case 'resistance': {
        if (!Array.isArray(this.state.finalCardsDeck)) this.state.finalCardsDeck = [];
        const drawn = [];
        for (let i = 0; i < 2 && this.state.finalCardsDeck.length > 0; i++) {
          drawn.push(this.state.finalCardsDeck.pop());
        }
        if (drawn.length === 0) {
          player.coins += 4;
          this.log(`🐘 ${player.name} 触发【${ab.title || '坚韧'}】，终局计分卡牌堆已空，改为获得 +4 💰 补偿！`);
        } else if (player.isAI || drawn.length === 1) {
          const scored = drawn.map(fc => ({ fc, ev: this._evalFinalCard(player, fc) }));
          scored.sort((a, b) => (b.ev.conservation || 0) - (a.ev.conservation || 0));
          const picked = scored[0].fc;
          const rest = scored.slice(1).map(s => s.fc);
          this._syncPlayerFinalCard(player);
          player.finalCards.push(picked);
          this._syncPlayerFinalCard(player);
          rest.forEach(fc => this.state.finalCardsDeck.unshift(fc));
          this.log(`🐘 ${player.name} 的【${card.name}】触发【${ab.title || '坚韧'}】：额外获得终局计分卡【${picked.name}】！`, 'highlight');
        } else {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('ab_res'),
            playerId: player.id,
            type: 'generic_option_pick',
            subKind: 'resistance_pick',
            title: `${card.name}【${ab.title || '坚韧'}】：从抽出的 ${drawn.length} 张终局计分卡中选择 1 张追加为你的终局目标`,
            subtitle: '终局结算时将同时结算你保留的全部终局计分卡',
            drawnFinalCards: drawn,
            options: drawn.map(fc => {
              const ev = this._evalFinalCard(player, fc);
              return {
                id: fc.id,
                name: `${fc.name}（当前预测 +${ev.conservation}）`,
                desc: `${fc.desc} · ${ev.detail}`,
                icon: 'trophy'
              };
            }),
            allowSkip: false,
            ctaLabel: '追加该终局计分卡'
          });
        }
        break;
      }
      case 'assertion': {
        if (!Array.isArray(this.state.unselectedBaseProjects)) this.state.unselectedBaseProjects = [];
        const pool = this.state.unselectedBaseProjects;
        if (pool.length === 0) {
          player.coins += 5;
          this.log(`🦏 ${player.name} 触发【${ab.title || '威慑'}】，退盒基础项目已空，改为获得 +5 💰 补偿！`);
        } else if (player.isAI) {
          const scored = pool.map(prj => ({ prj, val: this.evaluateProjectMetric(player, prj) }));
          scored.sort((a, b) => b.val - a.val);
          const pick = scored[0].prj;
          const pIdx = pool.findIndex(x => x.id === pick.id);
          if (pIdx >= 0) pool.splice(pIdx, 1);
          player.hand.push(pick);
          this.log(`🦏 ${player.name} 的【${card.name}】触发【${ab.title || '威慑'}】：从游戏盒索取基础保护项目【${pick.name}】加入手牌！`, 'highlight');
        } else {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('ab_assert'),
            playerId: player.id,
            type: 'pick_pool_cards',
            subKind: 'assertion',
            title: `${card.name}【${ab.title || '威慑'}】：检视未翻出的基础保护项目`,
            subtitle: '任选 1 张加入手牌，后续可通过协会行动打出支持',
            candidates: pool.map(p => ({ ...p })),
            pickCount: 1,
            allowSkip: true,
            ctaLabel: '加入手牌'
          });
        }
        break;
      }
      case 'pilfering': {
        const pack = this.getPack();
        const terms = pack.preset.terms;
        if (this.state.players.length <= 1) {
          player.coins += 5;
          this.log(`🦝 ${player.name} 的【${card.name}】触发【${ab.title || '顺手牵羊'}】（单人模式直接获得 +5 ${terms.coin}）！`, 'highlight');
          break;
        }
        const targets = this.state.players.filter(opp =>
          opp.id !== player.id &&
          opp.appeal >= 5 &&
          (opp.appeal > player.appeal || opp.conservation > player.conservation) &&
          (opp.coins > 0 || opp.hand.length > 0)
        );
        if (targets.length === 0) {
          this.log(`🦝 ${player.name} 的【${card.name}】发动【${ab.title || '顺手牵羊'}】，当前无满足条件（${terms.appeal}≥5且领先）的对手。`);
        } else if (targets.length === 1) {
          this._executePilferAgainst(player, targets[0], card.name);
        } else if (player.isAI) {
          const sorted = [...targets].sort((a, b) => (b.coins + b.hand.length * 4) - (a.coins + a.hand.length * 4));
          this._executePilferAgainst(player, sorted[0], card.name);
        } else {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('ab_pilfer_t'),
            playerId: player.id,
            type: 'generic_option_pick',
            subKind: 'pilfer_target',
            cardName: card.name,
            title: `${card.name}【${ab.title || '顺手牵羊'}】：选择 1 名领先对手发动窃取`,
            subtitle: '被窃取者需支付 5 金币，或让你随机抽取其 1 张手牌',
            options: targets.map(opp => ({
              id: opp.id,
              name: opp.name,
              desc: `${terms.coin} ${opp.coins} · 手牌 ${opp.hand.length} 张 · ${terms.appeal} ${opp.appeal} / ${terms.conservation} ${opp.conservation}`,
              icon: 'pilfering'
            })),
            allowSkip: true,
            skipLabel: '放弃窃取',
            ctaLabel: '指定目标对手'
          });
        }
        break;
      }
      case 'hypnosis': {
        const pack = this.getPack();
        const terms = pack.preset.terms;
        const maxSlot = Math.min(5, Math.max(1, ab.val || 3));
        if (this.state.players.length <= 1) {
          player.xTokens += 2;
          this.log(`🌀 ${player.name} 的【${card.name}】触发【${ab.title || '催眠'}】（单人模式补偿 +2 ✖️ 标记）！`, 'highlight');
          break;
        }
        const targets = this.state.players.filter(opp =>
          opp.id !== player.id && opp.appeal >= 5 && opp.appeal > player.appeal
        );
        const options = [];
        for (const opp of targets) {
          const oppTok = this.ensureActionTokens(opp);
          const slice = opp.actionOrder.slice(0, maxSlot);
          slice.forEach((actId, sIdx) => {
            const slot = sIdx + 1;
            const actName = (pack.actionDefs[actId] || { name: actId }).name;
            const effStr = slot - (oppTok[actId] && oppTok[actId].constriction ? 2 : 0);
            options.push({
              id: `${opp.id}:${actId}`,
              oppId: opp.id,
              actId,
              slot,
              effStr,
              name: `${opp.name} 的【${actName}】(槽位 ${slot})`,
              desc: `以基础强度 ${effStr} 借用执行，并将其滑回该对手 1 号位`,
              icon: actId
            });
          });
        }
        if (options.length === 0) {
          this.log(`🌀 ${player.name} 的【${card.name}】发动【${ab.title || '催眠'}】，当前无满足条件（${terms.appeal}≥5且领先）的对手。`);
        } else if (player.isAI) {
          const playable = options.filter(o => o.effStr >= 1);
          const prio = { cards: 4, sponsors: 3, association: 2, build: 2, animals: 1 };
          playable.sort((a, b) => ((b.effStr * 2 + (prio[b.actId] || 0)) - (a.effStr * 2 + (prio[a.actId] || 0))));
          if (playable.length > 0) {
            const pick = playable[0];
            if (!Array.isArray(player._pendingBonusChains)) player._pendingBonusChains = [];
            player._pendingBonusChains.push({
              kind: 'hypnosis',
              playerId: player.id,
              targetOpponentId: pick.oppId,
              actionId: pick.actId,
              lockedStrength: pick.slot
            });
            this.log(`🌀 ${player.name} 催眠借用了 ${pick.name}，将在本次动物行动完成后执行！`, 'highlight');
          }
        } else {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('ab_hypno'),
            playerId: player.id,
            type: 'generic_option_pick',
            subKind: 'hypnosis_pick',
            title: `${card.name}【${ab.title || '催眠'}】：选择借用对手 1~${maxSlot} 号槽位的 1 张行动卡`,
            subtitle: '本次动物行动结束后将立即免费执行所选行动，并将对手该卡滑回 1 号位',
            options: options.map(({ id, name, desc, icon }) => ({ id, name, desc, icon })),
            allowSkip: true,
            skipLabel: '跳过催眠',
            ctaLabel: '借用该行动卡'
          });
        }
        break;
      }
      case 'snapping': {
        const want = Math.min(ab.val || 1, this.state.display.length);
        if (want <= 0) {
          this.log(`🦅 ${player.name} 触发【${ab.title || '精准截胡'}】，但收藏夹当前为空。`);
        } else {
          this._enqueueSnappingStep(player, want, `${card.name}【${ab.title || '精准截胡'}】`, false);
        }
        break;
      }
      case 'scavenging': {
        const poolCount = Math.min(ab.val || 4, this.state.discardPile.length);
        if (poolCount <= 0) {
          this.log(`🦴 ${player.name} 的【${card.name}】触发【${ab.title || '食腐寻回'}】，但弃牌堆为空。`);
        } else {
          const sampled = shuffle(this.state.discardPile).slice(0, poolCount);
          if (player.isAI) {
            sampled.sort((a, b) => ((b.appeal || 0) + (b.conservation || 0) * 3) - ((a.appeal || 0) + (a.conservation || 0) * 3));
            const pick = sampled[0];
            const dIdx = this.state.discardPile.findIndex(c => c.id === pick.id);
            if (dIdx >= 0) this.state.discardPile.splice(dIdx, 1);
            player.hand.push(pick);
            this.log(`🦴 ${player.name} 的【${card.name}】触发【${ab.title || '食腐寻回'}】，从弃牌堆捞回【${pick.name}】！`, 'highlight');
          } else {
            this.state.pendingQueue.push({
              id: this._nextDecisionId('ab_scav'),
              playerId: player.id,
              type: 'pick_pool_cards',
              subKind: 'scavenging',
              title: `${card.name}【${ab.title || '食腐寻回'}】：从弃牌堆抽检的 ${sampled.length} 张牌中捞回 1 张`,
              subtitle: '选中的卡牌将直接返回你的手牌',
              candidates: sampled,
              pickCount: 1,
              allowSkip: true,
              ctaLabel: '捞回手牌'
            });
          }
        }
        break;
      }
      case 'posturing':
        this._enqueuePosturingStep(player, ab.val || 1, card.name);
        break;
      case 'boost': {
        const pack = this.getPack();
        const targetAct = ab.action || 'choose';
        if (player.isAI) {
          const aid = (targetAct !== 'choose' && ACTION_IDS.includes(targetAct))
            ? targetAct
            : (player.actionOrder[0] || 'animals');
          this._moveActionToSlot5Raw(player, aid);
          const actName = (pack.actionDefs[aid] || { name: aid }).name;
          this.log(`🚀 ${player.name} 的【${card.name}】触发【${ab.title || '振奋'}】：将【${actName}】直接推升至 5 号满蓄位！`, 'highlight');
        } else {
          const opts = [];
          if (targetAct !== 'choose' && ACTION_IDS.includes(targetAct)) {
            const actName = (pack.actionDefs[targetAct] || { name: targetAct }).name;
            const curSlot = player.actionOrder.indexOf(targetAct) + 1;
            opts.push({ id: `top:${targetAct}`, name: `推升【${actName}】至 5 号满蓄位`, desc: `当前位于 ${curSlot} 号槽位`, icon: targetAct });
            opts.push({ id: `bottom:${targetAct}`, name: `将【${actName}】移回 1 号槽位`, desc: `推动其他行动卡向右顺移（当前 ${curSlot} 号位）`, icon: targetAct });
          } else {
            for (const aid of ACTION_IDS) {
              const actName = (pack.actionDefs[aid] || { name: aid }).name;
              const curSlot = player.actionOrder.indexOf(aid) + 1;
              opts.push({ id: `top:${aid}`, name: `推升【${actName}】至 5 号满蓄位`, desc: `当前位于 ${curSlot} 号槽位`, icon: aid });
            }
          }
          this.state.pendingQueue.push({
            id: this._nextDecisionId('ab_boost'),
            playerId: player.id,
            type: 'generic_option_pick',
            subKind: 'boost_pick',
            title: `${card.name}【${ab.title || '振奋'}】：调整行动卡槽位`,
            subtitle: '将选定行动卡直接推升至 5 号满蓄位（或移回 1 号位）',
            options: opts,
            allowSkip: true,
            skipLabel: '保持不变',
            ctaLabel: '确认调整槽位'
          });
        }
        break;
      }
      case 'extra_action': {
        if (!Array.isArray(player._pendingBonusChains)) player._pendingBonusChains = [];
        const allowed = (ab.action && ab.action !== 'choose' && ACTION_IDS.includes(ab.action))
          ? [ab.action]
          : [...ACTION_IDS];
        player._pendingBonusChains.push({
          kind: 'extra_action',
          playerId: player.id,
          allowedActions: allowed
        });
        this.log(`⚡ ${player.name} 的【${card.name}】触发【${ab.title || '果敢'}】：本次动物行动结束后可免费额外执行 1 次行动！`, 'highlight');
        break;
      }
      case 'shark_attack': {
        const reach = getReputationReach(player.reputation);
        const targets = this.state.display.slice(0, reach).filter(c => c && c.type === 'animal');
        if (targets.length === 0) {
          player.coins += 2;
          this.log(`🦈 ${player.name} 的【${card.name}】触发【${ab.title || '深海掠食'}】，声望范围内无动物可捕食，改为获得 +2 💰！`);
        } else if (player.isAI) {
          const sorted = [...targets].sort((a, b) => (b.appeal || 0) - (a.appeal || 0));
          const victimCard = sorted[0];
          const dIdx = this.state.display.findIndex(c => c.id === victimCard.id);
          if (dIdx >= 0) {
            this.state.display.splice(dIdx, 1);
            this._onDisplayCardFlushed(victimCard, '深海掠食');
            const next = this.drawFromDeck(1)[0];
            if (next) this._pushToDisplay(next, true);
          }
          const gainedAppeal = Math.max(1, Math.floor((victimCard.appeal || 0) / 2));
          player.coins += 2;
          this.gainAppeal(player, gainedAppeal, `${card.name}捕食【${victimCard.name}】`);
        } else {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('ab_shark'),
            playerId: player.id,
            type: 'pick_pool_cards',
            subKind: 'shark_attack',
            cardName: card.name,
            title: `${card.name}【${ab.title || '深海掠食'}】：选择声望触及范围内的 1 张动物牌捕食`,
            subtitle: '捕食弃置后立即获得 +2 金币与该动物一半的基础魅力（至少 +1）',
            candidates: targets.map(c => ({ ...c })),
            pickCount: 1,
            allowSkip: true,
            ctaLabel: '捕食并获益'
          });
        }
        break;
      }
      case 'mark': {
        if (!this.state.markedDisplayCards || typeof this.state.markedDisplayCards !== 'object') {
          this.state.markedDisplayCards = {};
        }
        const animalDisplays = this.state.display.filter(c => c && c.type === 'animal');
        if (animalDisplays.length === 0) {
          this.log(`🎯 ${player.name} 的【${card.name}】触发【${ab.title || '洄游信标'}】，收藏夹当前无动物牌可标记。`);
        } else if (player.isAI) {
          const sorted = [...animalDisplays].sort((a, b) => ((b.appeal || 0) + (b.conservation || 0) * 3) - ((a.appeal || 0) + (a.conservation || 0) * 3));
          const pick = sorted[0];
          this.state.markedDisplayCards[pick.id] = player.id;
          this.log(`🎯 ${player.name} 的【${card.name}】在收藏夹【${pick.name}】上放置了洄游追踪信标！`, 'highlight');
        } else {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('ab_mark'),
            playerId: player.id,
            type: 'pick_pool_cards',
            subKind: 'mark',
            title: `${card.name}【${ab.title || '洄游信标'}】：在收藏夹 1 张动物牌上放置追踪信标`,
            subtitle: '被淘汰时直接免费飞入你手牌；被任何玩家拿走或打出时你立即获 +2 金币',
            candidates: animalDisplays.map(c => ({ ...c })),
            pickCount: 1,
            allowSkip: true,
            ctaLabel: '放置追踪信标'
          });
        }
        break;
      }
      case 'symbiosis': {
        if ((this._symbiosisDepth || 0) >= 2) break;
        const excluded = new Set(['symbiosis', 'reef_dwellers', 'flock']);
        const copies = (player.zooAnimals || []).filter(a => a && a.id !== card.id && a.ability && !excluded.has(a.ability.id));
        if (copies.length === 0) {
          this.log(`🤝 ${player.name} 的【${card.name}】触发【${ab.title || '生态共生'}】，园内暂无其他可复制的动物入场技能。`);
        } else if (player.isAI) {
          const targetAni = copies[copies.length - 1];
          this.log(`🤝 ${player.name} 的【${card.name}】触发【生态共生】，复制发动【${targetAni.name}】的技能！`, 'highlight');
          this._symbiosisDepth = (this._symbiosisDepth || 0) + 1;
          try {
            this._resolveAnimalAbility(player, targetAni);
          } finally {
            this._symbiosisDepth -= 1;
          }
        } else {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('ab_symb'),
            playerId: player.id,
            type: 'generic_option_pick',
            subKind: 'symbiosis_pick',
            title: `${card.name}【${ab.title || '生态共生'}】：选择园内 1 只已有动物复制并再次发动其技能`,
            subtitle: '立即触发所选动物的入场技能效果',
            options: copies.map(a => ({
              id: a.id,
              name: `${a.name} · 【${a.ability.title}】`,
              desc: a.ability.desc,
              icon: a.category || 'bolt'
            })),
            allowSkip: true,
            skipLabel: '不复制',
            ctaLabel: '复制并发动技能'
          });
        }
        break;
      }
      case 'flock':
        // 群居合住规则已在 getEligibleEnclosures / validateAnimalsBatch 中原生生效
        break;
      case 'glide':
        this.gainReputation(player, 1, `${card.name}【${ab.title}】`);
        player.hand.push(...this.drawFromDeck(1));
        break;
      case 'multiplier': {
        const pack = this.getPack();
        const tok = this.ensureActionTokens(player);
        const isClean = aid => !tok[aid].multiplier && !tok[aid].constriction && !tok[aid].venom;
        const targetAct = ab.action || 'choose';
        if (targetAct !== 'choose' && ACTION_IDS.includes(targetAct) && isClean(targetAct)) {
          tok[targetAct].multiplier = true;
          const actName = (pack.actionDefs[targetAct] || { name: targetAct }).name;
          this.log(`✨ ${player.name} 的【${card.name}】触发【${ab.title || '双重行动'}】：在【${actName}】上放置了【双重 (×2)】标记！`, 'highlight');
        } else {
          const cleanActions = ACTION_IDS.filter(isClean);
          if (cleanActions.length === 0) {
            player.xTokens += 1;
            this.log(`✖️ ${player.name} 的【${card.name}】触发【${ab.title || '双重行动'}】，因所有行动卡已有标记，改为获得 +1 ✖️ 补偿！`, 'highlight');
          } else if (player.isAI) {
            const pick = [...player.actionOrder].reverse().find(aid => cleanActions.includes(aid)) || cleanActions[0];
            tok[pick].multiplier = true;
            const actName = (pack.actionDefs[pick] || { name: pick }).name;
            this.log(`✨ ${player.name} 的【${card.name}】触发【${ab.title || '双重行动'}】：在【${actName}】上放置了【双重 (×2)】标记！`, 'highlight');
          } else {
            this.state.pendingQueue.push({
              id: this._nextDecisionId('mult_pick'),
              playerId: player.id,
              type: 'place_multiplier_token',
              title: '请选择 1 张无标记的行动卡放置【双重 (×2)】标记',
              options: cleanActions.map(aid => {
                const actDef = pack.actionDefs[aid] || { name: aid };
                const slot = player.actionOrder.indexOf(aid) + 1;
                return {
                  id: aid,
                  name: actDef.name,
                  desc: `当前位于 ${slot} 号槽位`
                };
              })
            });
          }
        }
        break;
      }
      case 'venom': {
        const pack = this.getPack();
        const terms = pack.preset.terms;
        const count = ab.val || 1;
        if (this.state.players.length <= 1) {
          player.coins += 2;
          this.log(`☠️ ${player.name} 的【${card.name}】触发【${ab.title || '毒液'}】（单人模式补偿 +2 ${terms.coin}）！`, 'highlight');
          break;
        }
        let hitAny = false;
        for (const opp of this.state.players) {
          if (opp.id === player.id) continue;
          if (opp.appeal >= 5 && opp.appeal > player.appeal) {
            const oppTok = this.ensureActionTokens(opp);
            const placed = [];
            for (let i = 0; i < opp.actionOrder.length && placed.length < count; i++) {
              const aid = opp.actionOrder[i];
              if (!oppTok[aid].venom) {
                oppTok[aid].venom = true;
                if (oppTok[aid].multiplier) oppTok[aid].multiplier = false;
                placed.push((pack.actionDefs[aid] || { name: aid }).name);
              }
            }
            if (placed.length > 0) {
              hitAny = true;
              this.log(`☠️ ${player.name} 的【${card.name}】发动【${ab.title || '毒液'}】：在 ${opp.name} 的【${placed.join('、')}】上放置了【毒液】标记！`, 'highlight');
            }
          }
        }
        if (!hitAny) {
          this.log(`☠️ ${player.name} 的【${card.name}】发动【${ab.title || '毒液'}】，当前无满足条件（${terms.appeal}≥5且领先）的对手。`);
        }
        break;
      }
      case 'constriction': {
        const pack = this.getPack();
        const terms = pack.preset.terms;
        if (this.state.players.length <= 1) {
          player.coins += 2;
          this.log(`🐍 ${player.name} 的【${card.name}】触发【${ab.title || '缠绕'}】（单人模式补偿 +2 ${terms.coin}）！`, 'highlight');
          break;
        }
        let hitAny = false;
        for (const opp of this.state.players) {
          if (opp.id === player.id) continue;
          const appealLead = opp.appeal > player.appeal ? 1 : 0;
          const consLead = opp.conservation > player.conservation ? 1 : 0;
          const leads = appealLead + consLead;
          if (opp.appeal >= 5 && leads > 0) {
            const oppTok = this.ensureActionTokens(opp);
            const placed = [];
            for (let i = opp.actionOrder.length - 1; i >= 0 && placed.length < leads; i--) {
              const aid = opp.actionOrder[i];
              if (!oppTok[aid].constriction) {
                oppTok[aid].constriction = true;
                if (oppTok[aid].multiplier) oppTok[aid].multiplier = false;
                placed.push((pack.actionDefs[aid] || { name: aid }).name);
              }
            }
            if (placed.length > 0) {
              hitAny = true;
              this.log(`🐍 ${player.name} 的【${card.name}】发动【${ab.title || '缠绕'}】：在 ${opp.name} 的【${placed.join('、')}】上放置了【缠绕 (-2强度)】标记！`, 'highlight');
            }
          }
        }
        if (!hitAny) {
          this.log(`🐍 ${player.name} 的【${card.name}】发动【${ab.title || '缠绕'}】，当前无满足条件（${terms.appeal}≥5且轨道领先）的对手。`);
        }
        break;
      }
      case 'petting_bonus': {
        const petCnt = this.countTag(player, 'petting');
        this.gainAppeal(player, petCnt * 3, `萌兽乐园联动 (${petCnt}只×3)`);
        break;
      }
      case 'niffler_gold': {
        const gold = ab.val || 6;
        player.coins += gold;
        this.log(`💰 ${player.name} 的【${card.name}】发动【${ab.title}】，搜刮到 +${gold} 💰！`, 'highlight');
        break;
      }
      case 'phoenix_rebirth': {
        const firstAct = player.actionOrder.shift();
        if (firstAct) {
          player.actionOrder.push(firstAct);
          const actName = (this.getPack().actionDefs[firstAct] || { name: firstAct }).name;
          this.log(`🔥 ${player.name} 的【${card.name}】发动【浴火重生】：将 1 号位【${actName}】直接推升至 5 号满蓄位！`, 'highlight');
        }
        break;
      }
      case 'demiguise_vision': {
        const drawn = this.drawFromDeck(ab.val || 4);
        const keep = Math.min(2, drawn.length);
        if (drawn.length > 0) {
          if (player.isAI || drawn.length <= keep) {
            player.hand.push(...drawn.slice(0, keep));
            this.state.discardPile.push(...drawn.slice(keep));
            this.log(`✨ ${player.name} 发动【${ab.title}】预知未来，精选 ${keep} 张牌加入手牌！`);
          } else {
            this.state.pendingQueue.push({
              id: this._nextDecisionId('ab_demi'),
              playerId: player.id,
              type: 'pick_drawn_cards',
              candidates: drawn,
              keepCount: keep,
              title: `✨ ${card.name}【${ab.title}】：预知牌库顶 ${drawn.length} 张牌，任选 ${keep} 张加入手牌`
            });
          }
        }
        break;
      }
      case 'reef_dwellers':
        // 已在 playAnimal 中统一触发全园 _triggerReefDwellers 连锁共振
        break;
      default:
        break;
    }
  }

  _executePilferAgainst(attacker, victim, cardName = '') {
    if (!attacker || !victim) return;
    const terms = this.getPack().preset.terms;
    if (victim.hand.length === 0) {
      const taken = Math.min(5, victim.coins);
      victim.coins -= taken;
      attacker.coins += taken;
      this.log(`🦝 ${attacker.name}（${cardName || '顺手牵羊'}）从无手牌的 ${victim.name} 处夺走 ${taken} ${terms.coin}！`, 'highlight');
      return;
    }
    if (victim.coins < 5) {
      const randIdx = Math.floor(Math.random() * victim.hand.length);
      const [stolen] = victim.hand.splice(randIdx, 1);
      if (stolen) {
        attacker.hand.push(stolen);
        this.log(`🦝 ${attacker.name}（${cardName || '顺手牵羊'}）从 ${victim.name} 手中随机抽走了 1 张牌！`, 'highlight');
      }
      return;
    }
    // 双方兼备（金币 >= 5 且手牌 >= 1）：由被窃取者 victim 自主决定！
    if (victim.isAI) {
      if (victim.coins >= 12 && victim.hand.length <= 2) {
        victim.coins -= 5;
        attacker.coins += 5;
        this.log(`🦝 ${victim.name} 选择向 ${attacker.name} 支付 5 ${terms.coin} 以保护手牌！`, 'highlight');
      } else {
        const randIdx = Math.floor(Math.random() * victim.hand.length);
        const [stolen] = victim.hand.splice(randIdx, 1);
        if (stolen) {
          attacker.hand.push(stolen);
          this.log(`🦝 ${victim.name} 选择让 ${attacker.name} 随机抽走 1 张手牌（保留资金）！`, 'highlight');
        }
      }
    } else {
      this.state.pendingQueue.push({
        id: this._nextDecisionId('ab_pilfer_v'),
        playerId: victim.id,
        attackerId: attacker.id,
        type: 'generic_option_pick',
        subKind: 'pilfer_victim_choice',
        title: `遭到 ${attacker.name}【${cardName || '顺手牵羊'}】窃取！请做出你的抉择`,
        subtitle: `你可以支付 5 ${terms.coin}保护手牌，或让对方随机抽走你 1 张手牌`,
        options: [
          { id: 'pay_5_coins', name: `支付 5 ${terms.coin}保护手牌`, desc: `当前拥有 ${victim.coins} ${terms.coin}`, icon: 'coin' },
          { id: 'give_random_card', name: '让对方随机抽走你 1 张手牌', desc: `当前手牌 ${victim.hand.length} 张`, icon: 'cards' }
        ],
        allowSkip: false,
        ctaLabel: '确认抉择'
      });
    }
  }

  _enqueueSnappingStep(player, remaining, titlePrefix = '精准截胡', useUnshift = false) {
    if (!remaining || remaining <= 0 || this.state.display.length === 0) return;
    if (player.isAI) {
      const pickedNames = [];
      for (let i = 0; i < remaining && this.state.display.length > 0; i++) {
        let bestIdx = 0;
        let bestVal = -1;
        this.state.display.forEach((c, idx) => {
          const v = this._scoreCardForAI(c) + (c.type === 'animal' ? 2 : 0);
          if (v > bestVal) { bestVal = v; bestIdx = idx; }
        });
        const [picked] = this.state.display.splice(bestIdx, 1);
        if (picked) {
          this._onDisplayCardTaken(picked, player);
          player.hand.push(picked);
          pickedNames.push(picked.name);
          const next = this.drawFromDeck(1)[0];
          if (next) this._pushToDisplay(next, true);
        }
      }
      if (pickedNames.length) {
        this.log(`🦅 ${player.name} 触发${titlePrefix}，无视声望免费拿取【${pickedNames.join('、')}】！`, 'highlight');
      }
      return;
    }

    const stepItem = {
      id: this._nextDecisionId('ab_snap'),
      playerId: player.id,
      type: 'pick_pool_cards',
      subKind: 'snapping',
      titlePrefix,
      remainingAfter: Math.max(0, remaining - 1),
      title: `${titlePrefix}：从中央收藏夹任意槽位免费拿取 1 张牌${remaining > 1 ? `（剩余 ${remaining} 次）` : ''}`,
      subtitle: '无视声望范围限制，拿取后立即补满收藏夹',
      candidates: this.state.display.filter(Boolean).map(c => ({ ...c })),
      pickCount: 1,
      minPickCount: 1,
      maxPickCount: 1,
      allowSkip: false,
      ctaLabel: '免费拿取所选卡牌'
    };
    if (useUnshift) {
      this.state.pendingQueue.unshift(stepItem);
    } else {
      this.state.pendingQueue.push(stepItem);
    }
  }

  _enqueueDiggingStep(player, remaining, cardName = '', useUnshift = false) {
    if (!remaining || remaining <= 0) return;
    if (player.isAI) {
      let flushed = 0;
      for (let i = 0; i < remaining && this.state.display.length > 0; i++) {
        const [removed] = this.state.display.splice(0, 1);
        if (removed) {
          this._onDisplayCardFlushed(removed, '挖掘刷新');
          flushed += 1;
          const next = this.drawFromDeck(1)[0];
          if (next) this._pushToDisplay(next, true);
        }
      }
      if (flushed > 0) {
        this.log(`🐾 ${player.name}（${cardName || '挖掘'}）刷新了收藏夹 ${flushed} 次。`);
      }
      return;
    }

    const opts = this.state.display.map((c, idx) => ({
      id: `flush_slot_${idx}`,
      name: `弃置收藏夹 #${idx + 1}【${c.name}】并补牌`,
      desc: `刷新展示区（剩余可挖掘 ${remaining} 次）`,
      icon: 'cards'
    }));
    if (player.hand.length > 0) {
      opts.push({
        id: 'cycle_hand',
        name: '弃置 1 张手牌并从牌库抽 1 张新牌',
        desc: `当前手牌 ${player.hand.length} 张（剩余可挖掘 ${remaining} 次）`,
        icon: 'cards'
      });
    }
    if (opts.length === 0) return;
    const digItem = {
      id: this._nextDecisionId('ab_dig'),
      playerId: player.id,
      type: 'generic_option_pick',
      subKind: 'digging_step',
      remaining,
      cardName,
      title: `${cardName || '挖掘'}（剩余 ${remaining} 次）：刷新收藏夹或换取手牌`,
      subtitle: '可淘汰任意收藏夹卡牌并补牌，或弃 1 张手牌抽 1 张新牌',
      options: opts,
      allowSkip: true,
      skipLabel: '结束挖掘',
      ctaLabel: '执行挖掘操作'
    };
    if (useUnshift) {
      this.state.pendingQueue.unshift(digItem);
    } else {
      this.state.pendingQueue.push(digItem);
    }
  }

  _getFreeSingleHexPlacements(player, buildingType) {
    const map = this.getMap(player);
    const upgraded = this.isActionUpgraded(player, 'build');
    const results = [];
    const existingKiosks = buildingType === 'kiosk'
      ? player.buildings.filter(b => b.type === 'kiosk').map(b => this.getMapCell(map, b.cells[0])).filter(Boolean)
      : [];

    for (const c of map.cells) {
      if (c.terrain !== 'grass') continue;
      if (player.occupiedHexKeys.has(c.key)) continue;
      if (c.reqBuild2 && !upgraded) continue;

      if (player.occupiedHexKeys.size === 0) {
        if (!this.isBorderCell(map, c)) continue;
      } else {
        const touchesExisting = this.getNeighbors(map, c).some(nb => player.occupiedHexKeys.has(nb.key));
        if (!touchesExisting) continue;
      }

      if (buildingType === 'kiosk') {
        const tooClose = existingKiosks.some(ek => axialDistance(c, ek) <= 1);
        if (tooClose) continue;
      }

      let score = c.bonus ? 8 : 0;
      let adjProd = 0;
      if (buildingType === 'kiosk') {
        const seen = new Set();
        for (const nb of this.getNeighbors(map, c)) {
          const bld = player.buildings.find(b => b.cells.includes(nb.key));
          if (bld && !seen.has(bld.id) && (bld.type === 'pavilion' || (bld.occupants && bld.occupants.length > 0))) {
            seen.add(bld.id);
            adjProd += 1;
          }
        }
        score += adjProd * 5 + 2;
      } else {
        score += 4;
      }
      results.push({ buildingType, cell: c, score, adjProd });
    }
    results.sort((a, b) => b.score - a.score);
    return results;
  }

  _placeFreeBuilding(player, buildingType, anchorKey, rotation = 0, shapeVariant = 0) {
    const savedInExec = this._inExecuteBuild;
    this._inExecuteBuild = true;
    try {
      return this.placeBuilding(player, buildingType, anchorKey, shapeVariant, rotation, { isFree: true });
    } finally {
      this._inExecuteBuild = savedInExec;
    }
  }

  _getFreeEnclosurePlacements(player, buildingType = 'enc_2') {
    const map = this.getMap(player);
    const seen = new Set();
    const results = [];
    for (const c of map.cells) {
      if (c.terrain !== 'grass' || player.occupiedHexKeys.has(c.key)) continue;
      for (let rot = 0; rot < 6; rot++) {
        const chk = this.validateBuild(player, buildingType, c.key, 0, rot, 5, { isFree: true });
        if (!chk.ok || !Array.isArray(chk.cells) || chk.cells.length === 0) continue;
        const sig = chk.cells.map(x => x.key).sort().join('|');
        if (seen.has(sig)) continue;
        seen.add(sig);

        const bonuses = Array.isArray(chk.bonuses) ? chk.bonuses : chk.cells.map(x => x.bonus).filter(Boolean);
        const waterAdj = chk.waterAdj || 0;
        const rockAdj = chk.rockAdj || 0;
        let adjKiosk = 0;
        for (const cellObj of chk.cells) {
          if (this.getNeighbors(map, cellObj).some(nb => player.buildings.some(b => b.type === 'kiosk' && b.cells.includes(nb.key)))) {
            adjKiosk += 1;
          }
        }
        const score = bonuses.length * 10 + (waterAdj > 0 ? 4 : 0) + (rockAdj > 0 ? 4 : 0) + (adjKiosk > 0 ? 3 : 0);
        results.push({ anchorKey: c.key, rotation: rot, cells: chk.cells, bonuses, waterAdj, rockAdj, score });
      }
    }
    results.sort((a, b) => b.score - a.score);
    return results;
  }

  _getFreeSize2Placements(player) {
    return this._getFreeEnclosurePlacements(player, 'enc_2');
  }

  _getAvailableFreeBuildTypes(player, allowedTypes = []) {
    const avail = [];
    for (const bType of allowedTypes) {
      if (bType === 'enc_2' || bType === 'enc_3') {
        if (this._getFreeEnclosurePlacements(player, bType).length > 0) avail.push(bType);
      } else if (bType === 'pavilion' || bType === 'kiosk') {
        if (this._getFreeSingleHexPlacements(player, bType).length > 0) avail.push(bType);
      } else {
        const map = this.getMap(player);
        let found = false;
        for (const c of map.cells) {
          if (c.terrain !== 'grass' || player.occupiedHexKeys.has(c.key)) continue;
          for (let rot = 0; rot < 6; rot++) {
            if (this.validateBuild(player, bType, c.key, 0, rot, 99, { isFree: true }).ok) {
              found = true;
              break;
            }
          }
          if (found) break;
        }
        if (found) avail.push(bType);
      }
    }
    return avail;
  }

  _enqueueFreeSize3EnclosureStep(player, reason = '保护轨板块【免费 3 格标准围栏】') {
    const spots = this._getFreeEnclosurePlacements(player, 'enc_3');
    if (spots.length === 0) {
      player.coins += 4;
      this.log(`🏗️ ${player.name}（${reason}）园区暂无合法 3 格空地，自动折算为 +4 💰 补偿！`);
      return;
    }
    if (player.isAI) {
      const r = this._placeFreeBuilding(player, 'enc_3', spots[0].anchorKey, spots[0].rotation);
      if (!r || !r.ok) {
        player.coins += 4;
      }
      return;
    }
    this.state.pendingQueue.push({
      id: this._nextDecisionId('free_enc3'),
      playerId: player.id,
      type: 'free_map_build',
      subKind: 'free_enc3',
      allowedTypes: ['enc_3'],
      availableTypes: ['enc_3'],
      remaining: 1,
      totalCount: 1,
      fallbackCoinsOnSkip: 4,
      reason,
      title: `${reason}：在沙盘上免费建造 1 座 3 格标准围栏`,
      subtitle: '零花费落位并立即领取覆盖格版图奖励；若暂不建造将改领 +4 金币',
      sourceBadge: '保护轨板块 · 免费建造',
      allowSkip: true,
      skipLabel: '暂不建造（改领 +4 金币）'
    });
  }

  _enqueueFreeSize2EnclosureStep(player, reason = '版图紫槽【每轮免费 2 格围栏】') {
    const spots = this._getFreeSize2Placements(player);
    if (spots.length === 0) {
      player.coins += 4;
      this.log(`🏗️ ${player.name}（${reason}）园区暂无合法 2 格空地，自动折算为 +4 💰 补偿！`);
      return;
    }
    if (player.isAI) {
      const r = this._placeFreeBuilding(player, 'enc_2', spots[0].anchorKey, spots[0].rotation);
      if (!r || !r.ok) {
        player.coins += 4;
      }
      return;
    }
    this.state.pendingQueue.push({
      id: this._nextDecisionId('free_enc2'),
      playerId: player.id,
      type: 'free_map_build',
      subKind: 'free_enc2',
      allowedTypes: ['enc_2'],
      availableTypes: ['enc_2'],
      remaining: 1,
      totalCount: 1,
      fallbackCoinsOnSkip: 4,
      reason,
      title: `${reason}：在沙盘上免费建造 1 座 2 格标准围栏`,
      subtitle: '零花费落位并立即领取覆盖格版图奖励；若暂不建造将改领 +4 金币',
      sourceBadge: '版图紫槽 · 免费建造',
      allowSkip: true,
      skipLabel: '暂不建造（改领 +4 金币）'
    });
  }

  _triggerRecurringPouchStep(player, reason = '版图紫槽每轮育儿袋 +2 魅力') {
    if (player.hand.length === 0) {
      player.coins += 2;
      this.log(`🎟️ ${player.name}（${reason}）当前无手牌可塞入育儿袋，改为领取 +2 💰！`);
      return;
    }
    if (player.isAI) {
      if (player.hand.length >= 2) {
        const sorted = [...player.hand].sort((a, b) => this._scoreCardForAI(a) - this._scoreCardForAI(b));
        const dropCard = sorted[0];
        const dIdx = player.hand.findIndex(c => c.id === dropCard.id);
        if (dIdx >= 0) {
          player.hand.splice(dIdx, 1);
          player.pouchedCards = (player.pouchedCards || 0) + 1;
          this.gainAppeal(player, 2, reason);
          return;
        }
      }
      player.coins += 2;
      this.log(`💰 ${player.name}（${reason}）选择保留手牌，改为领取 +2 💰！`);
      return;
    }
    this.state.pendingQueue.push({
      id: this._nextDecisionId('rec_pouch'),
      playerId: player.id,
      type: 'pouch_cards',
      rawMaxCount: 1,
      maxCount: 1,
      fallbackCoinsOnSkip: 2,
      title: `🟣 ${reason}：可选 1 张手牌塞入育儿袋换 +2 🎟️ 魅力（跳过则改为领取 +2 💰）`
    });
  }

  _enqueuePosturingStep(player, remaining, cardName = '', { prepend = false, totalCount = null } = {}) {
    if (!remaining || remaining <= 0) return;
    const pavSpots = this._getFreeSingleHexPlacements(player, 'pavilion');
    const kioskSpots = this._getFreeSingleHexPlacements(player, 'kiosk');
    const availableTypes = [];
    if (pavSpots.length > 0) availableTypes.push('pavilion');
    if (kioskSpots.length > 0) availableTypes.push('kiosk');
    if (availableTypes.length === 0) {
      this.log(`🦚 ${player.name}（${cardName || '炫耀'}）园区暂无可免费落位的空地。`);
      return;
    }

    if (player.isAI) {
      let built = 0;
      for (let i = 0; i < remaining; i++) {
        const pList = this._getFreeSingleHexPlacements(player, 'pavilion');
        const kList = this._getFreeSingleHexPlacements(player, 'kiosk');
        const best = [...kList.slice(0, 1), ...pList.slice(0, 1)].sort((a, b) => b.score - a.score)[0];
        if (!best) break;
        const r = this._placeFreeBuilding(player, best.buildingType, best.cell.key);
        if (r.ok) built += 1;
      }
      if (built > 0) {
        this.log(`🦚 ${player.name}（${cardName || '炫耀'}）免费落位建造了 ${built} 座亭阁设施！`, 'highlight');
      }
      return;
    }

    const pack = this.getPack();
    const pavName = (pack.buildingCatalog.find(b => b.type === 'pavilion') || { name: '凉亭' }).name;
    const kioskName = (pack.buildingCatalog.find(b => b.type === 'kiosk') || { name: '售货亭' }).name;
    const nextItem = {
      id: this._nextDecisionId('ab_post'),
      playerId: player.id,
      type: 'free_map_build',
      subKind: 'posturing',
      allowedTypes: ['pavilion', 'kiosk'],
      availableTypes,
      remaining,
      totalCount: totalCount || remaining,
      fallbackCoinsOnSkip: 0,
      cardName,
      reason: `${cardName || '炫耀'}技能`,
      title: `${cardName || '炫耀'}（剩余 ${remaining} 座）：在沙盘上免费建造${pavName}或${kioskName}`,
      subtitle: `零花费落位并立即领取覆盖格版图奖励（${kioskName}不可紧邻另一座${kioskName}）`,
      sourceBadge: '动物技能 · 免费建造',
      allowSkip: true,
      skipLabel: '放弃剩余免费建造'
    };
    if (prepend) {
      this.state.pendingQueue.unshift(nextItem);
    } else {
      this.state.pendingQueue.push(nextItem);
    }
  }

  _triggerClever(player, reason = '') {
    if (player.isAI) {
      // AI 把最弱或刚用过的低优先卡滑到1，从而把高优先卡往右推
      const low = player.actionOrder[1];
      if (low) this._slideActionToSlot1Raw(player, low);
      return;
    }
    this.state.pendingQueue.push({
      id: this._nextDecisionId('clv'),
      playerId: player.id,
      type: 'clever_slide',
      title: `🦊 机敏效果 (${reason})：可选择任意 1 张行动卡滑移至 1 号槽位（也可跳过）`
    });
  }

  // --------------------------------------------------------------------------
  // 赞助商校验与打出
  // --------------------------------------------------------------------------
  canPlaySponsor(player, card, maxStrength, fromDisplayIndex = null) {
    if (card.type !== 'sponsor') return { ok: false, reason: '不是赞助商卡' };
    const upgraded = this.isActionUpgraded(player, 'sponsors');
    const limit = upgraded ? maxStrength + 1 : maxStrength;

    if (fromDisplayIndex !== null) {
      if (!upgraded) return { ok: false, reason: '需升级【赞助商 II】才可从展示区打出赞助商' };
      if (fromDisplayIndex + 1 > getReputationReach(player.reputation)) {
        return { ok: false, reason: '声望范围不足以触及该展示槽位' };
      }
      const fee = Math.floor(fromDisplayIndex / 2);
      if (player.coins < fee) return { ok: false, reason: `支付展位费不足 (${fee}💰)` };
    }

    const effectiveLevel = (this.getMap(player).passiveId === 'hollywood_hills' && (player.hollywoodCount || 0) >= 3)
      ? Math.max(1, card.level - 1)
      : card.level;
    if (effectiveLevel > limit) {
      return { ok: false, reason: `赞助商等级为 ${effectiveLevel}，超出当前行动强度上限 ${limit}` };
    }

    if (card.prereqTags && card.prereqTags.length > 0) {
      const pack = this.getPack();
      for (const t of card.prereqTags) {
        if (this.countTag(player, t) < 1) {
          return { ok: false, reason: `缺少前置标识：${(pack.categories[t] || pack.continents[t] || { name: t }).name}` };
        }
      }
    }

    return { ok: true };
  }

  playSponsor(player, cardId, maxStrength, fromDisplayIndex = null) {
    const card =
      fromDisplayIndex !== null
        ? this.state.display[fromDisplayIndex]
        : player.hand.find(c => c.id === cardId);
    if (!card) return { ok: false, reason: '未找到赞助商卡' };

    const check = this.canPlaySponsor(player, card, maxStrength, fromDisplayIndex);
    if (!check.ok) return check;

    if (fromDisplayIndex !== null) {
      const fee = Math.floor(fromDisplayIndex / 2);
      player.coins -= fee;
      this.state.display.splice(fromDisplayIndex, 1);
      this._onDisplayCardTaken(card, player);
      const next = this.drawFromDeck(1)[0];
      if (next) this._pushToDisplay(next, true);
    } else {
      const idx = player.hand.findIndex(c => c.id === card.id);
      if (idx >= 0) player.hand.splice(idx, 1);
    }

    player.sponsors.push(card);
    this.onSound('sponsor');
    this.log(`🏛️ ${player.name} 打出赞助商【${card.name}】(等级 ${card.level})！`, 'highlight');

    if (card.immediateCoins) player.coins += card.immediateCoins;
    if (card.immediateXTokens) player.xTokens += card.immediateXTokens;
    const totalApp = (card.appeal || 0) + (card.immediateExtraAppeal || 0);
    if (totalApp > 0) this.gainAppeal(player, totalApp, card.name);
    if (card.conservation) this.gainConservation(player, card.conservation, card.name);
    if (card.rep) this.gainReputation(player, card.rep, card.name);

    return { ok: true, card };
  }

  // --------------------------------------------------------------------------
  // 协会行动与保护项目支持（含原版「放归野外 / 奇兽野化放归」机制）
  // --------------------------------------------------------------------------
  getAnimalReleaseSize(animal) {
    if (!animal) return 0;
    if ((animal.size || 0) > 0) return animal.size;
    if ((animal.seaSlots || 0) > 0) return animal.seaSlots;
    return 0; // 爱宠园动物 (reqPettingZoo: true, size: 0) 按原版规则无标准围栏格数，不可用于标准放归档位
  }

  animalMatchesReleaseProject(animal, project) {
    if (!animal || !project) return false;
    const relSize = this.getAnimalReleaseSize(animal);
    if (relSize <= 0) return false;
    const tags = Array.isArray(project.targetTags) && project.targetTags.length
      ? project.targetTags
      : (project.targetTag ? [project.targetTag] : []);
    if (!tags.length) return true;
    return tags.some(t => {
      if (animal.continent === t || animal.category === t) return true;
      if (Array.isArray(animal.extraTags) && animal.extraTags.includes(t)) return true;
      if (t === 'water' && ((animal.water || 0) > 0 || (animal.seaSlots || 0) > 0)) return true;
      if (t === 'rock' && (animal.rock || 0) > 0) return true;
      if (t === 'sea' && (animal.category === 'sea' || (animal.seaSlots || 0) > 0)) return true;
      return false;
    });
  }

  getEligibleReleaseAnimals(player, project, tierId = null) {
    if (!player || !project || project.checkMode !== 'release_animal') return [];
    const tier = tierId ? (project.tiers || []).find(t => t.id === tierId) : null;
    const minS = tier && tier.minSize !== undefined ? tier.minSize : 1;
    const maxS = tier && tier.maxSize !== undefined ? tier.maxSize : 99;
    return (player.zooAnimals || [])
      .filter(ani => {
        if (!this.animalMatchesReleaseProject(ani, project)) return false;
        const sz = this.getAnimalReleaseSize(ani);
        return sz >= minS && sz <= maxS;
      })
      .slice()
      .sort((a, b) => ((a.appeal || 0) - (b.appeal || 0)) || (this.getAnimalReleaseSize(b) - this.getAnimalReleaseSize(a)));
  }

  _releaseAnimalIntoWild(player, animalId) {
    const zIdx = (player.zooAnimals || []).findIndex(a => a.id === animalId);
    if (zIdx < 0) return null;
    const [animal] = player.zooAnimals.splice(zIdx, 1);

    // 腾空其入驻的围栏或特殊场馆舱位，立即恢复为空置可免费复用状态
    let freedBuilding = null;
    for (const bld of (player.buildings || [])) {
      const oIdx = (bld.occupants || []).findIndex(o => o.id === animal.id);
      if (oIdx >= 0) {
        bld.occupants.splice(oIdx, 1);
        if (bld.type === 'aviary') {
          bld.usedSlots = Math.max(0, (bld.usedSlots || 0) - (animal.aviarySlots || 1));
        } else if (bld.type === 'reptile_house') {
          bld.usedSlots = Math.max(0, (bld.usedSlots || 0) - (animal.reptileSlots || 1));
        } else if (bld.type === 'aquarium_small' || bld.type === 'aquarium_dome') {
          bld.usedSlots = Math.max(0, (bld.usedSlots || 0) - (animal.seaSlots || 1));
        } else {
          bld.usedSlots = bld.occupants.length;
        }
        freedBuilding = bld;
        break;
      }
    }

    // 原版规则：动物卡进入弃牌堆（永久失去其提供的所有图标），魅力轨倒退该卡基础魅力值
    this.state.discardPile.push(animal);
    const baseAppeal = animal.appeal || 0;
    const lostAppeal = Math.min(player.appeal, baseAppeal);
    player.appeal = Math.max(0, player.appeal - baseAppeal);

    const terms = this.getPack().preset.terms;
    const bldLabel = freedBuilding ? freedBuilding.name : '原围栏';
    this.log(
      `🌿 ${player.name} 将【${animal.name}】放归自然！腾空【${bldLabel}】供后续免费入驻（倒扣 -${lostAppeal} ${terms.appeal}，该卡移入弃牌堆并失去其图标）。`,
      'highlight'
    );
    return { animal, freedBuilding, buildingName: bldLabel, lostAppeal };
  }

  evaluateProjectMetric(player, project) {
    const pack = this.getPack();
    if (project.checkMode === 'release_animal') {
      return this.getEligibleReleaseAnimals(player, project).length;
    }
    if (project.checkMode === 'breeding_program') {
      return (project.tiers || []).filter(tier =>
        tier.partnerReq &&
        player.partners.includes(tier.partnerReq) &&
        this.countTag(player, tier.tagReq) >= (tier.tagNeed || 2)
      ).length;
    }
    if (project.checkMode === 'distinct_categories') {
      const cats = pack.marineExpansion
        ? ['predator', 'herbivore', 'bird', 'reptile', 'primate', 'bear', 'petting', 'sea']
        : ['predator', 'herbivore', 'bird', 'reptile', 'primate', 'bear', 'petting'];
      return cats.filter(c => this.countTag(player, c) > 0).length;
    }
    if (project.checkMode === 'distinct_continents') {
      const conts = Object.keys(pack.continents);
      return conts.filter(c => this.countTag(player, c) > 0).length;
    }
    if (project.checkMode === 'dual_tag_sum') {
      return (project.targetTags || []).reduce((acc, t) => acc + this.countTag(player, t), 0);
    }
    return this.countTag(player, project.targetTag);
  }

  getAvailableProjectTiers(player, project) {
    // 玩家在同一项目最多放 1 个标记
    const alreadySupported = Object.values(project.tierClaims || {}).some(arr => arr.includes(player.id));
    if (alreadySupported) return [];

    const singlePlayer = this.state.players.length === 1;
    if (project.checkMode === 'release_animal') {
      return (project.tiers || []).filter(tier => {
        const claimed = (project.tierClaims && project.tierClaims[tier.id]) || [];
        if (claimed.includes('__neutral__')) return false;
        if (!singlePlayer && claimed.length >= 1) return false;
        return this.getEligibleReleaseAnimals(player, project, tier.id).length > 0;
      });
    }
    if (project.checkMode === 'breeding_program') {
      return (project.tiers || []).filter(tier => {
        const claimed = (project.tierClaims && project.tierClaims[tier.id]) || [];
        if (claimed.includes('__neutral__')) return false;
        if (!singlePlayer && claimed.length >= 1) return false;
        return Boolean(
          tier.partnerReq &&
          player.partners.includes(tier.partnerReq) &&
          this.countTag(player, tier.tagReq) >= (tier.tagNeed || 2)
        );
      });
    }

    const val = this.evaluateProjectMetric(player, project);
    return project.tiers.filter(tier => {
      const claimed = (project.tierClaims && project.tierClaims[tier.id]) || [];
      if (claimed.includes('__neutral__')) return false;
      // 原版规则：同一档位仅限1个方块（2 人局基础项目另含 3 处中立封锁）
      if (!singlePlayer && claimed.length >= 1) return false;
      return val >= tier.need;
    });
  }

  // ==========================================================================
  // 行动卡正负面标记校验、双重连发 (Multiplier ×2)、催眠/额外行动连动 (bonusActionChain) 与五大核心行动入口
  // ==========================================================================
  _hasPendingOrActiveBonusChain(player) {
    if (this.state && this.state.bonusActionChain) return true;
    return Boolean(player && Array.isArray(player._pendingBonusChains) && player._pendingBonusChains.length > 0);
  }

  _activateNextBonusChain(player) {
    if (!player || !Array.isArray(player._pendingBonusChains) || player._pendingBonusChains.length === 0) {
      return false;
    }
    const nextChain = player._pendingBonusChains.shift();
    if (!nextChain) return false;
    this.state.bonusActionChain = nextChain;
    const pack = this.getPack();
    if (nextChain.kind === 'hypnosis') {
      const opp = this.getPlayer(nextChain.targetOpponentId);
      const actName = (pack.actionDefs[nextChain.actionId] || { name: nextChain.actionId }).name;
      this.log(`🌀 ${player.name} 进入【催眠】借用行动：可执行 ${opp ? opp.name : '对手'} 的【${actName}】（锁定基础强度 ${nextChain.lockedStrength}）！`, 'highlight');
    } else if (nextChain.kind === 'extra_action') {
      this.log(`⚡ ${player.name} 进入【果敢额外行动】：可立即免费再执行 1 次行动！`, 'highlight');
    }
    return true;
  }

  // 主动跳过【催眠 / 果敢额外行动】连动状态
  skipBonusActionChain() {
    const bChain = this.state && this.state.bonusActionChain;
    if (!bChain) return { ok: false, reason: '当前未处于催眠或额外行动连动状态' };
    const player = this.getPlayer(bChain.playerId) || this.getActivePlayer();
    const label = bChain.kind === 'hypnosis' ? '催眠借用行动' : '果敢额外行动';
    this.state.bonusActionChain = null;
    this.log(`⏭️ ${player.name} 跳过了本次【${label}】。`);
    if (this.state.pendingQueue.length === 0 && this._activateNextBonusChain(player)) {
      this.emitUpdate();
      return { ok: true };
    }
    if (this.state.breakCounter <= 0 && !this._hasPendingOrActiveBonusChain(player)) {
      this.triggerBreak();
    }
    this.finishTurn();
    return { ok: true };
  }

  _checkActionExecutionAllowed(player, actionId, xBoost = 0) {
    const chain = this.state && this.state.multiplierChain;
    if (chain && chain.playerId === player.id && chain.actionId !== actionId) {
      return {
        ok: false,
        reason: '正在执行【双重行动 (×2)】第 2 次行动，请继续执行当前行动或点击跳过第 2 次行动'
      };
    }
    const bChain = this.state && this.state.bonusActionChain;
    if (bChain && bChain.playerId === player.id) {
      if (bChain.kind === 'hypnosis' && bChain.actionId !== actionId) {
        return {
          ok: false,
          reason: '【催眠】借用行动生效中，请执行被催眠的行动卡或点击跳过催眠行动'
        };
      }
      if (bChain.kind === 'extra_action' && Array.isArray(bChain.allowedActions) && !bChain.allowedActions.includes(actionId)) {
        return {
          ok: false,
          reason: '【果敢额外行动】生效中，请选择允许的行动卡或点击跳过额外行动'
        };
      }
    }
    if (xBoost < 0) return { ok: false, reason: 'X标记数量无效' };
    if (xBoost > player.xTokens) return { ok: false, reason: 'X标记不足' };

    const effectiveStrength = this.getActionStrength(player, actionId, xBoost);
    let isConstricted = false;
    if (bChain && bChain.playerId === player.id && bChain.kind === 'hypnosis' && bChain.actionId === actionId) {
      const opp = this.getPlayer(bChain.targetOpponentId);
      const oppTok = opp ? this.ensureActionTokens(opp)[actionId] : null;
      isConstricted = Boolean(oppTok && oppTok.constriction);
    } else {
      const tok = this.ensureActionTokens(player)[actionId];
      isConstricted = Boolean(tok && tok.constriction);
    }
    if (effectiveStrength < 1) {
      return {
        ok: false,
        reason: isConstricted
          ? '该行动受【缠绕 (-2强度)】影响，当前有效强度不足 1，请补充 X 标记或将其移回 1 号位换取 X 标记以解除缠绕'
          : '当前行动有效强度不足 1，无法执行'
      };
    }
    return { ok: true, effectiveStrength };
  }

  _beginActionTokenUse(player, actionId, effectiveStrength) {
    const bChain = this.state && this.state.bonusActionChain;
    if (bChain && bChain.playerId === player.id && bChain.kind === 'hypnosis' && bChain.actionId === actionId) {
      // 催眠借用对手行动卡：不动玩家自身标记与槽位，清除对手该卡上的负面标记
      const opp = this.getPlayer(bChain.targetOpponentId);
      if (opp) {
        const oppTok = this.ensureActionTokens(opp)[actionId];
        if (oppTok) {
          oppTok.venom = false;
          oppTok.constriction = false;
        }
      }
      return {
        wasInChain: false,
        triggersMultiplier: false,
        hadVenom: false,
        hadConstriction: false,
        bonusChainKind: 'hypnosis',
        hypnosisOpponentId: bChain.targetOpponentId
      };
    }

    const bonusChainKind = (bChain && bChain.playerId === player.id) ? bChain.kind : null;
    if (bonusChainKind === 'extra_action') {
      this.state.bonusActionChain = null;
    }

    const tok = this.ensureActionTokens(player)[actionId];
    const chain = this.state && this.state.multiplierChain;
    const wasInChain = Boolean(chain && chain.playerId === player.id && chain.actionId === actionId);
    const hadMultiplier = Boolean(tok.multiplier);
    const hadConstriction = Boolean(tok.constriction);
    const hadVenom = Boolean(tok.venom);

    // 原版规则：同一张行动卡若同时带有负面标记 (venom / constriction)，无法触发 multiplier，先清除负面标记
    const triggersMultiplier = !wasInChain && hadMultiplier && !hadVenom && !hadConstriction;

    if (hadVenom) {
      tok.venom = false;
      player._clearedVenomThisTurn = true;
    }
    if (hadConstriction) {
      tok.constriction = false;
    }
    if (triggersMultiplier) {
      tok.multiplier = false;
      this.state.multiplierChain = {
        playerId: player.id,
        actionId,
        lockedStrength: effectiveStrength
      };
      const actName = (this.getPack().actionDefs[actionId] || { name: actionId }).name;
      this.log(`✨ ${player.name} 触发【${actName}】上的【双重行动 (×2)】（锁定强度 ${effectiveStrength}），本行动完成后可连续再执行 1 次！`, 'highlight');
    }

    return { wasInChain, triggersMultiplier, hadVenom, hadConstriction, bonusChainKind };
  }

  _completeActionExecution(player, actionId, preTok) {
    if (preTok && preTok.bonusChainKind === 'hypnosis') {
      const opp = this.getPlayer(preTok.hypnosisOpponentId);
      this.state.bonusActionChain = null;
      if (opp) {
        this._slideActionToSlot1Raw(opp, actionId);
      }
      if (this.state.pendingQueue.length === 0 && this._activateNextBonusChain(player)) {
        this.emitUpdate();
        return;
      }
      if (this.state.pendingQueue.length === 0 && this.state.breakCounter <= 0 && !this._hasPendingOrActiveBonusChain(player)) {
        this.triggerBreak();
      }
      this.finishTurn();
      return;
    }

    if (preTok && preTok.triggersMultiplier) {
      // 双重行动第 1 次完成：暂不滑回 1 号槽、暂不切换回合、暂缓休息至第 2 次结束后结算
      this.emitUpdate();
      return;
    }

    if (preTok && preTok.wasInChain) {
      this.state.multiplierChain = null;
    }
    this._slideActionToSlot1Raw(player, actionId);

    // 若本行动触发了催眠或果敢额外行动（且当前无待决弹窗），立即激活 bonusActionChain，暂不切下一位玩家
    if (this.state.pendingQueue.length === 0 && this._activateNextBonusChain(player)) {
      this.emitUpdate();
      return;
    }

    // 若待决弹窗结束后可能有 _pendingBonusChains（例如人类正在选 hypnosis_pick），延后在 _checkPostPendingTurnAdvance 处理
    if (this.state.pendingQueue.length === 0 && this.state.breakCounter <= 0 && !this._hasPendingOrActiveBonusChain(player)) {
      this.triggerBreak();
    }
    this.finishTurn();
  }

  // 主动跳过【双重行动 (×2)】第 2 次行动，收尾滑回 1 号槽并结算延迟休息与回合结束
  skipMultiplierChain() {
    const chain = this.state && this.state.multiplierChain;
    if (!chain) return { ok: false, reason: '当前未处于双重行动连发状态' };
    const player = this.getPlayer(chain.playerId) || this.getActivePlayer();
    const actId = chain.actionId;
    const actName = (this.getPack().actionDefs[actId] || { name: actId }).name;
    this.state.multiplierChain = null;
    this._slideActionToSlot1Raw(player, actId);
    this.log(`⏭️ ${player.name} 跳过【${actName}】的第 2 次双重行动，行动卡已滑回 1 号槽位。`);
    if (this.state.pendingQueue.length === 0 && this._activateNextBonusChain(player)) {
      this.emitUpdate();
      return { ok: true };
    }
    if (this.state.breakCounter <= 0 && !this._hasPendingOrActiveBonusChain(player)) {
      this.triggerBreak();
    }
    this.finishTurn();
    return { ok: true };
  }

  // 0. 任意行动卡放弃执行，改为置于1号位并拿取 +1 X标记（始终允许，同步清除其上全部标记）
  executeGainXToken(actionId) {
    const player = this.getActivePlayer();
    const chain = this.state && this.state.multiplierChain;
    if (chain && chain.playerId === player.id) {
      return {
        ok: false,
        reason: '正在执行【双重行动 (×2)】第 2 次行动，请继续执行当前行动或点击跳过第 2 次行动'
      };
    }
    const bChain = this.state && this.state.bonusActionChain;
    if (bChain && bChain.playerId === player.id) {
      if (bChain.kind === 'hypnosis') {
        return { ok: false, reason: '【催眠】借用行动不可换取 X 标记，请执行被催眠行动或点击跳过催眠行动' };
      }
      if (bChain.kind === 'extra_action') {
        this.state.bonusActionChain = null;
      }
    }
    const pack = this.getPack();
    const actName = (pack.actionDefs[actionId] || { name: actionId }).name;
    const terms = pack.preset.terms;
    const tok = this.ensureActionTokens(player)[actionId];
    const clearedNotes = [];
    if (tok) {
      if (tok.venom) {
        tok.venom = false;
        player._clearedVenomThisTurn = true;
        clearedNotes.push('毒液');
      }
      if (tok.constriction) {
        tok.constriction = false;
        clearedNotes.push('缠绕');
      }
      if (tok.multiplier) {
        tok.multiplier = false;
        clearedNotes.push('双重×2');
      }
    }
    player.xTokens += 1;
    this._slideActionToSlot1Raw(player, actionId);
    this.onSound('card');
    const clearDesc = clearedNotes.length ? `（已清除【${clearedNotes.join('/')}】标记）` : '';
    this.log(`✖️ ${player.name} 将【${actName}】移回 1 号位，换取 +1 ✖️ ${terms.xtoken}${clearDesc}。`);
    this._recordTurnSummary({
      kind: 'xtoken',
      actor: { id: player.id, name: player.name, avatar: player.avatar, color: player.color, isAI: player.isAI },
      title: `蓄力休整 · 换取 ${terms.xtoken}`,
      subtitle: `将【${actName}】移回 1 号槽位${clearDesc}，其余行动顺位推进`,
      visualType: 'icon',
      visualIcon: 'xtoken',
      deltas: [{ icon: 'xtoken', label: '+1 X', tone: 'violet' }]
    });
    this.finishTurn();
    return { ok: true };
  }

  // 1. 卡牌行动 (CARDS)
  executeCardsAction({ xBoost = 0, mode = 'draw', snapIndex = null }) {
    const player = this.getActivePlayer();
    const gate = this._checkActionExecutionAllowed(player, 'cards', xBoost);
    if (!gate.ok) return gate;

    const effectiveStrength = gate.effectiveStrength;
    const strength = Math.min(5, effectiveStrength);
    const upgraded = this.isActionUpgraded(player, 'cards');
    const table = upgraded ? CARDS_TABLE_L2[strength] : CARDS_TABLE_L1[strength];
    if (!table) return { ok: false, reason: '当前卡牌行动强度无效' };

    if (mode === 'snap') {
      if (!table.canSnap) return { ok: false, reason: '当前强度不可执行直接拿取(Snap)' };
      // 原版规则：Snap（截胡）无视声望范围限制，可免费从收藏夹 1~6 任意槽位直接拿取 1 张牌！
      if (snapIndex === null || snapIndex < 0 || snapIndex >= this.state.display.length || !this.state.display[snapIndex]) {
        return { ok: false, reason: '所选展示区槽位为空' };
      }
    }

    const before = this._snapshotRes(player);
    const preTok = this._beginActionTokenUse(player, 'cards', effectiveStrength);
    player.xTokens -= xBoost;
    this.onSound('card');

    let summaryMeta = null;
    if (mode === 'snap') {
      const picked = this.state.display.splice(snapIndex, 1)[0];
      this._onDisplayCardTaken(picked, player);
      player.hand.push(picked);
      const next = this.drawFromDeck(1)[0];
      if (next) this._pushToDisplay(next, true);
      this.log(`🃏 ${player.name} 执行【卡牌 ${strength}】截胡拿取了展示区的【${picked.name}】！`, 'highlight');
      summaryMeta = {
        kind: 'cards',
        title: `截胡展示卡 · ${picked.name}`,
        subtitle: `强度 ${strength} 无视声望范围免费拿取收藏夹卡牌`,
        visualType: 'card',
        visualUrl: picked.photoUrl,
        extraDeltas: [{ icon: 'cards', label: '+1 牌', tone: 'sky' }, { icon: 'coffee', label: '休 +2', tone: 'gold' }]
      };
    } else {
      const discardAfter = table.discardExisting > 0
        ? table.discardExisting
        : Math.max(0, (table.draw || 0) - (table.keep || 0));
      const reach = getReputationReach(player.reputation);
      const reachable = upgraded ? this.state.display.slice(0, reach).filter(Boolean) : [];

      if (upgraded && reachable.length > 0) {
        if (player.isAI) {
          const gained = [];
          // AI 最多从声望内收藏夹挑 1 张高分牌（>= 8），其余从牌库抽补齐
          const scoredDisp = reachable.map((c, idx) => ({ c, idx, score: this._scoreCardForAI(c) }));
          scoredDisp.sort((a, b) => b.score - a.score);
          const pickCap = Math.min(1, table.draw);
          if (pickCap > 0 && scoredDisp[0] && scoredDisp[0].score >= 8) {
            const pickCard = scoredDisp[0].c;
            const dIdx = this.state.display.findIndex(c => c && c.id === pickCard.id);
            if (dIdx >= 0) {
              const [taken] = this.state.display.splice(dIdx, 1);
              this._onDisplayCardTaken(taken, player);
              gained.push(taken);
            }
          }
          const deckNeed = Math.max(0, table.draw - gained.length);
          if (deckNeed > 0) {
            gained.push(...this.drawFromDeck(deckNeed));
          }
          while (this.state.display.length < 6) {
            const next = this.drawFromDeck(1)[0];
            if (!next) break;
            this._pushToDisplay(next, true);
          }
          player.hand.push(...gained);
          if (discardAfter > 0 && player.hand.length > 0) {
            const discCnt = Math.min(discardAfter, player.hand.length);
            player.hand.sort((a, b) => this._scoreCardForAI(b) - this._scoreCardForAI(a));
            const dropped = player.hand.splice(player.hand.length - discCnt, discCnt);
            this.state.discardPile.push(...dropped);
          }
          this.log(`📖 ${player.name} 执行【卡牌 II · 强度 ${strength}】混合抓取 ${gained.length} 张牌${discardAfter > 0 ? `并弃置 ${discardAfter} 张` : ''}。`);
        } else {
          const maxDisp = Math.min(table.draw, reachable.length);
          this.state.pendingQueue.push({
            id: this._nextDecisionId('cards_l2'),
            playerId: player.id,
            type: 'pick_pool_cards',
            subKind: 'cards_l2_display_pick',
            minPickCount: 0,
            maxPickCount: maxDisp,
            totalDrawCount: table.draw,
            discardAfter,
            reach,
            candidates: reachable.map(c => ({ ...c })),
            allowSkip: true,
            skipLabel: `全部从牌库抽 (${table.draw} 张)`,
            ctaLabel: '确认抓牌方案',
            title: `📖 卡牌 II (强度 ${strength})：可从声望内收藏夹 (1~${reach} 号槽) 自选 0~${maxDisp} 张，其余从牌库补足共 ${table.draw} 张`,
            subtitle: discardAfter > 0
              ? `抓满 ${table.draw} 张进入手牌后，将从全部手牌中自选弃置 ${discardAfter} 张牌`
              : `共获取 ${table.draw} 张卡牌加入手牌（无需弃牌）`
          });
          this.log(`📖 ${player.name} 启动【卡牌 II · 强度 ${strength}】混合抓牌（共 ${table.draw} 张${discardAfter > 0 ? `，随后弃 ${discardAfter} 张` : ''}）。`);
        }
      } else {
        const drawn = this.drawFromDeck(table.draw);
        player.hand.push(...drawn);
        if (discardAfter > 0 && player.hand.length > 0) {
          const discCnt = Math.min(discardAfter, player.hand.length);
          if (player.isAI) {
            player.hand.sort((a, b) => this._scoreCardForAI(b) - this._scoreCardForAI(a));
            const dropped = player.hand.splice(player.hand.length - discCnt, discCnt);
            this.state.discardPile.push(...dropped);
          } else {
            this.state.pendingQueue.push({
              id: this._nextDecisionId('cards_disc'),
              playerId: player.id,
              type: 'discard_to_limit',
              discardCount: discCnt,
              newCardIds: drawn.map(c => c.id),
              title: `📖 卡牌行动 (强度 ${strength} · 抽 ${drawn.length} 弃 ${discCnt})：请从全部手牌中选择弃置 ${discCnt} 张牌`
            });
          }
          this.log(`📖 ${player.name} 执行【卡牌 ${strength}】抽 ${drawn.length} 张入手，随后从手牌弃 ${discCnt} 张。`);
        } else {
          this.log(`📖 ${player.name} 执行【卡牌 ${strength}】抽取了 ${drawn.length} 张新牌！`);
        }
      }
      const keepDesc = discardAfter > 0 ? `抓 ${table.draw} 弃 ${discardAfter}` : `抓 ${table.draw} 张`;
      summaryMeta = {
        kind: 'cards',
        title: `卡牌行动 · ${keepDesc}`,
        subtitle: `规划蓝图并推进咖啡休息 2 格`,
        visualType: 'icon',
        visualIcon: 'cards',
        extraDeltas: [{ icon: 'cards', label: `+${Math.max(0, table.draw - discardAfter)} 牌`, tone: 'sky' }, { icon: 'coffee', label: '休 +2', tone: 'gold' }]
      };
    }

    const broke = this.advanceBreak(2, player, { deferToTurnEnd: this.state.pendingQueue.length > 0 });
    if (!broke && summaryMeta) {
      this._recordTurnSummary({
        kind: summaryMeta.kind,
        actor: { id: player.id, name: player.name, avatar: player.avatar, color: player.color, isAI: player.isAI },
        title: summaryMeta.title,
        subtitle: summaryMeta.subtitle,
        visualType: summaryMeta.visualType,
        visualUrl: summaryMeta.visualUrl || null,
        visualIcon: summaryMeta.visualIcon || null,
        deltas: this._diffResDeltas(before, this._snapshotRes(player), summaryMeta.extraDeltas || [])
      });
    }
    this._completeActionExecution(player, 'cards', preTok);
    return { ok: true };
  }

  // 2. 建造行动 (BUILD — 支持 I 级单建筑 与 II 级多建筑列表)
  executeBuildAction({ xBoost = 0, placements = [] }) {
    const player = this.getActivePlayer();
    const gate = this._checkActionExecutionAllowed(player, 'build', xBoost);
    if (!gate.ok) return gate;
    if (!placements || placements.length === 0) return { ok: false, reason: '请先在版图上放置建筑' };

    const strength = gate.effectiveStrength;
    const upgraded = this.isActionUpgraded(player, 'build');

    if (!upgraded && placements.length > 1) {
      return { ok: false, reason: '未升级建造II时每次行动限建 1 座建筑' };
    }

    // 建造 II 原版规则：同一次行动中不可建造两座相同类型的建筑
    const seenTypes = new Set();
    for (const pl of placements) {
      if (seenTypes.has(pl.buildingType)) {
        return { ok: false, reason: '建造 II 同一次行动不可建造两座相同类型的建筑' };
      }
      seenTypes.add(pl.buildingType);
    }

    const catalog = this.getPack().buildingCatalog;
    const totalSize = placements.reduce((sum, p) => {
      const cat = catalog.find(b => b.type === p.buildingType);
      return sum + (cat ? cat.size : 99);
    }, 0);

    if (totalSize > strength) {
      return { ok: false, reason: `建造总尺寸(${totalSize})超过当前行动强度(${strength})` };
    }

    // 先对首座建筑做合法性校验，避免校验失败前错误消耗标记
    const firstCheck = this.validateBuild(
      player,
      placements[0].buildingType,
      placements[0].anchorKey,
      placements[0].shapeVariant,
      placements[0].rotation,
      strength
    );
    if (!firstCheck.ok) return firstCheck;

    const before = this._snapshotRes(player);
    const builtCats = [];
    this._inExecuteBuild = true;
    try {
      for (const pl of placements) {
        const check = this.validateBuild(player, pl.buildingType, pl.anchorKey, pl.shapeVariant, pl.rotation, strength);
        if (!check.ok) return check;
        this.placeBuilding(player, pl.buildingType, pl.anchorKey, pl.shapeVariant, pl.rotation);
        builtCats.push(check.cat);
      }
    } finally {
      this._inExecuteBuild = false;
    }

    const preTok = this._beginActionTokenUse(player, 'build', strength);
    player.xTokens -= xBoost;
    this.recordMultiBuildSummary(player, builtCats, before);
    this._completeActionExecution(player, 'build', preTok);
    return { ok: true };
  }

  // 3. 动物行动 (ANIMALS — 支持打 1 或 2 只动物)
  executeAnimalsAction({ xBoost = 0, plays = [] }) {
    const player = this.getActivePlayer();
    const gate = this._checkActionExecutionAllowed(player, 'animals', xBoost);
    if (!gate.ok) return gate;
    if (!plays || plays.length === 0) return { ok: false, reason: '未选择要打出的动物' };

    const strength = gate.effectiveStrength;
    const upgraded = this.isActionUpgraded(player, 'animals');
    const maxAnimals = strength >= 5 ? 2 : strength >= 2 ? 1 : 0;

    if (maxAnimals === 0) {
      return { ok: false, reason: '动物行动在 1 号槽位时强度不足以打出动物，请使用 ✖️ 标记增强或等待滑移' };
    }
    if (plays.length > maxAnimals) {
      return { ok: false, reason: `当前强度最多可打出 ${maxAnimals} 只动物` };
    }

    // 整批只读原子前置校验：避免第 1 只已扣费/入栏/压入 pendingQueue 后第 2 只失败造成半落子污染
    const batchCheck = this.validateAnimalsBatch(player, plays);
    if (!batchCheck.ok) {
      return batchCheck;
    }

    const before = this._snapshotRes(player);
    const preTok = this._beginActionTokenUse(player, 'animals', strength);
    const playedAnimals = [];
    for (const item of plays) {
      const res = this.playAnimal(player, item.cardId, item.enclosureId, item.fromDisplayIndex ?? null);
      if (!res.ok) {
        if (playedAnimals.length > 0) {
          this.emitUpdate();
        }
        return res;
      }
      if (res.card) playedAnimals.push(res.card);
    }

    if (upgraded && strength >= 5) {
      this.gainReputation(player, 1, '动物II级强度5奖励');
    }

    player.xTokens -= xBoost;

    if (playedAnimals.length > 0) {
      const mainAni = playedAnimals[0];
      const names = playedAnimals.map(a => a.name).join('、');
      const abilitySub = playedAnimals
        .filter(a => a.ability)
        .map(a => `${a.ability.title}：${a.ability.desc}`)
        .join(' · ');
      this._recordTurnSummary({
        kind: 'animals',
        actor: { id: player.id, name: player.name, avatar: player.avatar, color: player.color, isAI: player.isAI },
        title: `引进 ${names}`,
        subtitle: abilitySub || '新物种顺利入驻园区生态栖息地',
        visualType: 'animal',
        visualUrl: `./assets/animals_cutout/${mainAni.cutoutId || mainAni.id}.png`,
        fallbackUrl: mainAni.photoUrl,
        deltas: this._diffResDeltas(before, this._snapshotRes(player))
      });
    }

    this._completeActionExecution(player, 'animals', preTok);
    return { ok: true };
  }

  // 4. 协会行动 (ASSOCIATION)
  executeAssociationAction({ xBoost = 0, taskType, targetId = null, tierId = null, fromHandCardId = null, releaseAnimalId = null, donate = false }) {
    const player = this.getActivePlayer();
    const gate = this._checkActionExecutionAllowed(player, 'association', xBoost);
    if (!gate.ok) return gate;

    const strength = gate.effectiveStrength;
    const upgraded = this.isActionUpgraded(player, 'association');

    const taskCostMap = { rep2: 2, partner: 3, university: 4, project: 5 };
    const reqStr = taskCostMap[taskType] || 99;
    if (strength < reqStr) {
      return { ok: false, reason: `该协会任务需要强度 ≥ ${reqStr}（当前 ${strength}）` };
    }

    const sameTaskCount = player.assocTasksUsedThisBreak.filter(t => t === taskType).length;
    if (sameTaskCount >= 2) {
      return {
        ok: false,
        reason: '同一休息周期内同一项协会任务最多执行 2 次（第 1 次 1 名员工，第 2 次 2 名员工）'
      };
    }
    const repeatPenalty = sameTaskCount >= 1 ? 2 : 1;
    if (player.availableWorkers < repeatPenalty) {
      return {
        ok: false,
        reason: repeatPenalty === 2
          ? '本轮已执行过该同类任务，再次派遣需 2 名可用协会员工'
          : '没有可用的协会员工（请等待咖啡休息阶段员工归来）'
      };
    }

    const before = this._snapshotRes(player);
    let assocMeta = null;

    if (taskType === 'rep2') {
      const pack = this.getPack();
      const terms = pack.preset.terms;
      const cardsName = (pack.actionDefs.cards && pack.actionDefs.cards.name) || '卡牌';
      const cardsUp = this.isActionUpgraded(player, 'cards');
      if (!cardsUp && player.reputation >= 9) {
        return {
          ok: false,
          reason: `当前${terms.reputation}已卡在上限 9 点，需先升级【${cardsName} II】才可突破至 10~15`
        };
      }
      player.availableWorkers -= repeatPenalty;
      player.assocTasksUsedThisBreak.push('rep2');
      this.gainReputation(player, 2, '派遣协会代表参加国际学术会议');
      assocMeta = {
        title: '协会 · 国际学术交流',
        subtitle: (cardsUp && before.reputation >= 15)
          ? '声望已满 15 点，溢出部分 1:1 转化为魅力收益'
          : '提升国际声誉，拓展展示区可触及范围',
        visualType: 'icon',
        visualIcon: 'reputation'
      };
    } else if (taskType === 'partner') {
      const pack = this.getPack();
      const terms = pack.preset.terms;
      const partnerDef = pack.continents[targetId];
      if (!targetId || !partnerDef) return { ok: false, reason: `请选择${terms.partners}` };
      if (player.partners.includes(targetId)) return { ok: false, reason: `你已拥有该${terms.partners}` };
      if (player.partners.length >= 4) return { ok: false, reason: `${terms.partners}槽位已满 (4/4)` };
      if ((this.state.partnerPool[targetId] || 0) <= 0) {
        const taken = this.state.partnerTakenThisBreak && this.state.partnerTakenThisBreak[targetId];
        return {
          ok: false,
          reason: taken
            ? `本轮【${partnerDef.name}】已被 ${taken.name} 抢先缔结，需等下次${terms.breakName}阶段补回`
            : `该${terms.partners}名额已全部签满`
        };
      }
      if (player.partners.length === 2 && !Object.values(player.actionUpgrades).some(Boolean)) {
        return { ok: false, reason: `签订第 3 座${terms.partners}前，需至少已升级 1 张行动卡` };
      }

      this.state.partnerPool[targetId] = 0;
      if (!this.state.partnerTakenThisBreak) this.state.partnerTakenThisBreak = {};
      this.state.partnerTakenThisBreak[targetId] = { id: player.id, name: player.name, color: player.color };
      player.availableWorkers -= repeatPenalty;
      player.assocTasksUsedThisBreak.push('partner');
      player.partners.push(targetId);
      this.log(`🌍 ${player.name} 抢先与【${partnerDef.name}】缔结${terms.partners}！（今后${partnerDef.name}${terms.animalUnit}减免 3💰；本轮版图名额空缺，下次${terms.breakName}补回）`, 'highlight');

      if (player.partners.length === 2) {
        this._enqueueUpgradeCard(player, `缔结第 2 座${terms.partners}奖励：升级 1 张行动卡`);
      }
      assocMeta = {
        title: `缔结 · ${partnerDef.name}`,
        subtitle: `今后引进${partnerDef.name}${terms.animalUnit}费用永久 -3 ${terms.coin}`,
        visualType: 'icon',
        visualIcon: targetId
      };
    } else if (taskType === 'university') {
      const pack = this.getPack();
      const terms = pack.preset.terms;
      const uni = pack.universities.find(u => u.id === targetId);
      if (!uni) return { ok: false, reason: `请选择${terms.universities}` };
      if (player.universities.includes(uni.id)) return { ok: false, reason: `你已与该${terms.universities}建立合作` };
      if (player.universities.length >= 3) return { ok: false, reason: `${terms.universities}槽位已满 (3/3)` };
      if ((this.state.uniPool[uni.id] || 0) <= 0) {
        const taken = this.state.uniTakenThisBreak && this.state.uniTakenThisBreak[uni.id];
        return {
          ok: false,
          reason: taken
            ? `本轮【${uni.name}】已被 ${taken.name} 抢先签约，需等下次${terms.breakName}阶段补回`
            : `该${terms.universities}名额已全部签满`
        };
      }

      this.state.uniPool[uni.id] = 0;
      if (!this.state.uniTakenThisBreak) this.state.uniTakenThisBreak = {};
      this.state.uniTakenThisBreak[uni.id] = { id: player.id, name: player.name, color: player.color };
      player.availableWorkers -= repeatPenalty;
      player.assocTasksUsedThisBreak.push('university');
      player.universities.push(uni.id);
      if (uni.handLimit > player.handLimit) player.handLimit = uni.handLimit;
      this.log(`🎓 ${player.name} 抢先与【${uni.name}】签署科研合作协议！（本轮版图名额空缺，下次${terms.breakName}补回）`, 'highlight');
      if (uni.rep > 0) this.gainReputation(player, uni.rep, uni.name);

      if (player.universities.length === 2) {
        this._enqueueUpgradeCard(player, `签署第 2 所${terms.universities}奖励：升级 1 张行动卡`);
      }
      assocMeta = {
        title: `签约 · ${uni.name}`,
        subtitle: uni.desc,
        visualType: 'icon',
        visualIcon: 'university'
      };
    } else if (taskType === 'project') {
      let project = null;
      let chosenTier = null;
      let evictedName = null;
      let releaseSummary = null;
      if (fromHandCardId) {
        const hIdx = player.hand.findIndex(c => c.id === fromHandCardId && c.type === 'project');
        if (hIdx < 0) return { ok: false, reason: '手牌中未找到该保护项目卡' };
        const rawHandProj = player.hand[hIdx];
        if (this.state.activeProjects.some(p => p.id === rawHandProj.id || p.name === rawHandProj.name)) {
          return { ok: false, reason: '协会公共保护区已存在同名保护项目，请直接支持桌面上的公共项目' };
        }
        project = {
          ...rawHandProj,
          tierClaims: { t3: [], t2: [], t1: [] }
        };
        const tiers = this.getAvailableProjectTiers(player, project);
        chosenTier = tiers.find(t => t.id === tierId) || tiers[0];
        if (!chosenTier) {
          return {
            ok: false,
            reason: project.checkMode === 'release_animal'
              ? '园区内尚无符合该放归项目标识与体型要求的已入驻动物'
              : project.checkMode === 'breeding_program'
                ? '尚未拥有对应大洲合作动物园/学院结盟或该类别标识不足 2 个'
                : '尚未满足该保护项目的任何档位标识需求'
          };
        }
        if (project.checkMode === 'release_animal') {
          const eligible = this.getEligibleReleaseAnimals(player, project, chosenTier.id);
          if (!eligible.length) return { ok: false, reason: '园区内没有符合该放归档位体型的动物' };
          const chosenAni = (releaseAnimalId && eligible.find(a => a.id === releaseAnimalId)) || eligible[0];
          releaseSummary = this._releaseAnimalIntoWild(player, chosenAni.id);
        }

        player.hand.splice(hIdx, 1);
        // 原版规则：手牌打出的新保护项目置于公共项目区最左侧（1号槽），超上限（1~3人局3项、4人局4项）时将最右侧最老项目移回游戏盒（绝不进弃牌堆）
        this.state.activeProjects.unshift(project);
        this._claimProjectTier(player, project, chosenTier);
        const maxPublic = this.getMaxPublicProjects();
        while (this.state.activeProjects.length > maxPublic) {
          const evicted = this.state.activeProjects.pop();
          if (evicted) {
            if (!Array.isArray(this.state.removedProjects)) this.state.removedProjects = [];
            this.state.removedProjects.push(evicted.id);
            evictedName = evicted.name;
            this.log(`📦 协会公共保护区已满（上限 ${maxPublic} 项）：最右侧旧项目【${evicted.name}】按原版规则移回游戏盒（不进入弃牌堆）。`);
          }
        }
      } else {
        project = this.state.activeProjects.find(p => p.id === targetId);
        if (!project) return { ok: false, reason: '请选择要支持的保护项目' };
        const tiers = this.getAvailableProjectTiers(player, project);
        chosenTier = tiers.find(t => t.id === tierId) || tiers[0];
        if (!chosenTier) {
          return {
            ok: false,
            reason: project.checkMode === 'release_animal'
              ? '园区内没有符合所选放归档位体型的动物，或该档位已被占据'
              : project.checkMode === 'breeding_program'
                ? '尚未拥有对应大洲合作动物园/学院结盟、该类别标识不足 2 个或该档位已被占据'
                : '尚未满足该保护项目所选档位需求或该档位已被占据'
          };
        }
        if (project.checkMode === 'release_animal') {
          const eligible = this.getEligibleReleaseAnimals(player, project, chosenTier.id);
          if (!eligible.length) return { ok: false, reason: '园区内没有符合所选放归档位体型的动物' };
          const chosenAni = (releaseAnimalId && eligible.find(a => a.id === releaseAnimalId)) || eligible[0];
          releaseSummary = this._releaseAnimalIntoWild(player, chosenAni.id);
        }
        this._claimProjectTier(player, project, chosenTier);
      }

      player.availableWorkers -= repeatPenalty;
      player.assocTasksUsedThisBreak.push('project');
      const relNote = releaseSummary
        ? `放归【${releaseSummary.animal.name}】腾空${releaseSummary.buildingName}（-${releaseSummary.lostAppeal}${this.getPack().preset.terms.appeal}）`
        : `达成档位【${chosenTier.label}】`;
      assocMeta = {
        title: `${project.checkMode === 'release_animal' ? '野化放归' : '支持保护项目'} · ${project.name}`,
        subtitle: evictedName
          ? `${relNote}（旧项目【${evictedName}】已挤出移回游戏盒）`
          : `${relNote}并解锁园区保护奖励`,
        visualType: 'card',
        visualUrl: releaseSummary ? (releaseSummary.animal.photoUrl || project.photoUrl) : project.photoUrl
      };
    } else {
      return { ok: false, reason: '未知的协会任务类型' };
    }

    // 协会 II 级特权：捐款换取 +1 保护点；5 个单占方块槽位内解锁 1 项版图左侧奖励，5 格全满后溢出 12 金币仅 +1 保护点不解锁版图
    if (upgraded) {
      const donInfo = this.getNextDonationInfo();
      const dCost = donInfo.cost;
      if (player.isAI) {
        if (donate && player.coins >= dCost) {
          player.coins -= dCost;
          if (!donInfo.isOverflow && donInfo.slotIndex >= 0 && Array.isArray(this.state.donationSlots)) {
            this.state.donationSlots[donInfo.slotIndex].claimedBy = player.id;
            this.state.donationIndex = this.state.donationSlots.filter(s => s.claimedBy).length;
            this.gainConservation(player, 1, `向野生动物基金会捐款 ${dCost}💰`);
            const availableBonuses = this.getConservationUnlockPool().filter(b => !player.unlockedBonuses.includes(b.id));
            if (availableBonuses.length > 0) {
              const pickId = this._pickAiConservationBonus(player, availableBonuses);
              this._applyConservationUnlockBonus(player, pickId);
            }
          } else {
            this.state.donationIndex = Math.max(this.state.donationIndex + 1, DONATION_COSTS.length + 1);
            this.gainConservation(player, 1, `向野生动物基金会溢出捐款 ${dCost}💰（仅 +1 保护点，不解锁版图奖励）`);
          }
        }
      } else {
        const allRemainingBonuses = this.getConservationUnlockPool().filter(b => !player.unlockedBonuses.includes(b.id));
        const potentialCoinGain = taskType === 'project'
          ? (allRemainingBonuses.some(b => b.id === 'coins_12') ? 12 : (allRemainingBonuses.some(b => b.id === 'rec_coins_5') ? 5 : 0))
          : 0;
        if (player.coins + potentialCoinGain >= dCost) {
          this.state.pendingQueue.push({
            id: this._nextDecisionId('assoc_donate'),
            playerId: player.id,
            type: 'assoc_donation',
            cost: dCost,
            slotIndex: donInfo.slotIndex,
            isOverflow: donInfo.isOverflow,
            unlocksBoardBonus: donInfo.unlocksBoardBonus,
            options: donInfo.unlocksBoardBonus ? allRemainingBonuses : [],
            title: '🛡️ 协会 II 捐款特权 · 是否向基金会捐款？'
          });
        }
      }
    }

    const preTok = this._beginActionTokenUse(player, 'association', strength);
    player.xTokens -= xBoost;
    this.onSound('worker');
    if (assocMeta) {
      this._recordTurnSummary({
        kind: 'association',
        actor: { id: player.id, name: player.name, avatar: player.avatar, color: player.color, isAI: player.isAI },
        title: assocMeta.title,
        subtitle: assocMeta.subtitle,
        visualType: assocMeta.visualType,
        visualUrl: assocMeta.visualUrl || null,
        visualIcon: assocMeta.visualIcon || null,
        deltas: this._diffResDeltas(before, this._snapshotRes(player))
      });
    }
    this._completeActionExecution(player, 'association', preTok);
    return { ok: true };
  }

  _pickAiConservationBonus(player, availableBonuses) {
    if (player.totalWorkers < 3 && availableBonuses.some(b => b.id === 'gain_worker')) {
      return 'gain_worker';
    }
    const isLate = this.state.breaksCount >= 2 || this.state.finalRoundTriggered;
    const pref = isLate
      ? ['coins_12', 'x_tokens_3', 'rec_pouch_appeal', 'rec_snap', 'rec_coins_5', 'gain_worker', 'rec_enc_2']
      : ['rec_coins_5', 'rec_enc_2', 'rec_snap', 'rec_pouch_appeal', 'gain_worker', 'coins_12', 'x_tokens_3'];
    return pref.find(id => availableBonuses.some(b => b.id === id)) || availableBonuses[0].id;
  }

  _claimProjectTier(player, project, tier) {
    project.tierClaims[tier.id].push(player.id);
    player.supportedProjectsCount += 1;
    this.log(`🛡️ ${player.name} 支持保护项目【${project.name} · ${tier.label}】，赢得 +${tier.conservation} 🛡️ 保护点数！`, 'highlight');
    this.gainConservation(player, tier.conservation, `支持${project.name}`);
    if (tier.rep > 0) {
      this.gainReputation(player, tier.rep, `放归奖励(${project.name})`);
    }

    if (this.hasSponsorPassive(player, 'project_cashback')) {
      player.coins += 3;
      this.log(`💰 ${player.name} 触发世界自然保护信托返还 +3 💰！`);
    }

    // 解锁版图左侧 7 槽位保护奖励（4 格紫色每轮休息持续奖励 + 3 格黄色一次性即时奖励）
    const availableBonuses = this.getConservationUnlockPool().filter(b => !player.unlockedBonuses.includes(b.id));
    if (availableBonuses.length > 0) {
      if (player.isAI) {
        const pickId = this._pickAiConservationBonus(player, availableBonuses);
        this._applyConservationUnlockBonus(player, pickId);
      } else {
        this.state.pendingQueue.push({
          id: this._nextDecisionId('cons_unl'),
          playerId: player.id,
          type: 'conservation_unlock',
          options: availableBonuses,
          title: `🛡️ 支持保护项目成功！请选择解锁 1 项版图左侧保护奖励`
        });
      }
    }
  }

  _applyConservationUnlockBonus(player, bonusId) {
    const canonicalId = LEGACY_UNLOCK_BONUS_ALIASES[bonusId] || bonusId;
    if (player.unlockedBonuses.includes(canonicalId)) return;
    player.unlockedBonuses.push(canonicalId);
    switch (canonicalId) {
      case 'rec_coins_5':
        player.coins += 5;
        this.log(`🟣 ${player.name} 解锁版图每轮奖励【每轮 +5 💰】：立即获得 +5 💰，此后每次休息重复领取！`, 'highlight');
        break;
      case 'rec_snap':
        this.log(`🟣 ${player.name} 解锁版图每轮奖励【每轮免费截胡 1 牌】：立即触发 1 次，此后每次休息重复触发！`, 'highlight');
        if (this.state.display.length === 0) {
          player.hand.push(...this.drawFromDeck(1));
          this.log(`🃏 ${player.name} 收藏夹为空，改为从牌库抽取 1 张牌。`);
        } else {
          this._enqueueSnappingStep(player, 1, '版图紫槽【每轮免费截胡】', false);
        }
        break;
      case 'rec_enc_2':
        this.log(`🟣 ${player.name} 解锁版图每轮奖励【每轮免费 2 格围栏】：立即触发 1 次，此后每次休息重复触发！`, 'highlight');
        this._enqueueFreeSize2EnclosureStep(player, '版图紫槽【每轮免费 2 格围栏】');
        break;
      case 'rec_pouch_appeal':
        this.log(`🟣 ${player.name} 解锁版图每轮奖励【每轮育儿袋 +2 魅力】：立即触发 1 次，此后每次休息重复触发！`, 'highlight');
        this._triggerRecurringPouchStep(player, '版图紫槽【每轮育儿袋 +2 魅力】');
        break;
      case 'gain_worker':
        this._grantWorker(player, '保护项目版图即时奖励');
        break;
      case 'coins_12':
        player.coins += 12;
        this.log(`⚡ ${player.name} 解锁版图即时奖励【一次性 +12 💰】！`, 'highlight');
        break;
      case 'x_tokens_3':
        player.xTokens += 3;
        this.log(`⚡ ${player.name} 解锁版图即时奖励【一次性 +3 ✖️ 标记】！`, 'highlight');
        break;
      case 'upgrade_card':
        this._enqueueUpgradeCard(player, '保护项目版图解锁奖励');
        break;
      default:
        break;
    }
  }

  // 5. 赞助商行动 (SPONSORS — 出牌 或 推进咖啡休息换钱)
  executeSponsorsAction({ xBoost = 0, mode = 'break', cardId = null, fromDisplayIndex = null }) {
    const player = this.getActivePlayer();
    const gate = this._checkActionExecutionAllowed(player, 'sponsors', xBoost);
    if (!gate.ok) return gate;

    const strength = gate.effectiveStrength;
    const upgraded = this.isActionUpgraded(player, 'sponsors');
    const before = this._snapshotRes(player);

    if (mode === 'break') {
      const preTok = this._beginActionTokenUse(player, 'sponsors', strength);
      const gained = upgraded ? strength * 2 : strength;
      player.coins += gained;
      player.xTokens -= xBoost;
      this.onSound('coin');
      this.log(`💰 ${player.name} 执行【赞助商筹资 ${strength}】获得 +${gained} 💰 金币！`);
      const broke = this.advanceBreak(strength, player.name);
      if (!broke) {
        this._recordTurnSummary({
          kind: 'sponsors',
          actor: { id: player.id, name: player.name, avatar: player.avatar, color: player.color, isAI: player.isAI },
          title: `赞助筹资 · 推进休息 ${strength} 格`,
          subtitle: `获得赞助资金补充，加速咖啡休息到来`,
          visualType: 'coffee',
          visualIcon: 'coffee',
          deltas: this._diffResDeltas(before, this._snapshotRes(player), [{ icon: 'coffee', label: `休 +${strength}`, tone: 'gold' }])
        });
      }
      this._completeActionExecution(player, 'sponsors', preTok);
      return { ok: true };
    }

    const res = this.playSponsor(player, cardId, strength, fromDisplayIndex);
    if (!res.ok) return res;

    const preTok = this._beginActionTokenUse(player, 'sponsors', strength);
    player.xTokens -= xBoost;
    if (res.card) {
      this._recordTurnSummary({
        kind: 'sponsors',
        actor: { id: player.id, name: player.name, avatar: player.avatar, color: player.color, isAI: player.isAI },
        title: `打出赞助商 · ${res.card.name}`,
        subtitle: res.card.incomeText || res.card.effectText || '启用现代赞助机构增益',
        visualType: 'card',
        visualUrl: res.card.photoUrl,
        deltas: this._diffResDeltas(before, this._snapshotRes(player))
      });
    }
    this._completeActionExecution(player, 'sponsors', preTok);
    return { ok: true };
  }

  // --------------------------------------------------------------------------
  // 处理人类玩家的弹窗选择队列 (pendingQueue)
  // --------------------------------------------------------------------------
  resolvePendingDecision(decisionId, payload = {}) {
    const idx = this.state.pendingQueue.findIndex(d => d.id === decisionId);
    if (idx < 0) return { ok: false };
    const item = this.state.pendingQueue[idx];
    const player = this.getPlayer(item.playerId);
    const safePayload = payload || {};

    if (!player) {
      this.state.pendingQueue.splice(idx, 1);
      this._pruneInvalidPendingDecisions();
      this._checkPostPendingTurnAdvance();
      this.emitUpdate();
      return { ok: true };
    }

    if (item.type === 'initial_draft') {
      const selectedIds = safePayload.selectedIds || [];
      const clampedKeep = Math.min(item.keepCount || 0, player.hand.length);
      if (clampedKeep > 0 && selectedIds.length !== clampedKeep) {
        return { ok: false, reason: `请选择 ${clampedKeep} 张起手牌` };
      }
      const kept = player.hand.filter(c => selectedIds.includes(c.id));
      const dropped = player.hand.filter(c => !selectedIds.includes(c.id));
      player.hand = kept;
      player.needsInitialMulligan = false;
      this.state.discardPile.push(...dropped);
      this.log(`🃏 ${player.name} 完成了起手 ${kept.length} 张蓝图规划。`);
    } else if (item.type === 'upgrade_action') {
      if (safePayload.actionId && !player.actionUpgrades[safePayload.actionId] && this.canUpgradeMore(player)) {
        this.upgradeActionCard(player, safePayload.actionId, item.title);
      } else {
        const maxUpg = this.getMaxUpgrades();
        player.coins += 4;
        this.log(`💰 ${player.name} 已达行动卡升级上限 (${player.upgradeCount}/${maxUpg})，领取 +4 💰 补偿！`, 'highlight');
      }
    } else if (item.type === 'milestone_choice') {
      const choice = safePayload.choice;
      if (choice === 'upgrade') {
        this.state.pendingQueue.splice(idx, 1);
        this._enqueueUpgradeCard(player, item.title);
        this._pruneInvalidPendingDecisions();
        this._checkPostPendingTurnAdvance();
        this.emitUpdate();
        return { ok: true };
      } else if (choice && String(choice).startsWith('bt_')) {
        const pools = this.state.conservationBonusTiles || { c5: [], c8: [] };
        const keyTiles = (item.milestoneKey && pools[item.milestoneKey]) ? pools[item.milestoneKey] : [...(pools.c5 || []), ...(pools.c8 || [])];
        const tile = keyTiles.find(t => t && t.id === choice);
        if (!tile || tile.claimedBy) {
          if (item.milestoneKey && pools[item.milestoneKey]) {
            item.tiles = pools[item.milestoneKey].map(t => ({ ...t }));
            item.options = [...pools[item.milestoneKey].filter(t => !t.claimedBy).map(t => t.id), 'coins5'];
          }
          return { ok: false, reason: '该保护轨奖励板块已被其他玩家抢占，请改选其余板块或 +5 金币' };
        }
        this.state.pendingQueue.splice(idx, 1);
        tile.claimedBy = player.id;
        this.log(`🏅 ${player.name}（${item.title}）抢占公共奖励板块【${tile.name}】！`, 'highlight');
        this._applyConservationBonusTile(player, tile, item.title);
        this._pruneInvalidPendingDecisions();
        this._checkPostPendingTurnAdvance();
        this.emitUpdate();
        return { ok: true };
      } else if (choice === 'worker') {
        this._grantWorker(player, item.title);
      } else if (choice === 'coins5') {
        player.coins += 5;
        this.log(`💰 ${player.name} 选择获得 +5 💰 金币。`);
      } else if (choice === 'coins5_x') {
        player.coins += 5;
        player.xTokens += 1;
        this.log(`💰 ${player.name} 选择获得 +5 💰 与 +1 ✖️ 标记。`);
      } else if (choice === 'rep2_draw1') {
        this.gainReputation(player, 2, '保护轨 5 点里程碑');
        const drawn = this.drawFromDeck(1);
        player.hand.push(...drawn);
        this.log(`📖 ${player.name} 选择获得 +2 📖 声望并免费抽 1 张牌！`, 'highlight');
      } else if (choice === 'appeal3_coins3') {
        this.gainAppeal(player, 3, '保护轨 8 点里程碑');
        player.coins += 3;
        this.log(`🎟️ ${player.name} 选择获得 +3 🎟️ 魅力与 +3 💰 金币！`, 'highlight');
      } else {
        player.coins += 4;
        this.log(`💰 ${player.name} 领取 +4 💰 里程碑补偿。`);
      }
    } else if (item.type === 'conservation_unlock') {
      if (safePayload.bonusId) {
        this._applyConservationUnlockBonus(player, safePayload.bonusId);
      } else {
        player.coins += 4;
        this.log(`💰 ${player.name} 领取 +4 💰 版图保护奖励补偿。`);
      }
    } else if (item.type === 'assoc_donation') {
      if (safePayload.donate) {
        const donInfo = this.getNextDonationInfo();
        const dCost = donInfo.cost;
        if (player.coins < dCost) {
          return { ok: false, reason: `金币不足（需要 ${dCost} 金币）` };
        }
        let chosenBonusId = null;
        if (donInfo.unlocksBoardBonus) {
          const availBonuses = this.getConservationUnlockPool().filter(b => !player.unlockedBonuses.includes(b.id));
          if (availBonuses.length > 0) {
            const candidateId = LEGACY_UNLOCK_BONUS_ALIASES[safePayload.bonusId] || safePayload.bonusId;
            if (!candidateId || !availBonuses.some(b => b.id === candidateId)) {
              return { ok: false, reason: '请先选择 1 项版图左侧每轮或即时奖励' };
            }
            chosenBonusId = candidateId;
          }
        }
        this.state.pendingQueue.splice(idx, 1);
        player.coins -= dCost;
        this.onSound('coin');
        if (!donInfo.isOverflow && donInfo.slotIndex >= 0 && Array.isArray(this.state.donationSlots)) {
          this.state.donationSlots[donInfo.slotIndex].claimedBy = player.id;
          this.state.donationIndex = this.state.donationSlots.filter(s => s.claimedBy).length;
          this.gainConservation(player, 1, `向野生动物基金会捐款 ${dCost}💰`);
          if (chosenBonusId) {
            this._applyConservationUnlockBonus(player, chosenBonusId);
          }
        } else {
          this.state.donationIndex = Math.max(this.state.donationIndex + 1, DONATION_COSTS.length + 1);
          this.gainConservation(player, 1, `向野生动物基金会溢出捐款 ${dCost}💰（仅 +1 保护点，不解锁版图奖励）`);
        }
        if (this.state.lastTurnSummary && this.state.lastTurnSummary.kind === 'association' && this.state.lastTurnSummary.actor && this.state.lastTurnSummary.actor.id === player.id) {
          this.state.lastTurnSummary.subtitle = `${this.state.lastTurnSummary.subtitle || ''} · ${donInfo.isOverflow ? '溢出捐款' : '捐款'} -${dCost} 换 +1 保护`.replace(/^\s*·\s*/, '');
        }
        this._pruneInvalidPendingDecisions();
        this._checkPostPendingTurnAdvance();
        this.emitUpdate();
        return { ok: true };
      }
    } else if (item.type === 'clever_slide') {
      if (safePayload.actionId) {
        const actName = (this.getPack().actionDefs[safePayload.actionId] || { name: safePayload.actionId }).name;
        this._slideActionToSlot1Raw(player, safePayload.actionId);
        this.log(`🦊 ${player.name} 发动【机敏】将【${actName}】滑移至 1 号槽位！`);
      }
    } else if (item.type === 'discard_final_card') {
      this._syncPlayerFinalCard(player);
      const discardId = safePayload.optionId || safePayload.cardId || safePayload.finalCardId;
      if (Array.isArray(player.finalCards) && player.finalCards.length > 1) {
        const dropIdx = player.finalCards.findIndex(fc => fc.id === discardId);
        if (dropIdx < 0) {
          return { ok: false, reason: '请选择要舍弃的 1 张终局计分卡' };
        }
        const [dropped] = player.finalCards.splice(dropIdx, 1);
        this._syncPlayerFinalCard(player);
        this.log(
          `🏆 ${player.name} 舍弃了终局计分卡【${dropped.name}】，锁定保留【${player.finalCard ? player.finalCard.name : ''}】参与终局计分！`,
          'highlight'
        );
      }
    } else if (item.type === 'place_multiplier_token') {
      const tok = this.ensureActionTokens(player);
      const pack = this.getPack();
      const chosenId = safePayload.optionId || safePayload.actionId;
      const isClean = aid => ACTION_IDS.includes(aid) && !tok[aid].multiplier && !tok[aid].constriction && !tok[aid].venom;
      const targetId = isClean(chosenId) ? chosenId : ACTION_IDS.find(isClean);
      if (targetId) {
        tok[targetId].multiplier = true;
        const actName = (pack.actionDefs[targetId] || { name: targetId }).name;
        this.log(`✨ ${player.name} 在【${actName}】行动卡上放置了【双重 (×2)】标记！`, 'highlight');
      } else {
        player.xTokens += 1;
        this.log(`✖️ ${player.name} 所有行动卡均已有标记，改为获得 +1 ✖️ 补偿！`, 'highlight');
      }
    } else if (item.type === 'pick_pool_cards') {
      const skipped = Boolean(safePayload.skipped);
      const selectedIds = Array.isArray(safePayload.selectedCardIds)
        ? safePayload.selectedCardIds
        : (Array.isArray(safePayload.selectedIds) ? safePayload.selectedIds : []);
      const cands = Array.isArray(item.candidates) ? item.candidates : [];
      const minNeed = item.minPickCount !== undefined
        ? Math.min(Math.max(0, item.minPickCount), cands.length)
        : Math.min(Math.max(1, item.pickCount || 1), cands.length);
      const maxCap = item.maxPickCount !== undefined
        ? Math.min(Math.max(minNeed, item.maxPickCount), cands.length)
        : minNeed;

      if (!skipped && (selectedIds.length < minNeed || selectedIds.length > maxCap)) {
        return {
          ok: false,
          reason: minNeed === maxCap ? `请选择 ${minNeed} 张卡牌` : `请选择 ${minNeed}~${maxCap} 张卡牌`
        };
      }

      const chosenIds = skipped ? [] : selectedIds.slice(0, maxCap);

      if (item.subKind === 'drawn_keep_pool') {
        const keptSet = new Set(chosenIds);
        const kept = cands.filter(c => c && keptSet.has(c.id)).slice(0, maxCap);
        const unpicked = cands.filter(c => c && !kept.includes(c));
        if (kept.length > 0) {
          player.hand.push(...kept);
          this.log(`🦁 ${player.name} 捕获【${kept.map(c => c.name).join('、')}】加入手牌！`, 'highlight');
        } else {
          this.log(`🦁 ${player.name} 放弃了捕获候选牌，全部置入弃牌堆。`);
        }
        if (item.unpickedToDiscard && unpicked.length > 0) {
          this.state.discardPile.push(...unpicked);
        }
      } else if (item.subKind === 'cards_l2_display_pick') {
        const reach = getReputationReach(player.reputation);
        const totalDraw = item.totalDrawCount || maxCap || 1;
        const gained = [];
        for (const cid of chosenIds) {
          const dIdx = this.state.display.findIndex((c, i) => i < reach && c && c.id === cid);
          if (dIdx >= 0) {
            const [card] = this.state.display.splice(dIdx, 1);
            this._onDisplayCardTaken(card, player);
            gained.push(card);
          }
        }
        const rem = Math.max(0, totalDraw - gained.length);
        if (rem > 0) {
          gained.push(...this.drawFromDeck(rem));
        }
        while (this.state.display.length < 6) {
          const next = this.drawFromDeck(1)[0];
          if (!next) break;
          this._pushToDisplay(next, true);
        }
        player.hand.push(...gained);
        this.log(`📖 ${player.name} 卡牌 II 抓牌完成（收藏夹拿 ${gained.length - rem} 张 + 牌库抽 ${rem} 张，共 ${gained.length} 张）。`);
        this.state.pendingQueue.splice(idx, 1);
        if ((item.discardAfter || 0) > 0 && player.hand.length > 0) {
          const discCnt = Math.min(item.discardAfter, player.hand.length);
          this.state.pendingQueue.unshift({
            id: this._nextDecisionId('cards_disc'),
            playerId: player.id,
            type: 'discard_to_limit',
            discardCount: discCnt,
            newCardIds: gained.map(c => c.id),
            title: `📖 卡牌 II：请从全部手牌中选择弃置 ${discCnt} 张牌`
          });
        }
        this._pruneInvalidPendingDecisions();
        this._checkPostPendingTurnAdvance();
        this.emitUpdate();
        return { ok: true };
      } else if (item.subKind === 'science_lab_break') {
        const reach = getReputationReach(player.reputation);
        const gained = [];
        if (chosenIds.length > 0) {
          const dIdx = this.state.display.findIndex((c, i) => i < reach && c && c.id === chosenIds[0]);
          if (dIdx >= 0) {
            const [card] = this.state.display.splice(dIdx, 1);
            this._onDisplayCardTaken(card, player);
            gained.push(card);
            while (this.state.display.length < 6) {
              const next = this.drawFromDeck(1)[0];
              if (!next) break;
              this._pushToDisplay(next, true);
            }
            this.log(`🔬 ${player.name} 科学实验室从收藏夹拿取了【${card.name}】！`, 'highlight');
          }
        }
        if (gained.length === 0) {
          const drawn = this.drawFromDeck(1);
          gained.push(...drawn);
          this.log(`🔬 ${player.name} 科学实验室从牌库顶抽取了 ${drawn.length} 张牌。`);
        }
        player.hand.push(...gained);
        this.state.pendingQueue.splice(idx, 1);
        const over = player.hand.length - player.handLimit;
        if (over > 0) {
          this.state.pendingQueue.unshift({
            id: this._nextDecisionId(`brk_disc_${player.id}`),
            playerId: player.id,
            type: 'discard_to_limit',
            discardCount: over,
            newCardIds: gained.map(c => c.id),
            title: `☕ 休息阶段：你的手牌超出上限 (${player.hand.length}/${player.handLimit})，请选择弃置 ${over} 张手牌`
          });
        }
        this._pruneInvalidPendingDecisions();
        this._checkPostPendingTurnAdvance();
        this.emitUpdate();
        return { ok: true };
      } else if (item.subKind === 'rescue_station_dig') {
        player.rescuedCards = player.rescuedCards || [];
        if (item.source === 'display') {
          for (const cid of chosenIds) {
            const dIdx = this.state.display.findIndex(c => c && c.id === cid);
            if (dIdx >= 0) {
              const [rescued] = this.state.display.splice(dIdx, 1);
              this._onDisplayCardTaken(rescued, player);
              player.rescuedCards.push(rescued);
              const next = this.drawFromDeck(1)[0];
              if (next) this._pushToDisplay(next, true);
              this.log(`🏕️ ${player.name} 救助站收容【${rescued.name}】入档，永久保留其全部标识！`, 'highlight');
            }
          }
        } else {
          const chosenSet = new Set(chosenIds);
          const rescued = cands.find(c => c && chosenSet.has(c.id)) || cands[0];
          const rest = cands.filter(c => c && c !== rescued);
          if (rescued) {
            player.rescuedCards.push(rescued);
            this.log(`🏕️ ${player.name} 救助站收容【${rescued.name}】入档，永久保留其全部标识！`, 'highlight');
          }
          if (rest.length > 0) {
            this.state.deck.push(...rest);
            this.state.deck = shuffle(this.state.deck);
          }
        }
      } else if (item.subKind === 'hollywood_sponsor_pick') {
        const chosenSet = new Set(chosenIds);
        const chosen = cands.find(c => c && chosenSet.has(c.id)) || cands[0];
        const rest = cands.filter(c => c && c !== chosen);
        if (chosen) {
          player.hand.push(chosen);
          this.log(`⭐ ${player.name} 星光检索选中【${chosen.name}】加入手牌！`, 'highlight');
        }
        if (rest.length > 0) {
          this.state.deck.push(...rest);
          this.state.deck = shuffle(this.state.deck);
        }
      } else if (!skipped) {
        if (item.subKind === 'snapping') {
          const pickedNames = [];
          for (const cid of chosenIds) {
            const dIdx = this.state.display.findIndex(c => c && c.id === cid);
            if (dIdx >= 0) {
              const [card] = this.state.display.splice(dIdx, 1);
              this._onDisplayCardTaken(card, player);
              player.hand.push(card);
              pickedNames.push(card.name);
              const next = this.drawFromDeck(1)[0];
              if (next) this._pushToDisplay(next, true);
            }
          }
          if (pickedNames.length) {
            this.log(`🦅 ${player.name} 发动${item.titlePrefix || '【精准截胡】'}免费拿取【${pickedNames.join('、')}】加入手牌！`, 'highlight');
          }
          this.state.pendingQueue.splice(idx, 1);
          if ((item.remainingAfter || 0) > 0 && this.state.display.length > 0) {
            this._enqueueSnappingStep(player, item.remainingAfter, item.titlePrefix || '精准截胡', true);
          }
          this._pruneInvalidPendingDecisions();
          this._checkPostPendingTurnAdvance();
          this.emitUpdate();
          return { ok: true };
        } else if (item.subKind === 'scavenging') {
          for (const cid of chosenIds) {
            const dIdx = this.state.discardPile.findIndex(c => c && c.id === cid);
            if (dIdx >= 0) {
              const [card] = this.state.discardPile.splice(dIdx, 1);
              player.hand.push(card);
              this.log(`🦴 ${player.name} 发动【食腐寻回】，从弃牌堆捞回【${card.name}】！`, 'highlight');
            }
          }
        } else if (item.subKind === 'assertion') {
          const pool = this.state.unselectedBaseProjects || [];
          for (const cid of chosenIds) {
            const pIdx = pool.findIndex(c => c && c.id === cid);
            if (pIdx >= 0) {
              const [prj] = pool.splice(pIdx, 1);
              player.hand.push(prj);
              this.log(`🦏 ${player.name} 发动【威慑】，从游戏盒索取基础项目【${prj.name}】加入手牌！`, 'highlight');
            }
          }
        } else if (item.subKind === 'shark_attack') {
          for (const cid of chosenIds) {
            const dIdx = this.state.display.findIndex(c => c && c.id === cid);
            if (dIdx >= 0) {
              const [target] = this.state.display.splice(dIdx, 1);
              this._onDisplayCardFlushed(target, '深海掠食');
              const next = this.drawFromDeck(1)[0];
              if (next) this._pushToDisplay(next, true);
              const gainedAppeal = Math.max(1, Math.floor((target.appeal || 0) / 2));
              player.coins += 2;
              this.gainAppeal(player, gainedAppeal, `${item.cardName || '深海掠食'}捕食【${target.name}】`);
            }
          }
        } else if (item.subKind === 'mark') {
          if (!this.state.markedDisplayCards || typeof this.state.markedDisplayCards !== 'object') {
            this.state.markedDisplayCards = {};
          }
          for (const cid of chosenIds) {
            const target = this.state.display.find(c => c && c.id === cid);
            if (target) {
              this.state.markedDisplayCards[target.id] = player.id;
              this.log(`🎯 ${player.name} 在收藏夹【${target.name}】上放置了洄游追踪信标！`, 'highlight');
            }
          }
        } else if (item.subKind === 'digging_discard_hand') {
          let cycled = false;
          for (const cid of chosenIds) {
            const hIdx = player.hand.findIndex(c => c && c.id === cid);
            if (hIdx >= 0) {
              const [dropped] = player.hand.splice(hIdx, 1);
              this.state.discardPile.push(dropped);
              const drawn = this.drawFromDeck(1);
              player.hand.push(...drawn);
              cycled = true;
              this.log(`🐾 ${player.name} 挖掘弃置【${dropped.name}】并抽取了 1 张新牌。`);
            }
          }
          this.state.pendingQueue.splice(idx, 1);
          if (cycled && (item.remainingAfter || 0) > 0) {
            this._enqueueDiggingStep(player, item.remainingAfter, item.cardName, true);
          }
          this._pruneInvalidPendingDecisions();
          this._checkPostPendingTurnAdvance();
          this.emitUpdate();
          return { ok: true };
        }
      }
    } else if (item.type === 'free_map_build') {
      const skipped = Boolean(safePayload.skipped);
      if (skipped) {
        if (item.allowSkip === false) {
          return { ok: false, reason: '当前免费建造不可跳过' };
        }
        this.state.pendingQueue.splice(idx, 1);
        const fallback = Number(item.fallbackCoinsOnSkip) || 0;
        if (fallback > 0) {
          player.coins += fallback;
          const coinUnit = this.getPack().themeId === 'wizarding' ? '加隆' : '💰';
          this.log(`💰 ${player.name} 暂不免费建造，改为领取 +${fallback} ${coinUnit} 补偿！`);
        } else {
          this.log(`🦚 ${player.name} 选择放弃剩余免费建造。`);
        }
        this._pruneInvalidPendingDecisions();
        this._checkPostPendingTurnAdvance();
        this.emitUpdate();
        return { ok: true };
      }

      const bType = safePayload.buildingType;
      const anchorKey = safePayload.anchorKey;
      const shapeVariant = Number(safePayload.shapeVariant) || 0;
      const rotation = Number(safePayload.rotation) || 0;
      const allowed = Array.isArray(item.allowedTypes) && item.allowedTypes.length > 0
        ? item.allowedTypes
        : (item.subKind === 'posturing' ? ['pavilion', 'kiosk'] : (item.subKind === 'free_enc3' ? ['enc_3'] : ['enc_2']));
      if (!bType || !allowed.includes(bType)) {
        return { ok: false, reason: '所选建筑类型不在本次免费建造允许范围内' };
      }
      if (!anchorKey) {
        return { ok: false, reason: '请先在沙盘上选择合法的落位位置' };
      }
      const chk = this.validateBuild(player, bType, anchorKey, shapeVariant, rotation, 99, { isFree: true });
      if (!chk.ok) {
        return { ok: false, reason: chk.reason || '该位置不可免费建造' };
      }

      this.state.pendingQueue.splice(idx, 1);
      const placed = this._placeFreeBuilding(player, bType, anchorKey, rotation, shapeVariant);
      if (!placed || !placed.ok) {
        this.state.pendingQueue.splice(idx, 0, item);
        return { ok: false, reason: (placed && placed.reason) || '免费建造落位失败' };
      }

      if (item.subKind === 'posturing' && (item.remaining || 1) > 1) {
        this._enqueuePosturingStep(player, (item.remaining || 1) - 1, item.cardName || '', {
          prepend: true,
          totalCount: item.totalCount || item.remaining
        });
      }

      this._pruneInvalidPendingDecisions();
      this._checkPostPendingTurnAdvance();
      this.emitUpdate();
      return { ok: true, building: placed.building };
    } else if (item.type === 'generic_option_pick') {
      const skipped = Boolean(safePayload.skipped);
      const optId = safePayload.optionId;
      if (!skipped) {
        if (!optId && !item.allowSkip) {
          return { ok: false, reason: '请选择 1 个选项' };
        }
        if (item.subKind === 'pilfer_target') {
          const victim = this.getPlayer(optId);
          this.state.pendingQueue.splice(idx, 1);
          if (victim) {
            this._executePilferAgainst(player, victim, item.cardName);
          }
          this._pruneInvalidPendingDecisions();
          this._checkPostPendingTurnAdvance();
          this.emitUpdate();
          return { ok: true };
        } else if (item.subKind === 'pilfer_victim_choice') {
          const attacker = this.getPlayer(item.attackerId);
          const terms = this.getPack().preset.terms;
          if (attacker) {
            if (optId === 'pay_5_coins' && player.coins >= 5) {
              player.coins -= 5;
              attacker.coins += 5;
              this.log(`🦝 ${player.name} 选择向 ${attacker.name} 支付 5 ${terms.coin} 保护手牌！`, 'highlight');
            } else if (player.hand.length > 0) {
              const rIdx = Math.floor(Math.random() * player.hand.length);
              const [stolen] = player.hand.splice(rIdx, 1);
              if (stolen) {
                attacker.hand.push(stolen);
                this.log(`🦝 ${player.name} 选择让 ${attacker.name} 随机抽走了【${stolen.name}】！`, 'highlight');
              }
            }
          }
        } else if (item.subKind === 'hypnosis_pick' && optId) {
          const [oppId, actId] = String(optId).split(':');
          const opp = this.getPlayer(oppId);
          if (opp && ACTION_IDS.includes(actId)) {
            const slot = Math.max(1, opp.actionOrder.indexOf(actId) + 1);
            if (!Array.isArray(player._pendingBonusChains)) player._pendingBonusChains = [];
            player._pendingBonusChains.push({
              kind: 'hypnosis',
              playerId: player.id,
              targetOpponentId: opp.id,
              actionId: actId,
              lockedStrength: slot
            });
            const actName = (this.getPack().actionDefs[actId] || { name: actId }).name;
            this.log(`🌀 ${player.name} 选择催眠借用 ${opp.name} 的【${actName}】（槽位 ${slot}）！`, 'highlight');
          }
        } else if (item.subKind === 'resistance_pick' && optId) {
          const drawn = Array.isArray(item.drawnFinalCards) ? item.drawnFinalCards : [];
          const picked = drawn.find(fc => fc.id === optId) || drawn[0];
          if (picked) {
            this._syncPlayerFinalCard(player);
            player.finalCards.push(picked);
            this._syncPlayerFinalCard(player);
            if (!Array.isArray(this.state.finalCardsDeck)) this.state.finalCardsDeck = [];
            drawn.filter(fc => fc.id !== picked.id).forEach(fc => this.state.finalCardsDeck.unshift(fc));
            this.log(`🐘 ${player.name} 发动【坚韧】追加终局计分卡【${picked.name}】（当前共 ${player.finalCards.length} 张终局目标）！`, 'highlight');
          }
        } else if (item.subKind === 'digging_step' && optId) {
          this.state.pendingQueue.splice(idx, 1);
          const rem = item.remaining || 1;
          if (optId === 'cycle_hand' && player.hand.length > 0) {
            this.state.pendingQueue.unshift({
              id: this._nextDecisionId('ab_dig_h'),
              playerId: player.id,
              type: 'pick_pool_cards',
              subKind: 'digging_discard_hand',
              remainingAfter: rem - 1,
              cardName: item.cardName,
              title: `${item.cardName || '挖掘'}：选择要弃置的 1 张手牌（随后抽 1 张新牌）`,
              subtitle: '选中的手牌将进入弃牌堆并立即从牌库补 1 张新牌',
              candidates: player.hand.map(c => ({ ...c })),
              pickCount: 1,
              allowSkip: true,
              ctaLabel: '弃置并抽 1 张新牌'
            });
          } else if (optId.startsWith('flush_slot_')) {
            const slotIdx = Number(optId.slice('flush_slot_'.length));
            if (Number.isInteger(slotIdx) && slotIdx >= 0 && slotIdx < this.state.display.length) {
              const [removed] = this.state.display.splice(slotIdx, 1);
              this._onDisplayCardFlushed(removed, '挖掘刷新');
              const next = this.drawFromDeck(1)[0];
              if (next) this._pushToDisplay(next, true);
              this.log(`🐾 ${player.name} 挖掘弃置了收藏夹 #${slotIdx + 1}【${removed.name}】并补牌刷新！`);
            }
            if (rem - 1 > 0) {
              this._enqueueDiggingStep(player, rem - 1, item.cardName);
            }
          }
          this._pruneInvalidPendingDecisions();
          this._checkPostPendingTurnAdvance();
          this.emitUpdate();
          return { ok: true };
        } else if (item.subKind === 'boost_pick' && optId) {
          const [dir, actId] = String(optId).split(':');
          if (ACTION_IDS.includes(actId)) {
            const actName = (this.getPack().actionDefs[actId] || { name: actId }).name;
            if (dir === 'bottom') {
              this._slideActionToSlot1Raw(player, actId);
              this.log(`🚀 ${player.name} 发动【振奋】将【${actName}】移回 1 号槽位！`, 'highlight');
            } else {
              this._moveActionToSlot5Raw(player, actId);
              this.log(`🚀 ${player.name} 发动【振奋】将【${actName}】直接推升至 5 号满蓄位！`, 'highlight');
            }
          }
        } else if (item.subKind === 'symbiosis_pick' && optId) {
          const targetAni = (player.zooAnimals || []).find(a => a.id === optId);
          this.state.pendingQueue.splice(idx, 1);
          if (targetAni && targetAni.ability) {
            this.log(`🤝 ${player.name} 发动【生态共生】，复制触发【${targetAni.name}】的技能！`, 'highlight');
            this._symbiosisDepth = (this._symbiosisDepth || 0) + 1;
            try {
              this._resolveAnimalAbility(player, targetAni);
            } finally {
              this._symbiosisDepth -= 1;
            }
          }
          this._pruneInvalidPendingDecisions();
          this._checkPostPendingTurnAdvance();
          this.emitUpdate();
          return { ok: true };
        }
      }
    } else if (item.type === 'pick_drawn_cards') {
      const cands = item.candidates || [];
      const clampedKeep = Math.min(item.keepCount || 0, cands.length);
      const selectedIds = safePayload.selectedIds || [];
      const kept = cands.filter(c => selectedIds.includes(c.id)).slice(0, clampedKeep);
      const rest = cands.filter(c => !kept.includes(c));
      player.hand.push(...kept);
      this.state.discardPile.push(...rest);
    } else if (item.type === 'discard_to_limit') {
      const selectedIds = safePayload.selectedIds || [];
      const clampedDiscard = Math.min(item.discardCount || 0, player.hand.length);
      if (clampedDiscard > 0 && selectedIds.length !== clampedDiscard) return { ok: false };
      const removed = player.hand.filter(c => selectedIds.includes(c.id));
      player.hand = player.hand.filter(c => !selectedIds.includes(c.id));
      this.state.discardPile.push(...removed);
    } else if (item.type === 'pouch_cards') {
      const selectedIds = safePayload.selectedIds || [];
      if (selectedIds.length > 0) {
        player.hand = player.hand.filter(c => !selectedIds.includes(c.id));
        player.pouchedCards += selectedIds.length;
        this.gainAppeal(player, selectedIds.length * 2, `育儿袋收纳 ${selectedIds.length} 张牌`);
      } else if (item.fallbackCoinsOnSkip > 0) {
        player.coins += item.fallbackCoinsOnSkip;
        this.log(`💰 ${player.name} 选择保留手牌，改为领取 +${item.fallbackCoinsOnSkip} 💰！`);
      }
    } else if (item.type === 'sunbathing_cards') {
      const selectedIds = safePayload.selectedIds || [];
      if (selectedIds.length > 0) {
        const sold = player.hand.filter(c => selectedIds.includes(c.id));
        player.hand = player.hand.filter(c => !selectedIds.includes(c.id));
        this.state.discardPile.push(...sold);
        player.coins += sold.length * 4;
        this.log(`☀️ ${player.name} 日光浴卖出 ${sold.length} 张手牌，获得 +${sold.length * 4} 💰！`);
      }
    }

    this.state.pendingQueue.splice(idx, 1);
    this._pruneInvalidPendingDecisions();
    this._checkPostPendingTurnAdvance();
    this.emitUpdate();
    return { ok: true };
  }

  // --------------------------------------------------------------------------
  // 回合流转与双轨交汇终局检测
  // --------------------------------------------------------------------------
  finishTurn() {
    if (this._suppressNextFinishTurn) {
      this._suppressNextFinishTurn = false;
      this.emitUpdate();
      return;
    }

    const active = this.getActivePlayer();

    // 若本回合存在暂缓的咖啡休息（如跳跃推满或连动期间到达终点），且无活跃/待激活连动，则立即结算休息
    if (
      this.state.breakCounter <= 0 &&
      !this.state.multiplierChain &&
      !this._hasPendingOrActiveBonusChain(active) &&
      this.state.pendingQueue.length === 0
    ) {
      this.triggerBreak();
    }

    // 毒液 (Venom) 回合末结算：非双重连发中途，若本回合未使用带毒液行动卡且仍有毒液标记，则损失最多 2 金币
    const activeTokens = this.ensureActionTokens(active);
    const hasRemainingVenom = ACTION_IDS.some(aid => activeTokens[aid] && activeTokens[aid].venom);
    if (!active._clearedVenomThisTurn && hasRemainingVenom) {
      const loss = Math.min(active.coins, 2);
      active.coins -= loss;
      const terms = this.getPack().preset.terms;
      this.log(`☠️ ${active.name} 本回合未解除行动卡上的【毒液】标记，回合末损失 ${loss} ${terms.coin}（当前 ${active.coins}）！`, 'info');
    }
    active._clearedVenomThisTurn = false;

    // 检测当前行动者是否达成双轨交汇 (魅力 >= 保护对应交汇点)
    const target = getCrossoverAppeal(active.conservation);
    if (!this.state.finalRoundTriggered && active.appeal >= target) {
      this.state.finalRoundTriggered = true;
      this.state.triggeringPlayerIndex = this.state.activePlayerIndex;
      // 其余每位玩家各进行最后 1 回合（单人局如果交汇则直接胜利结算！）
      this.state.finalTurnsRemaining = Math.max(0, this.state.players.length - 1);
      this.onSound('victory');
      this.log(
        `🔥 ====== 终局触发！${active.name} 的魅力轨(${active.appeal})与保护轨(${active.conservation}→交汇线${target})成功交汇！其余玩家各进行最后 1 回合！ ======`,
        'break'
      );

      if (this.state.finalTurnsRemaining === 0) {
        this._waitingTurnAdvance = true;
        this._checkPostPendingTurnAdvance();
        this.emitUpdate();
        return;
      }
    } else if (this.state.finalRoundTriggered) {
      this.state.finalTurnsRemaining -= 1;
    }

    // 单人挑战模式：若完成 4 次休息 (约 24~27 回合) 仍未交汇也进入终局盘点
    if (this.state.players.length === 1 && this.state.breaksCount >= 5 && !this.state.finalRoundTriggered) {
      this.state.finalRoundTriggered = true;
      this.state.finalTurnsRemaining = 0;
    }

    this._waitingTurnAdvance = true;
    this._checkPostPendingTurnAdvance();
    this.emitUpdate();
  }

  _checkPostPendingTurnAdvance() {
    this._pruneInvalidPendingDecisions();

    // 若正在等待终局前的人类玩家完成终局计分卡 2 选 1 舍弃，待决清空后立即自动继续终局结算
    if (this.state.awaitingFinalDiscardBeforeGameOver) {
      if (this.state.pendingQueue.length === 0) {
        this.state.awaitingFinalDiscardBeforeGameOver = false;
        this.finalizeGame();
      }
      return;
    }

    // 若正处于双重行动 (×2) 或催眠/果敢额外行动连动期间产生的待决弹窗，绝不提前切到下一位玩家
    if (this.state.multiplierChain || this.state.bonusActionChain) return;

    if (!this._waitingTurnAdvance) return;
    // 如果还有人类待决弹窗（不含起手），等弹窗选完再切下一位玩家，避免视角突然跳走
    if (this.state.pendingQueue.length > 0) return;

    // 待决弹窗刚处理完（如人类刚选好催眠目标），若存在待激活的 bonusActionChain 则留在当前玩家继续执行！
    const active = this.getActivePlayer();
    if (this._activateNextBonusChain(active)) {
      this._waitingTurnAdvance = false;
      return;
    }

    // 若存在因连动/待决暂缓的咖啡休息，在切换玩家前补触休息结算
    if (this.state.breakCounter <= 0) {
      this.triggerBreak();
      if (this.state.pendingQueue.length > 0) return;
    }

    this._waitingTurnAdvance = false;

    if (this.state.finalRoundTriggered && this.state.finalTurnsRemaining <= 0) {
      this.finalizeGame();
      return;
    }

    const prevIdx = this.state.activePlayerIndex;
    this.state.activePlayerIndex = (prevIdx + 1) % this.state.players.length;
    if (this.state.activePlayerIndex === 0) {
      this.state.round += 1;
    }
    this.state.turnCount += 1;
  }

  finalizeGame() {
    // 终局兜底：若整局无人达 10 保护点就结束且仍有玩家持有 2 张终局计分卡，先完成 2 选 1 舍弃
    // 注意：若本局已在 10 点里程碑触发过舍弃，持有 2 张终局卡的玩家系通过【坚韧 Resistance】合法获得，绝不再次强迫舍弃！
    if (!this.state.finalCardDiscardTriggered) {
      const anyMultiFinal = this.state.players.some(p => Array.isArray(p.finalCards) && p.finalCards.length > 1);
      if (anyMultiFinal) {
        this.state.finalCardDiscardTriggered = true;
        this._triggerAllPlayersFinalCardDiscard('终局结算前完成终局计分卡 2 选 1');
      }
    }
    if (this.state.pendingQueue.some(d => d.type === 'discard_final_card')) {
      this.state.awaitingFinalDiscardBeforeGameOver = true;
      this.saveToStorage();
      return;
    }
    this.state.awaitingFinalDiscardBeforeGameOver = false;

    this.state.gameOver = true;
    this.onSound('victory');

    const standings = this.state.players.map(p => {
      let bonusConservation = 0;
      const bonusDetails = [];

      // 1. 终局计分卡（对保留的终局计分卡计分）
      this._syncPlayerFinalCard(p);
      const keptFinalCards = (Array.isArray(p.finalCards) && p.finalCards.length > 0)
        ? p.finalCards
        : (p.finalCard ? [p.finalCard] : []);
      for (const fc of keptFinalCards) {
        if (fc && fc.evaluate) {
          const res = this._evalFinalCard(p, fc);
          if (res.conservation > 0) {
            bonusConservation += res.conservation;
            bonusDetails.push(`终局卡【${fc.name}】：${res.detail}`);
          } else {
            bonusDetails.push(`终局卡【${fc.name}】：未达标 (+0🛡️)`);
          }
        }
      }

      // 2. 赞助商终局奖励
      for (const sp of p.sponsors) {
        if (sp.endGameCheck) {
          const cnt = this.countTag(p, sp.endGameCheck.tag);
          if (cnt >= sp.endGameCheck.count) {
            bonusConservation += sp.endGameCheck.conservation;
            bonusDetails.push(`赞助商【${sp.name}】：+${sp.endGameCheck.conservation}🛡️`);
          }
        }
        if (sp.endGamePartners && p.partners.length >= sp.endGamePartners.min) {
          bonusConservation += sp.endGamePartners.conservation;
          bonusDetails.push(`赞助商【${sp.name}】：+${sp.endGamePartners.conservation}🛡️`);
        }
      }

      const finalConservation = Math.min(41, p.conservation + bonusConservation);
      const crossoverAppeal = getCrossoverAppeal(finalConservation);
      // 《方舟动物园》官方净胜分 = 最终魅力 - 最终保护点对应的交汇魅力线
      const netScore = p.appeal - crossoverAppeal;

      return {
        playerId: p.id,
        name: p.name,
        avatar: p.avatar || DEFAULT_AVATARS[(p.index ?? 0) % DEFAULT_AVATARS.length],
        color: p.color,
        isAI: p.isAI,
        appeal: p.appeal,
        baseConservation: p.conservation,
        bonusConservation,
        finalConservation,
        crossoverAppeal,
        netScore,
        animalsCount: p.zooAnimals.length,
        projectsCount: p.supportedProjectsCount,
        bonusDetails
      };
    });

    standings.sort((a, b) => {
      if (b.netScore !== a.netScore) return b.netScore - a.netScore;
      return b.finalConservation - a.finalConservation;
    });

    this.state.standings = standings;
    this.log(`🏆 ====== 游戏结束！${standings[0].name} 以净胜分 ${standings[0].netScore >= 0 ? '+' : ''}${standings[0].netScore} 分夺得最佳现代动物园桂冠！ ======`, 'break');
  }
}
