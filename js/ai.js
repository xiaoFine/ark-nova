// ============================================================================
// 《方舟动物园》Ark Nova — 智能启发式 AI 决策模块
// ============================================================================

import {
  CARDS_TABLE_L1,
  CARDS_TABLE_L2,
  getReputationReach
} from './data.js';

export class ArkNovaAI {
  constructor(engine) {
    this.engine = engine;
  }

  takeTurn() {
    const state = this.engine.state;
    if (!state || state.gameOver) return;
    const player = this.engine.getActivePlayer();
    if (!player || !player.isAI) return;

    // 0. 若正处于【双重行动 (×2)】连发状态，仅执行锁定行动；若无合法动作立即跳过防死循环
    const chain = state.multiplierChain;
    if (chain && chain.playerId === player.id) {
      const done = this._executeMultiplierChainAction(player, chain.actionId);
      if (!done && this.engine.skipMultiplierChain) {
        this.engine.skipMultiplierChain();
      }
      return;
    }

    // 0.5 若正处于【催眠借用行动 / 果敢额外行动】(bonusActionChain)，优先执行，无法执行立即跳过绝不死锁
    const bChain = state.bonusActionChain;
    if (bChain && bChain.playerId === player.id) {
      let done = false;
      if (bChain.kind === 'hypnosis' && bChain.actionId) {
        done = this._executeMultiplierChainAction(player, bChain.actionId);
      } else if (bChain.kind === 'extra_action') {
        const allowed = Array.isArray(bChain.allowedActions) && bChain.allowedActions.length
          ? bChain.allowedActions
          : ['association', 'animals', 'build', 'sponsors', 'cards'];
        for (const aid of ['association', 'animals', 'build', 'sponsors', 'cards']) {
          if (allowed.includes(aid) && this._executeMultiplierChainAction(player, aid)) {
            done = true;
            break;
          }
        }
      }
      if (!done && this.engine.skipBonusActionChain) {
        this.engine.skipBonusActionChain();
      }
      return;
    }

    // 1. 尝试协会支持保护项目 (最高战略优先级)
    if (this._tryAssociationProject(player)) return;

    // 2. 尝试打出动物 (若已有合适空围栏且钱够)
    if (this._tryPlayAnimals(player)) return;

    // 3. 若手牌有高价值动物缺围栏且钱够建围栏 -> 建造对应围栏
    if (this._tryBuildForHand(player)) return;

    // 4. 尝试协会拿合作动物园或大学
    if (this._tryAssociationGrowth(player)) return;

    // 5. 尝试打出强力赞助商卡
    if (this._tryPlaySponsor(player)) return;

    // 5.5 若行动卡带有【毒液】标记且手头有钱，适度优先使用该带毒液的行动卡解毒避免回合末 -2 金币
    if (this._tryClearVenomAction(player)) return;

    // 6. 若缺钱 (< 12💰) 且赞助商有效强度 >= 3 -> 筹资推进休息
    const spSlot = this.engine.getActionStrength(player, 'sponsors', 0);
    if (player.coins < 12 && spSlot >= 3) {
      const res = this.engine.executeSponsorsAction({ xBoost: 0, mode: 'break' });
      if (res && res.ok) return;
    }

    // 7. 若手牌少 (<= 2) 或卡牌有效强度 >= 3 -> 抽牌 / Snap
    const cardsSlot = this.engine.getActionStrength(player, 'cards', 0);
    if (player.hand.length <= 2 || cardsSlot >= 3) {
      if (this._tryCardsAction(player, false)) return;
    }

    // 8. 若仍带【毒液】且未被上述行动解除 -> 将带毒液的低槽位行动卡换取 X 标记顺带解毒
    const tokens = this.engine.ensureActionTokens ? this.engine.ensureActionTokens(player) : (player.actionTokens || {});
    const venomCard = player.actionOrder.find(aid => tokens[aid] && tokens[aid].venom);
    if (venomCard && player.coins >= 2) {
      const res = this.engine.executeGainXToken(venomCard);
      if (res && res.ok) return;
    }

    // 9. 兜底建造凉亭/售货亭 或 赞助商筹资 或 抽牌 或 拿X标记
    if (player.coins >= 4 && this._tryBuildGeneric(player, false)) return;

    if (spSlot >= 2) {
      const res = this.engine.executeSponsorsAction({ xBoost: 0, mode: 'break' });
      if (res && res.ok) return;
    }

    if (this._tryCardsAction(player, false)) return;

    // 最终安全兜底：优先将带毒液/缠绕的卡移至1号位换取 X 标记，否则选最高槽位卡
    const debuffedAction = player.actionOrder.find(aid => tokens[aid] && (tokens[aid].venom || tokens[aid].constriction));
    const fallbackAction = debuffedAction || player.actionOrder[player.actionOrder.length - 1];
    this.engine.executeGainXToken(fallbackAction);
  }

  _executeMultiplierChainAction(player, actionId) {
    if (actionId === 'association') {
      if (this._tryAssociationProject(player)) return true;
      if (this._tryAssociationGrowth(player)) return true;
      if (this._tryAssociationRep2(player)) return true;
      return false;
    }
    if (actionId === 'animals') {
      return this._tryPlayAnimals(player);
    }
    if (actionId === 'build') {
      if (this._tryBuildForHand(player)) return true;
      return this._tryBuildGeneric(player, true);
    }
    if (actionId === 'sponsors') {
      if (this._tryPlaySponsor(player)) return true;
      if (this.engine.getActionStrength(player, 'sponsors', 0) >= 1) {
        const res = this.engine.executeSponsorsAction({ xBoost: 0, mode: 'break' });
        return Boolean(res && res.ok);
      }
      return false;
    }
    if (actionId === 'cards') {
      return this._tryCardsAction(player, true);
    }
    return false;
  }

  _tryClearVenomAction(player) {
    if (player.coins < 2) return false;
    const tokens = this.engine.ensureActionTokens ? this.engine.ensureActionTokens(player) : (player.actionTokens || {});
    const venomIds = player.actionOrder.filter(aid => tokens[aid] && tokens[aid].venom);
    if (venomIds.length === 0) return false;

    for (const aid of venomIds) {
      const str = this.engine.getActionStrength(player, aid, 0);
      if (str < 1) continue;
      if (aid === 'sponsors') {
        if (this._tryPlaySponsor(player)) return true;
        const res = this.engine.executeSponsorsAction({ xBoost: 0, mode: 'break' });
        if (res && res.ok) return true;
      } else if (aid === 'cards') {
        if (this._tryCardsAction(player, true)) return true;
      } else if (aid === 'build') {
        if (this._tryBuildGeneric(player, true)) return true;
      } else if (aid === 'association') {
        if (this._tryAssociationRep2(player)) return true;
      }
    }
    return false;
  }

  _tryAssociationRep2(player) {
    if (player.availableWorkers < 1) return false;
    const needWorkers = player.assocTasksUsedThisBreak.includes('rep2') ? 2 : 1;
    if (player.availableWorkers < needWorkers) return false;
    const baseStr = this.engine.getActionStrength(player, 'association', 0);
    if (baseStr < 2) return false;
    if (!this.engine.isActionUpgraded(player, 'cards') && player.reputation >= 9) return false;
    const res = this.engine.executeAssociationAction({ xBoost: 0, taskType: 'rep2' });
    return Boolean(res && res.ok);
  }

  _tryAssociationProject(player) {
    if (player.availableWorkers < 1) return false;
    if (player.assocTasksUsedThisBreak.includes('project') && player.availableWorkers < 2) return false;

    const baseStr = this.engine.getActionStrength(player, 'association', 0);
    const neededBoost = Math.max(0, 5 - baseStr);
    if (neededBoost > player.xTokens) return false;

    const upgraded = this.engine.isActionUpgraded(player, 'association');

    // 评估单个保护项目最佳档位净价值（对放归项目扣除被放归动物的魅力损失，避免亏本放生高魅力巨兽）
    const evalProjectBest = (prj, fromHand, cardRef = null) => {
      const tiers = this.engine.getAvailableProjectTiers(player, prj);
      if (!tiers.length) return null;
      let bestPick = null;
      for (const tier of tiers) {
        if (prj.checkMode === 'release_animal') {
          const cands = this.engine.getEligibleReleaseAnimals(player, prj, tier.id);
          if (!cands.length) continue;
          const ani = cands[0]; // 已按最低基础魅力排序
          const netVal = tier.conservation * 3 + (tier.rep || 0) - (ani.appeal || 0) + 1.5;
          if (netVal < 3.5) continue;
          if (!bestPick || netVal > bestPick.score) {
            bestPick = { fromHand, project: prj, card: cardRef, tier, releaseAnimalId: ani.id, score: netVal };
          }
        } else {
          const breedingBonus = prj.checkMode === 'breeding_program' ? 1.0 : 0;
          const netVal = tier.conservation * 3 + (tier.rep || 0) + breedingBonus;
          if (!bestPick || netVal > bestPick.score) {
            bestPick = { fromHand, project: prj, card: cardRef, tier, releaseAnimalId: null, score: netVal };
          }
        }
      }
      return bestPick;
    };

    // 检查桌面项目
    let best = null;
    for (const prj of this.engine.state.activeProjects) {
      const cand = evalProjectBest(prj, false, null);
      if (cand && (!best || cand.score > best.score)) best = cand;
    }

    // 检查手牌保护项目
    for (const card of player.hand) {
      if (card.type === 'project') {
        const tempPrj = { ...card, tierClaims: { t3: [], t2: [], t1: [] } };
        const cand = evalProjectBest(tempPrj, true, card);
        if (cand && (!best || cand.score > best.score)) best = cand;
      }
    }

    if (!best) return false;

    const res = this.engine.executeAssociationAction({
      xBoost: neededBoost,
      taskType: 'project',
      targetId: best.fromHand ? null : best.project.id,
      fromHandCardId: best.fromHand ? best.card.id : null,
      tierId: best.tier.id,
      releaseAnimalId: best.releaseAnimalId || null,
      donate: upgraded && player.coins >= 12
    });
    return res.ok;
  }

  _tryPlayAnimals(player) {
    const baseStr = this.engine.getActionStrength(player, 'animals', 0);
    const maxStr = baseStr + player.xTokens;
    if (maxStr < 2) return false;

    // 找出所有当前可打出的手牌动物
    const candidates = [];
    for (const c of player.hand) {
      if (c.type !== 'animal') continue;
      const check = this.engine.canPlayAnimal(player, c, null);
      if (check.ok) {
        const flockFree = c.flock && check.enclosures.some(e => e.type.startsWith('enc_') && e.occupants.length > 0) ? 2.5 : 0;
        const value = (c.appeal || 0) + (c.conservation || 0) * 3.5 + (c.rep || 0) * 1.5 + flockFree;
        candidates.push({ card: c, cost: check.cost, enclosures: check.enclosures, value });
      }
    }

    // 若已升级动物 II，也可考虑展示区声望范围内的动物
    if (this.engine.isActionUpgraded(player, 'animals')) {
      const reach = getReputationReach(player.reputation);
      for (let i = 0; i < Math.min(reach, this.engine.state.display.length); i++) {
        const dc = this.engine.state.display[i];
        if (dc && dc.type === 'animal') {
          const check = this.engine.canPlayAnimal(player, dc, i);
          if (check.ok) {
            const value = (dc.appeal || 0) + (dc.conservation || 0) * 3.5 + (dc.rep || 0) * 1.5;
            candidates.push({ card: dc, cost: check.cost, enclosures: check.enclosures, value, fromDisplayIndex: i });
          }
        }
      }
    }

    if (candidates.length === 0) return false;
    candidates.sort((a, b) => b.value - a.value);

    // 若有 >=2 只可打且能凑到强度 5，尝试一次打 2 只！
    if (candidates.length >= 2 && maxStr >= 5) {
      const first = candidates[0];
      const firstEnc = first.enclosures[0];
      const multiTypes = new Set(['petting_zoo', 'aquarium_small', 'aquarium_dome', 'aviary', 'reptile_house']);
      const second = candidates.find(x =>
        x.card.id !== first.card.id &&
        first.cost + x.cost <= player.coins &&
        (x.enclosures.some(e => e.id !== firstEnc.id) || multiTypes.has(firstEnc.type))
      );
      if (second) {
        const boost = Math.max(0, 5 - baseStr);
        const enc2 = second.enclosures.find(e => e.id !== firstEnc.id) || second.enclosures[0];
        const res = this.engine.executeAnimalsAction({
          xBoost: boost,
          plays: [
            { cardId: first.card.id, enclosureId: firstEnc.id, fromDisplayIndex: first.fromDisplayIndex ?? null },
            { cardId: second.card.id, enclosureId: enc2.id, fromDisplayIndex: second.fromDisplayIndex ?? null }
          ]
        });
        if (res.ok) return true;
      }
    }

    const boost = Math.max(0, 2 - baseStr);
    if (boost > player.xTokens) return false;
    const pick = candidates[0];
    const res = this.engine.executeAnimalsAction({
      xBoost: boost,
      plays: [{
        cardId: pick.card.id,
        enclosureId: pick.enclosures[0].id,
        fromDisplayIndex: pick.fromDisplayIndex ?? null
      }]
    });
    return res.ok;
  }

  _tryBuildForHand(player) {
    const pack = this.engine.getPack();
    const baseStr = this.engine.getActionStrength(player, 'build', 0);
    const maxStr = Math.min(5, baseStr + player.xTokens);
    if (maxStr < 1) return false;
    const hasExtension = this.engine.hasSponsorPassive(player, 'extension_charm');

    // 检查手牌中满足前置但唯独缺围栏的动物
    const handAnimals = player.hand.filter(c => c.type === 'animal');
    handAnimals.sort((a, b) => ((b.appeal || 0) + (b.conservation || 0) * 3) - ((a.appeal || 0) + (a.conservation || 0) * 3));

    for (const ani of handAnimals) {
      if (ani.reqAnimLvl2 && !this.engine.isActionUpgraded(player, 'animals')) continue;
      if (ani.reqPartner && !player.partners.includes(ani.reqPartner)) continue;

      const existing = this.engine.getEligibleEnclosures(player, ani);
      if (existing.length > 0) continue; // 已经有围栏了

      // 海洋扩展：优先尝试建造水族馆容纳海洋/珊瑚礁生物
      if (pack.marineExpansion && ani.seaSlots) {
        const tryAq = [];
        if (ani.seaSlots <= 2 && !player.buildings.some(b => b.type === 'aquarium_small')) {
          tryAq.push({ type: 'aquarium_small', size: 2 });
        }
        if (this.engine.isActionUpgraded(player, 'build') && !player.buildings.some(b => b.type === 'aquarium_dome')) {
          tryAq.push({ type: 'aquarium_dome', size: 5 });
        }
        for (const aq of tryAq) {
          if (aq.size <= maxStr && player.coins >= this.engine.getBuildCost(player, aq.size)) {
            const spot = this._findBestBuildPlacement(player, aq.type, 1, ani.rock || 0, maxStr);
            if (spot) {
              const boost = Math.max(0, aq.size - baseStr);
              const res = this.engine.executeBuildAction({ xBoost: boost, placements: [spot] });
              if (res.ok) return true;
            }
          }
        }
      }

      const effSize = ani.occamyFlex
        ? 2
        : Math.max(1, ani.size - (hasExtension ? 1 : 0));
      const bType = ani.reqPettingZoo ? 'petting_zoo' : `enc_${effSize}`;
      const reqSize = ani.reqPettingZoo ? 3 : effSize;
      if (reqSize > maxStr) continue;

      const buildCost = this.engine.getBuildCost(player, reqSize);
      if (player.coins < buildCost) continue;

      const bestSpot = this._findBestBuildPlacement(player, bType, ani.water || 0, ani.rock || 0, maxStr);
      if (bestSpot) {
        const boost = Math.max(0, reqSize - baseStr);
        const res = this.engine.executeBuildAction({
          xBoost: boost,
          placements: [bestSpot]
        });
        if (res.ok) return true;
      }
    }
    return false;
  }

  _tryBuildGeneric(player, allowStr1 = false) {
    const baseStr = this.engine.getActionStrength(player, 'build', 0);
    if (baseStr < (allowStr1 ? 1 : 2)) return false;

    const kiosks = player.buildings.filter(b => b.type === 'kiosk').length;
    const targetType = kiosks < 2 && player.buildings.length >= 2 ? 'kiosk' : 'pavilion';
    const spot = this._findBestBuildPlacement(player, targetType, 0, 0, baseStr);
    if (!spot) return false;

    const res = this.engine.executeBuildAction({
      xBoost: 0,
      placements: [spot]
    });
    return res.ok;
  }

  _findBestBuildPlacement(player, buildingType, needWater = 0, needRock = 0, maxStrength = 5) {
    const map = this.engine.getMap(player);
    const shapes = this.engine.getPack().buildingShapes;
    const variants = shapes[buildingType] || [[[0, 0]]];
    let best = null;
    let bestScore = -999;

    for (const cell of map.cells) {
      if (cell.terrain !== 'grass' || player.occupiedHexKeys.has(cell.key)) continue;
      for (let v = 0; v < variants.length; v++) {
        const rotMax = variants[v].length === 1 ? 1 : 6;
        for (let r = 0; r < rotMax; r++) {
          const check = this.engine.validateBuild(player, buildingType, cell.key, v, r, maxStrength);
          if (!check.ok) continue;

          // 计算水岩邻接是否满足目标动物
          const waterSet = new Set();
          const rockSet = new Set();
          let score = 0;

          for (const fc of check.cells) {
            if (fc.bonus) score += 6;
            for (const nb of this.engine.getNeighbors(map, fc)) {
              if (nb.terrain === 'water') waterSet.add(nb.key);
              if (nb.terrain === 'rock') rockSet.add(nb.key);
              if (nb.terrain === 'tower') score += 8;
            }
          }

          if (waterSet.size < needWater || rockSet.size < needRock) continue;
          score += waterSet.size * 1.2 + rockSet.size * 1.2;

          if (score > bestScore) {
            bestScore = score;
            best = { buildingType, anchorKey: cell.key, shapeVariant: v, rotation: r };
          }
        }
      }
    }
    return best;
  }

  _tryAssociationGrowth(player) {
    if (player.availableWorkers < 1) return false;
    const pack = this.engine.getPack();
    const state = this.engine.state;
    const baseStr = this.engine.getActionStrength(player, 'association', 0);

    // 优先考虑强度 4 抢占在场合作大学/魔法机构（按手牌容量、科研前置与声望里程碑动态评分）
    const uniUsedCount = player.assocTasksUsedThisBreak.filter(t => t === 'university').length;
    const uniNeedWorkers = uniUsedCount >= 1 ? 2 : 1;
    if (
      baseStr >= 4 &&
      player.universities.length < 3 &&
      uniUsedCount < 2 &&
      player.availableWorkers >= uniNeedWorkers
    ) {
      const needSciInHand = player.hand.filter(c =>
        Array.isArray(c.prereqTags) && c.prereqTags.includes('science')
      ).length;
      const availUnis = pack.universities
        .filter(u => !player.universities.includes(u.id) && (state.uniPool[u.id] || 0) > 0)
        .map(u => {
          let score = 10;
          if ((u.handLimit || 0) > player.handLimit) {
            score += player.hand.length >= player.handLimit ? 10 : 6;
          }
          if ((u.science || 0) > 0) {
            score += (u.science * 2.5) + (needSciInHand * 4);
          }
          if ((u.rep || 0) > 0) {
            const nextRep = player.reputation + u.rep;
            score += u.rep * 2;
            if ((player.reputation < 5 && nextRep >= 5) || (player.reputation < 8 && nextRep >= 8)) {
              score += 7;
            }
          }
          if (player.universities.length === 1) score += 5; // 第 2 所大学解锁行动卡升级
          return { u, score };
        })
        .sort((a, b) => b.score - a.score);

      if (availUnis.length > 0) {
        const res = this.engine.executeAssociationAction({
          xBoost: 0,
          taskType: 'university',
          targetId: availUnis[0].u.id
        });
        if (res.ok) return true;
      }
    }

    // 强度 3 抢占在场合作动物园/魔法学院（匹配手牌大洲、强制大洲前置与繁育计划需求）
    const partnerUsedCount = player.assocTasksUsedThisBreak.filter(t => t === 'partner').length;
    const partnerNeedWorkers = partnerUsedCount >= 1 ? 2 : 1;
    const blocked3rdPartner = player.partners.length === 2 && !Object.values(player.actionUpgrades).some(Boolean);
    if (
      baseStr >= 3 &&
      player.partners.length < 4 &&
      !blocked3rdPartner &&
      partnerUsedCount < 2 &&
      player.availableWorkers >= partnerNeedWorkers
    ) {
      const activeProjects = state.activeProjects || [];
      const availConts = Object.keys(pack.continents)
        .filter(cid => !player.partners.includes(cid) && (state.partnerPool[cid] || 0) > 0)
        .map(cid => {
          let score = 4;
          for (const c of player.hand) {
            if (c.continent === cid) {
              score += 8;
              if (c.reqPartner) score += 7;
            }
            if (c.type === 'project' && c.targetTag === cid) score += 6;
          }
          for (const prj of activeProjects) {
            if (prj.targetTag === cid) score += 5;
            if (prj.checkMode === 'breeding_program' && Array.isArray(prj.tiers)) {
              if (prj.tiers.some(t => t.partnerReq === cid && ((prj.tierClaims?.[t.id] || []).length === 0))) {
                score += 6;
              }
            }
          }
          if (player.partners.length === 1) score += 4; // 第 2 座合作园解锁行动卡升级
          return { cid, score };
        })
        .sort((a, b) => b.score - a.score);

      if (availConts.length > 0) {
        const res = this.engine.executeAssociationAction({
          xBoost: 0,
          taskType: 'partner',
          targetId: availConts[0].cid
        });
        if (res.ok) return true;
      }
    }

    return false;
  }

  _tryPlaySponsor(player) {
    const baseStr = this.engine.getActionStrength(player, 'sponsors', 0);
    if (baseStr < 1) return false;
    const sponsors = player.hand.filter(c => c.type === 'sponsor');
    for (const sp of sponsors) {
      const check = this.engine.canPlaySponsor(player, sp, baseStr, null);
      if (check.ok) {
        const res = this.engine.executeSponsorsAction({
          xBoost: 0,
          mode: 'play',
          cardId: sp.id
        });
        if (res.ok) return true;
      }
    }
    return false;
  }

  _tryCardsAction(player, allowStr1 = false) {
    const baseStr = this.engine.getActionStrength(player, 'cards', 0);
    if (baseStr < (allowStr1 ? 1 : 2)) return false;
    const clampedStr = Math.min(5, baseStr);
    const upgraded = this.engine.isActionUpgraded(player, 'cards');
    const table = upgraded ? CARDS_TABLE_L2[clampedStr] : CARDS_TABLE_L1[clampedStr];
    if (!table) return false;

    if (table.canSnap) {
      // 原版规则：Snap 截胡无视声望范围限制，扫描全部 1~6 号槽位
      let snapIdx = null;
      let bestVal = -1;
      for (let i = 0; i < this.engine.state.display.length; i++) {
        const c = this.engine.state.display[i];
        if (c && (c.type === 'animal' || c.type === 'sponsor')) {
          const v = (c.appeal || 0) + (c.conservation || 0) * 3 + (c.type === 'animal' ? 2 : 1);
          if (v > bestVal) {
            bestVal = v;
            snapIdx = i;
          }
        }
      }
      if (snapIdx !== null) {
        const res = this.engine.executeCardsAction({ xBoost: 0, mode: 'snap', snapIndex: snapIdx });
        if (res.ok) return true;
      }
    }

    const res = this.engine.executeCardsAction({ xBoost: 0, mode: 'draw' });
    return res.ok;
  }
}
