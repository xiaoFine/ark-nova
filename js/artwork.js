// ============================================================================
// 《方舟动物园》Ark Nova — 《万智牌》风格加粗分色双框写实卡牌渲染器 & 零 Emoji 转换器
// ============================================================================

import { CONTINENTS, CATEGORIES } from './data.js?v=3.4.7-3';
import { svgIcon, tagIcon } from './icons.js?v=3.4.7-3';
import { ART_ASSET_REV } from './version.js?v=3.4.7-3';

const loadedPhotoCache = new Map();
const photoListeners = new Set();

export function onPhotoLoaded(cb) {
  photoListeners.add(cb);
}

export function getLoadedPhotoImage(url) {
  if (!url) return null;
  const cached = loadedPhotoCache.get(url);
  if (cached && cached !== 'loading' && cached !== 'error') {
    return cached;
  }
  if (!cached) {
    loadedPhotoCache.set(url, 'loading');
    const img = new Image();
    img.onload = () => {
      loadedPhotoCache.set(url, img);
      photoListeners.forEach(fn => fn(url, img));
    };
    img.onerror = () => {
      loadedPhotoCache.set(url, 'error');
    };
    img.src = url;
  }
  return null;
}

// ============================================================================
// 将 data.js / engine.js 动态文本中残留的系统 Emoji 统一替换为哑光鎏金矢量 SVG
// ============================================================================
const EMOJI_ICON_MAP = [
  ['🎟️', 'appeal', 'gold'],
  ['🎟',  'appeal', 'gold'],
  ['🛡️', 'conservation', 'emerald'],
  ['🛡',  'conservation', 'emerald'],
  ['💰',  'coin', 'gold'],
  ['📖',  'reputation', 'sky'],
  ['🔬',  'science', 'emerald'],
  ['✖️', 'xtoken', 'violet'],
  ['✖',  'xtoken', 'violet'],
  ['☕',  'coffee', 'gold'],
  ['👷',  'worker', 'gold'],
  ['⬆️', 'upgrade', 'gold'],
  ['⬆',  'upgrade', 'gold'],
  ['🐾',  'animals', 'gold'],
  ['🏗️', 'build', 'gold'],
  ['🏗',  'build', 'gold'],
  ['🤝',  'association', 'gold'],
  ['🏛️', 'sponsors', 'gold'],
  ['🏛',  'sponsors', 'gold'],
  ['🃏',  'cards', 'gold'],
  ['🗂️', 'cards', 'gold'],
  ['🗂',  'cards', 'gold'],
  ['🎓',  'university', 'sky'],
  ['🌍',  'globe', 'gold'],
  ['💧',  'water', 'sky'],
  ['🪨',  'rock', 'gold'],
  ['🌿',  'herbivore', 'emerald'],
  ['🦁',  'predator', 'gold'],
  ['🦊',  'predator', 'gold'],
  ['🦅',  'bird', 'sky'],
  ['🦎',  'reptile', 'emerald'],
  ['🦍',  'primate', 'gold'],
  ['🐻',  'bear', 'gold'],
  ['🐐',  'petting', 'gold'],
  ['🎋',  'asia', 'emerald'],
  ['🏔️', 'rock', 'gold'],
  ['🏔',  'rock', 'gold'],
  ['⛰️', 'rock', 'gold'],
  ['⛰',  'rock', 'gold'],
  ['🦘',  'australia', 'gold'],
  ['🐘',  'herbivore', 'gold'],
  ['🦏',  'herbivore', 'gold'],
  ['🔥',  'flame', 'gold'],
  ['🏆',  'trophy', 'gold'],
  ['⚡',  'bolt', 'gold'],
  ['🔄',  'rotate', 'gold'],
  ['🌟',  'sponsors', 'gold'],
  ['☀️', 'sponsors', 'gold'],
  ['☀',  'sponsors', 'gold'],
  ['🏪',  'kiosk', 'gold'],
  ['🟩',  'hex', 'emerald'],
  ['🌳',  'hex', 'emerald'],
  ['🏞️', 'hex', 'emerald'],
  ['🏞',  'hex', 'emerald'],
  ['🐋',  'sea', 'sky'],
  ['🪸',  'reef', 'gold'],
  ['🌊',  'wave', 'sky'],
  ['🐠',  'aquarium_small', 'sky'],
  ['🏰',  'europe', 'gold'],
  ['⚜️', 'africa', 'sky'],
  ['⚜',  'africa', 'sky'],
  ['🌸',  'asia', 'violet'],
  ['🐉',  'predator', 'gold'],
  ['🦄',  'herbivore', 'emerald'],
  ['🐍',  'reptile', 'emerald'],
  ['🐒',  'primate', 'gold'],
  ['✨',  'wand', 'violet'],
  ['🪄',  'wand', 'violet']
];

const TONE_CLASS_DARK = {
  gold: 'ico-gold',
  emerald: 'ico-emerald',
  sky: 'ico-sky',
  violet: 'ico-violet'
};

const TONE_CLASS_LIGHT = {
  gold: 'ico-parch-gold',
  emerald: 'ico-parch-emerald',
  sky: 'ico-parch-sky',
  violet: 'ico-parch-violet'
};

export function formatGameText(raw, theme = 'dark', size = 12) {
  if (!raw) return '';
  let out = String(raw);
  const palette = theme === 'light' ? TONE_CLASS_LIGHT : TONE_CLASS_DARK;
  for (const [emoji, iconKey, tone] of EMOJI_ICON_MAP) {
    if (out.includes(emoji)) {
      const svg = svgIcon(iconKey, `inline-ico ${palette[tone] || ''}`, size);
      out = out.split(emoji).join(svg);
    }
  }
  return out;
}

export function stripEmojisPlain(raw) {
  if (!raw) return '';
  let out = String(raw);
  for (const [emoji] of EMOJI_ICON_MAP) {
    if (out.includes(emoji)) out = out.split(emoji).join('');
  }
  return out.replace(/\s{2,}/g, ' ').trim();
}

function resolveProjectIconKey(card, continentsMap = CONTINENTS, categoriesMap = CATEGORIES) {
  if (!card) return 'conservation';
  if (card.checkMode === 'breeding_program' && card.tiers?.[0]?.tagReq) {
    return card.tiers[0].tagReq;
  }
  if (card.targetTag && (continentsMap[card.targetTag] || categoriesMap[card.targetTag])) {
    return card.targetTag;
  }
  if (Array.isArray(card.targetTags) && card.targetTags.length) {
    const t0 = card.targetTags[0];
    if (continentsMap[t0] || categoriesMap[t0]) return t0;
  }
  if (card.checkMode === 'distinct_continents' || card.metric === 'unique_continents') return 'globe';
  if (card.checkMode === 'distinct_categories' || card.metric === 'unique_categories') return 'animals';
  if (card.metric === 'water_adjacent_enclosures') return 'water';
  if (card.metric === 'rock_adjacent_enclosures') return 'rock';
  if (card.metric === 'large_enclosures') return 'hex';
  return 'conservation';
}

const KEEP_4_FRAME_IDS = new Set(['wiz_601', 'wiz_607', 'wiz_608', 'wiz_615']);

export function resolveArtUrl(url) {
  if (!url || typeof url !== 'string') return url;
  if (
    !url.includes('assets/cards_wizarding/') &&
    !url.includes('assets/cards_wizarding_anim/') &&
    !url.includes('assets/actions/')
  ) {
    return url;
  }
  const base = url.split('?')[0];
  return `${base}?v=${ART_ASSET_REV}`;
}

function resolveAnimFrames(card) {
  if (card && (card.animFrames === 2 || card.animFrames === 3 || card.animFrames === 4)) {
    return card.animFrames;
  }
  const id = (card && card.id) || '';
  if (KEEP_4_FRAME_IDS.has(id)) return 4;
  if (id.startsWith('wsp_')) return 2;
  if (id.startsWith('wiz_')) return 3;
  return 4;
}

export function renderLivingArtOverlay(card, isWizarding) {
  if (!isWizarding || !card || !card.animSpriteUrl) return '';
  const frames = resolveAnimFrames(card);
  const spriteUrl = resolveArtUrl(card.animSpriteUrl);
  return `
    <div class="living-sprite-stage living-frames-${frames}" data-anim-frames="${frames}" aria-hidden="true">
      <div class="living-layer living-layer-a" style="background-image:url('${spriteUrl}')"></div>
      <div class="living-layer living-layer-b" style="background-image:url('${spriteUrl}')"></div>
      <div class="living-magic-aura"></div>
    </div>
  `;
}

// ============================================================================
// 《万智牌 (MTG)》经典五段式均衡实体卡牌 HTML 渲染器
// 1. 顶栏标题价格条 (Header Bar — 位于卡图正上方，完全不遮挡画面)
// 2. 纯净相框画幅 (Framed Art Box — 仅左下角极精巧尺寸/地形微标，主体呼吸感拉满)
// 3. 类别与生态标识腰带 (MTG Type & Tags Line — 紧贴卡图正下方)
// 4. 均衡羊皮纸规则文本框 (Rules Text Box — 舒适行高与留白)
// 5. 底部金属浮雕收益脚栏 (Rewards Bar — 锚定视觉重心)
// ============================================================================
export function renderCardHTML(card, options = {}) {
  const pack = options.pack || null;
  const continentsMap = (pack && pack.continents) || CONTINENTS;
  const categoriesMap = (pack && pack.categories) || CATEGORIES;
  const isWizarding = Boolean(pack && pack.themeId === 'wizarding');
  const hasLivingArt = isWizarding && Boolean(card && card.animSpriteUrl);
  const livingFrameCls = hasLivingArt ? ` has-living-art living-style-${card.animStyle || 'gold'}` : '';
  const livingArtHTML = renderLivingArtOverlay(card, isWizarding);
  const coinUnit = (pack && pack.preset && pack.preset.terms && pack.preset.terms.coin) || '金币';

  const fallbackImg = isWizarding
    ? resolveArtUrl('./assets/cards_wizarding/wsp_301.jpg')
    : './assets/cards/prj_base_species.jpg';
  const imgSrc = resolveArtUrl(card.photoUrl || fallbackImg);
  const imgOnError = `var el=this,n=Number(el.dataset.rt||0);if(n<2){el.dataset.rt=String(n+1);var b=el.dataset.orig||el.getAttribute('src');el.dataset.orig=b;setTimeout(function(){el.src=b+(b.indexOf('?')>=0?'&':'?')+'rt='+(n+1);},n===0?350:900);}else if(!el.dataset.fb){el.dataset.fb='1';el.src='${fallbackImg}';}`;

  const isCompact = Boolean(options.compact);
  const selClass = options.selected ? 'is-selected' : '';
  const playClass = options.playable === true ? 'is-playable' : options.playable === false ? 'is-unplayable' : '';
  const compactClass = isCompact ? 'is-compact' : '';
  const rwdIcoSize = isCompact ? 9 : 11;
  const tagIcoSize = isCompact ? 9 : 11;

  const slotBadgeHTML = options.slotBadge
    ? `<div class="slot-ribbon">${options.slotBadge}${options.locked ? svgIcon('lock', 'ico-gold', 8) : ''}</div>`
    : '';

  // --------------------------------------------------------------------------
  // 1. 动物/奇兽卡 (暖金琥珀加粗双层边框)
  // --------------------------------------------------------------------------
  if (card.type === 'animal') {
    const cont = card.continent ? continentsMap[card.continent] : null;
    const cat = categoriesMap[card.category] || categoriesMap.herbivore || CATEGORIES.herbivore;
    const shownCost = options.discountedCost !== undefined ? options.discountedCost : card.cost;
    const hasDiscount = shownCost < card.cost;

    const sizeMini = card.reqPettingZoo
      ? `<span class="art-micro-pill petting" title="${isWizarding ? '需海格萌兽小屋' : '需爱宠动物园'}">${svgIcon('petting', '', isCompact ? 9 : 10)}${isWizarding ? '萌' : '宠'}</span>`
      : `<span class="art-micro-pill size" title="所需空间 ${card.size} 格">${svgIcon('hex', '', isCompact ? 9 : 10)}${card.size}</span>`;

    const envMicro = [];
    if (card.flock === true) envMicro.push(`<span class="art-micro-pill flock" title="群居动物：若园内已有食草动物入驻在尺寸≥本卡的标准围栏中，可0占地免费合住">${svgIcon('flock', '', isCompact ? 8 : 9)}群</span>`);
    if (card.seaSlots) envMicro.push(`<span class="art-micro-pill sea" title="可入驻水族馆（占 ${card.seaSlots} 海水舱）">${svgIcon('sea', '', isCompact ? 8 : 9)}${card.seaSlots}</span>`);
    if (card.reef) envMicro.push(`<span class="art-micro-pill reef" title="珊瑚礁共振生物">${svgIcon('reef', '', isCompact ? 8 : 9)}</span>`);
    if (card.wave) envMicro.push(`<span class="art-micro-pill wave" title="海浪标记：进入展示区自动冲刷淘汰1号位">${svgIcon('wave', '', isCompact ? 8 : 9)}</span>`);
    if (card.water && !card.seaSlots) envMicro.push(`<span class="art-micro-pill water" title="需邻接水域 ${card.water}">${svgIcon('water', '', isCompact ? 8 : 9)}${card.water}</span>`);
    if (card.rock) envMicro.push(`<span class="art-micro-pill rock" title="需邻接岩石 ${card.rock}">${svgIcon('rock', '', isCompact ? 8 : 9)}${card.rock}</span>`);

    const prereqMicro = [];
    if (card.dangerRating) {
      const dangerCls = card.dangerRating.length >= 5 ? 'danger-5' : card.dangerRating.length === 4 ? 'danger-4' : 'danger-low';
      prereqMicro.push(`<span class="art-micro-pill danger ${dangerCls}" title="英国魔法部危险评级：${card.dangerRating}">${card.dangerRating}</span>`);
    }
    if (card.reqAnimLvl2) prereqMicro.push(`<span class="art-micro-pill lvl2" title="需${isWizarding ? '奇兽' : '动物'} II 级">II</span>`);
    if (card.reqPartner) {
      const pc = continentsMap[card.reqPartner];
      if (pc) prereqMicro.push(`<span class="art-micro-pill partner" style="background:${pc.color}" title="需${pc.name}${isWizarding ? '结盟' : '合作园'}">合:${pc.short}</span>`);
    }
    if (card.prereqTags && card.prereqTags.length) {
      card.prereqTags.forEach(t => {
        const info = categoriesMap[t] || continentsMap[t];
        if (info) prereqMicro.push(`<span class="art-micro-pill prereq" title="前置标识：${info.name}">${tagIcon(t, 'ico-gold', 9)}${info.short || ''}</span>`);
      });
    }

    const typeLabel = isCompact
      ? `${cont ? cont.short : ''}${cont ? '·' : ''}${cat.name.slice(0, 2)}`
      : `${cont ? cont.name : (isWizarding ? '魔法界' : '野生')} · ${cat.name}`;

    const tagPips = [
      cont ? `<span class="mtg-tag-pip" style="background:${cont.color}" title="${cont.name}">${cont.short}</span>` : '',
      `<span class="mtg-tag-pip" style="background:${cat.color}" title="${cat.name}">${tagIcon(cat.id, '', tagIcoSize)}</span>`,
      ...(card.extraTags || []).map(et => {
        const info = categoriesMap[et] || continentsMap[et];
        return info ? `<span class="mtg-tag-pip" style="background:${info.color}" title="${info.name}">${tagIcon(et, '', tagIcoSize)}</span>` : '';
      })
    ].join('');

    const abilityHTML = card.ability
      ? `<div class="mtg-rules-text" title="${stripEmojisPlain(card.ability.desc)}"><strong>${card.ability.title}</strong>：${formatGameText(card.ability.desc, 'light', 10)}</div>`
      : `<div class="mtg-rules-text is-flavor">${isWizarding ? '珍稀的神奇动物保护物种，为保护区带来卓越魔法奇观。' : '优雅的园区核心展示物种，可吸引大量游客并提升园区声誉。'}</div>`;

    return `
      <div class="ark-card ark-card-animal ${selClass} ${playClass} ${compactClass}" data-card-id="${card.id}">
        <div class="card-inner-sheet">
          <div class="mtg-header-bar animal-hdr">
            <span class="card-title-cn" title="${card.name}">${card.name}</span>
            <span class="mtg-cost-coin ${hasDiscount ? 'discounted' : ''}" title="费用 ${shownCost} ${coinUnit} (原价 ${card.cost})">
              ${svgIcon('ark_currency', '', isCompact ? 8 : 9)}${shownCost}
            </span>
          </div>

          <div class="mtg-art-frame${livingFrameCls}">
            <img src="${imgSrc}" alt="${card.name}" class="card-hero-img" loading="eager" onerror="${imgOnError}" />
            ${livingArtHTML}
            <div class="art-micro-bar">
              ${sizeMini}${envMicro.join('')}${prereqMicro.join('')}
            </div>
            ${slotBadgeHTML}
          </div>

          <div class="mtg-type-bar animal-type">
            <span class="mtg-type-text">${typeLabel}</span>
            <span class="mtg-tags-group">${tagPips}</span>
          </div>

          ${!isCompact ? `<div class="mtg-rules-box">${abilityHTML}</div>` : ''}

          <div class="mtg-footer-bar">
            ${card.appeal ? `<span class="rwd-badge appeal">${svgIcon('appeal', 'ico-parch-gold', rwdIcoSize)}+${card.appeal}</span>` : ''}
            ${card.conservation ? `<span class="rwd-badge cons">${svgIcon('conservation', 'ico-parch-emerald', rwdIcoSize)}+${card.conservation}</span>` : ''}
            ${card.rep ? `<span class="rwd-badge rep">${svgIcon('reputation', 'ico-parch-sky', rwdIcoSize)}+${card.rep}</span>` : ''}
          </div>

          ${options.reason ? `<div class="card-warn-footer">${formatGameText(options.reason, 'dark', 10)}</div>` : ''}
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 2. 赞助商/支援机构卡 (皇家蔚蓝加粗双层边框)
  // --------------------------------------------------------------------------
  if (card.type === 'sponsor') {
    const tagPips = (card.tags || []).map(t => {
      const info = categoriesMap[t] || continentsMap[t];
      return info ? `<span class="mtg-tag-pip" style="background:${info.color}" title="${info.name}">${tagIcon(t, '', tagIcoSize)}</span>` : '';
    }).join('');

    const rawIncome = String(card.incomeText || '').trim();
    const rawEffect = String(card.effectText || '').trim();
    const hasRecurring = Boolean(
      card.incomeCoins ||
      card.incomeRep ||
      card.incomeDraw ||
      ['science_lab', 'cable_car', 'reef_income', 'zoo_school'].includes(card.passive) ||
      rawIncome.includes('休息')
    );
    const hasPassive = Boolean(
      (card.passive && !['science_lab', 'cable_car', 'reef_income', 'zoo_school'].includes(card.passive)) ||
      /^被动/.test(rawIncome)
    );
    const cleanedIncome = rawIncome
      .replace(/^每次(?:咖啡|黄油啤酒)?休息(?:阶段)?[：:]\s*/, '')
      .replace(/^被动[：:]\s*/, '');

    const ruleLines = [];
    if (cleanedIncome) {
      const badgeCls = hasRecurring ? 'is-recurring' : (hasPassive ? 'is-passive' : 'is-instant');
      const badgeTxt = hasRecurring ? '每次休息' : (hasPassive ? '常驻被动' : '即时');
      ruleLines.push(
        `<div class="spo-rule-line"><span class="spo-timing-badge ${badgeCls}">${badgeTxt}</span><span class="spo-rule-txt">${formatGameText(cleanedIncome, 'light', 10)}</span></div>`
      );
    } else if (rawEffect) {
      ruleLines.push(
        `<div class="spo-rule-line"><span class="spo-timing-badge is-instant">即时</span><span class="spo-rule-txt">${formatGameText(rawEffect, 'light', 10)}</span></div>`
      );
    }
    if (card.endGameCheck && card.endGameCheck.conservation) {
      const egInfo = categoriesMap[card.endGameCheck.tag] || continentsMap[card.endGameCheck.tag];
      const egName = (egInfo && egInfo.name) || card.endGameCheck.tag;
      ruleLines.push(
        `<div class="spo-rule-line"><span class="spo-timing-badge is-endgame">终局</span><span class="spo-rule-txt">${egName} ≥ ${card.endGameCheck.count} → +${card.endGameCheck.conservation} ${svgIcon('conservation', 'inline-ico ico-parch-emerald', 10)}</span></div>`
      );
    }
    const rulesDetail = ruleLines.join('');

    const wavePill = card.wave
      ? `<span class="art-micro-pill wave" title="海浪标记：进入展示区自动冲刷淘汰1号位">${svgIcon('wave', '', isCompact ? 8 : 9)}</span>`
      : '';

    const footerBadges = [];
    if (card.appeal) footerBadges.push(`<span class="rwd-badge appeal" title="打出时立即获得魅力">${svgIcon('appeal', 'ico-parch-gold', rwdIcoSize)}+${card.appeal}</span>`);
    if (card.conservation) footerBadges.push(`<span class="rwd-badge cons" title="打出时立即获得保护点">${svgIcon('conservation', 'ico-parch-emerald', rwdIcoSize)}+${card.conservation}</span>`);
    if (card.rep) footerBadges.push(`<span class="rwd-badge rep" title="打出时立即获得声望">${svgIcon('reputation', 'ico-parch-sky', rwdIcoSize)}+${card.rep}</span>`);
    if (card.immediateCoins) footerBadges.push(`<span class="rwd-badge coin" title="打出时立即获得金币">${svgIcon('coin', 'ico-parch-gold', rwdIcoSize)}+${card.immediateCoins}</span>`);
    if (card.immediateXTokens) footerBadges.push(`<span class="rwd-badge xtok" title="打出时立即获得 X 标记">${svgIcon('xtoken', 'ico-parch-gold', rwdIcoSize)}+${card.immediateXTokens}</span>`);
    if (card.incomeCoins > 0) footerBadges.push(`<span class="rwd-badge recurring-inc" title="每次休息持续获得金币">${svgIcon('coffee', '', rwdIcoSize)}+${card.incomeCoins}</span>`);
    else if (card.incomeRep > 0) footerBadges.push(`<span class="rwd-badge recurring-inc" title="每次休息持续获得声望">${svgIcon('coffee', '', rwdIcoSize)}+${card.incomeRep}声</span>`);
    else if (card.incomeDraw > 0) footerBadges.push(`<span class="rwd-badge recurring-inc" title="每次休息持续抽牌">${svgIcon('coffee', '', rwdIcoSize)}+${card.incomeDraw}牌</span>`);
    else if (hasRecurring && !isCompact) footerBadges.push(`<span class="rwd-badge recurring-inc" title="每次休息触发收益">${svgIcon('coffee', '', rwdIcoSize)}休息</span>`);
    if (footerBadges.length === 0) {
      footerBadges.push(`<span class="rwd-badge coin">${svgIcon(hasPassive ? 'bolt' : 'coffee', 'ico-parch-gold', rwdIcoSize)}${hasPassive ? '被动' : '收益'}</span>`);
    }

    return `
      <div class="ark-card ark-card-sponsor ${selClass} ${playClass} ${compactClass}" data-card-id="${card.id}">
        <div class="card-inner-sheet">
          <div class="mtg-header-bar sponsor-hdr">
            <span class="card-title-cn" title="${card.name}">${card.name}</span>
            <span class="mtg-cost-coin sponsor-lvl" title="所需支援行动强度 ${card.level}">
              ${card.level}
            </span>
          </div>

          <div class="mtg-art-frame${livingFrameCls}">
            <img src="${imgSrc}" alt="${card.name}" class="card-hero-img" loading="eager" onerror="${imgOnError}" />
            ${livingArtHTML}
            <div class="art-micro-bar">
              <span class="art-micro-pill sponsor-tag" title="${isWizarding ? '魔法支援机构' : '赞助商机构'}">${svgIcon(isWizarding ? 'wand' : 'sponsors', '', isCompact ? 8 : 9)}Lv.${card.level}</span>${wavePill}
            </div>
            ${slotBadgeHTML}
          </div>

          <div class="mtg-type-bar sponsor-type">
            <span class="mtg-type-text">${isWizarding ? (isCompact ? '魔法机构' : '魔法支援机构') : (isCompact ? '赞助机构' : '现代赞助机构')}</span>
            <span class="mtg-tags-group">${tagPips}</span>
          </div>

          ${!isCompact ? `
            <div class="mtg-rules-box spo-structured-rules">
              <div class="mtg-rules-text" title="${stripEmojisPlain((card.effectText || '') + ' | ' + (card.incomeText || ''))}">${rulesDetail}</div>
            </div>
          ` : ''}

          <div class="mtg-footer-bar">
            ${footerBadges.join('')}
          </div>

          ${options.reason ? `<div class="card-warn-footer">${formatGameText(options.reason, 'dark', 10)}</div>` : ''}
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 3. 保护/保育项目卡 (翡翠森绿加粗双层边框；缩略模式下严格单行横排 3 档确保 100% 等高)
  // --------------------------------------------------------------------------
  const prjIconKey = resolveProjectIconKey(card, continentsMap, categoriesMap);
  const isRelease = card.checkMode === 'release_animal';
  const isBreeding = card.checkMode === 'breeding_program';
  const tiersHTML = isCompact
    ? `<span class="compact-tiers-strip">${svgIcon('conservation', 'ico-parch-emerald', 9)}${(card.tiers || []).map(t => {
        const taken = ((card.tierClaims && card.tierClaims[t.id]) || []).length > 0;
        const reqLabel = isBreeding
          ? `${(continentsMap[t.partnerReq] && continentsMap[t.partnerReq].short) || ''}${t.tagNeed || 2}`
          : (t.need !== undefined ? t.need : (t.tagNeed || ''));
        return `<span class="mini-tier-chip ${taken ? 'taken' : ''}">${reqLabel}▸${t.conservation}</span>`;
      }).join('')}</span>`
    : (card.tiers || []).map(t => {
        const taken = ((card.tierClaims && card.tierClaims[t.id]) || []).length > 0;
        const reqLabel = isBreeding
          ? `${(continentsMap[t.partnerReq] && continentsMap[t.partnerReq].short) || '合'}+${t.tagNeed || 2}`
          : (t.need !== undefined ? t.need : (t.tagNeed || ''));
        return `<span class="mini-tier-pill ${taken ? 'taken' : ''}">${reqLabel}${svgIcon('arrow_right', '', 7)}${svgIcon('conservation', 'ico-parch-emerald', 9)}${t.conservation}</span>`;
      }).join('');

  const prjMicroCls = isRelease ? 'is-release' : (isBreeding ? 'is-breeding' : '');
  const prjMicroTxt = isRelease
    ? (isCompact ? '放归' : '野化放归')
    : isBreeding
      ? (isCompact ? '繁育' : '合作繁育')
      : '计划';
  const prjTypeTxt = isRelease
    ? (isCompact ? '野化放归' : (isWizarding ? '奇兽放归计划' : '野化放归计划'))
    : isBreeding
      ? (isCompact ? '合作繁育' : (isWizarding ? '跨院合作繁育协定' : '跨洲合作繁育计划'))
      : (isWizarding ? (isCompact ? '保育计划' : '魔法保育计划') : (isCompact ? '保护计划' : '国际保护计划'));

  return `
    <div class="ark-card ark-card-project ${selClass} ${playClass} ${compactClass}" data-card-id="${card.id}">
      <div class="card-inner-sheet">
        <div class="mtg-header-bar project-hdr">
          <span class="card-title-cn" title="${card.name}">${card.name}</span>
          <span class="mtg-cost-coin project-seal" title="${isWizarding ? '神奇动物保育计划' : '野生动物保护项目'}">
            ${svgIcon('conservation', '', isCompact ? 9 : 11)}
          </span>
        </div>

        <div class="mtg-art-frame">
          <img src="${imgSrc}" alt="${card.name}" class="card-hero-img" loading="eager" onerror="${imgOnError}" />
          <div class="art-micro-bar">
            <span class="art-micro-pill project-tag ${prjMicroCls}">${svgIcon('conservation', '', isCompact ? 8 : 9)}${prjMicroTxt}</span>
          </div>
          ${slotBadgeHTML}
        </div>

        <div class="mtg-type-bar project-type">
          <span class="mtg-type-text">${prjTypeTxt}</span>
          <span class="mtg-tags-group">
            <span class="mtg-tag-pip" style="background:#0d5c3b">${svgIcon(prjIconKey, '', tagIcoSize)}</span>
          </span>
        </div>

        ${!isCompact ? `
          <div class="mtg-rules-box">
            <div class="mtg-rules-text">${formatGameText(card.desc, 'light', 10)}</div>
          </div>
        ` : ''}

        <div class="mtg-footer-bar tiers-inline">
          ${tiersHTML}
        </div>

        ${options.reason ? `<div class="card-warn-footer">${formatGameText(options.reason, 'dark', 10)}</div>` : ''}
      </div>
    </div>
  `;
}
