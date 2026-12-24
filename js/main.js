// ============================================================================
// 《方舟动物园》Ark Nova — 主交互控制器 (黑曜石哑光鎏金 HUD · 全矢量图标版)
// ============================================================================

import {
  CARDS_TABLE_L1,
  CARDS_TABLE_L2,
  CONSERVATION_UNLOCK_BONUSES,
  DONATION_COSTS,
  getCrossoverAppeal,
  getReputationReach
} from './data.js?v=3.4.7-8';
import { THEME_PRESETS, buildActivePack } from './packs.js?v=3.4.7-8';
import { ArkNovaEngine } from './engine.js?v=3.4.7-8';
import { ArkNovaAI } from './ai.js?v=3.4.7-8';
import { renderCardHTML, formatGameText, stripEmojisPlain, resolveArtUrl, renderLivingArtOverlay } from './artwork.js?v=3.4.7-8';
import { ZooMapRenderer } from './mapRenderer.js?v=3.4.7-8';
import { SoundManager } from './audio.js';
import { ICONS, ICON_ALIASES, svgIcon, tagIcon } from './icons.js?v=3.4.7-8';
import { APP_VERSION, RELEASE_DATE, CHANGELOG_RELEASES } from './version.js?v=3.4.7-8';
import { AssetCacheManager } from './assetCache.js?v=3.4.7-8';

const SEAT_PRESETS = THEME_PRESETS.real_world.defaultSeats;
const ALL_DEFAULT_PRESET_NAMES = new Set([
  ...THEME_PRESETS.real_world.defaultSeats.map(p => p.name),
  ...THEME_PRESETS.wizarding.defaultSeats.map(p => p.name)
]);

const BANNER_CHEVRON_SVG = `<svg class="banner-chevron" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 4.2L6 7.8L9.5 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const UNI_HUD_META = {
  uni_rep_sci:  { short: '自然科研', perk: '+1声/+1科', top: '#138a80', mid: '#0b5f5a', bot: '#063836' },
  uni_rep2:     { short: '皇家学院', perk: '+2声望',    top: '#2a62cf', mid: '#1a3f8f', bot: '#0e2457' },
  uni_hand_sci: { short: '生态管理', perk: '5手/+2科',  top: '#8a35d4', mid: '#5d1d96', bot: '#370e5c' }
};

const PARTNER_HUD_BG = {
  africa:    { top: '#df9421', mid: '#ab630c', bot: '#6e3a04' },
  europe:    { top: '#2c6bd4', mid: '#1b4594', bot: '#0e2759' },
  asia:      { top: '#119366', mid: '#0a6345', bot: '#053b29' },
  americas:  { top: '#cc2b31', mid: '#91181e', bot: '#590b10' },
  australia: { top: '#d65d20', mid: '#9e3b0d', bot: '#612105' }
};

const WIZ_PARTNER_HUD_BG = {
  europe:    { top: '#be123c', mid: '#881337', bot: '#4c0519' },
  africa:    { top: '#2563eb', mid: '#1d4ed8', bot: '#1e3a8a' },
  americas:  { top: '#059669', mid: '#047857', bot: '#064e3b' },
  asia:      { top: '#9333ea', mid: '#6b21a8', bot: '#3b0764' },
  australia: { top: '#d97706', mid: '#92400e', bot: '#451a03' }
};

// 横向飘展锦旗双层金线绣边 + 尖端/燕尾金穗 SVG (挂于竖直拉丝黄铜旗杆右侧)
const H_SHIELD_STITCH_SVG = `<svg class="pennant-stitch" viewBox="0 0 130 44" preserveAspectRatio="none" aria-hidden="true">
  <polygon points="3,4 107,4 125,22 107,40 3,40" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
  <polygon points="7,8 105,8 119,22 105,36 7,36" fill="none" stroke="currentColor" stroke-width="0.95" stroke-opacity="0.65" stroke-linejoin="round"/>
  <path class="pennant-fringe" d="M111,6 L116,6 M115,11 L120,11 M120,16 L125,16 M124,22 L129,22 M120,28 L125,28 M115,33 L120,33 M111,38 L116,38" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

const H_SWALLOW_STITCH_SVG = `<svg class="pennant-stitch" viewBox="0 0 136 52" preserveAspectRatio="none" aria-hidden="true">
  <polygon points="3,4 130,4 115,26 130,48 3,48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
  <polygon points="7,8 124,8 110,26 124,44 7,44" fill="none" stroke="currentColor" stroke-width="0.95" stroke-opacity="0.65" stroke-linejoin="round"/>
  <path class="pennant-fringe" d="M129,6 L134,6 M125,12 L130,12 M121,19 L126,19 M117,26 L122,26 M121,33 L126,33 M125,40 L130,40 M129,46 L134,46" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

// 协会版图内部迷你竖挂锦旗 SVG (保留供 #association-view 复用)
const SHIELD_STITCH_SVG = `<svg class="pennant-stitch" viewBox="0 0 100 144" preserveAspectRatio="none" aria-hidden="true">
  <polygon points="5,4 95,4 95,108 50,136 5,108" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
</svg>`;

const SWALLOW_STITCH_SVG = `<svg class="pennant-stitch" viewBox="0 0 120 112" preserveAspectRatio="none" aria-hidden="true">
  <polygon points="4,4 116,4 116,102 60,86 4,102" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
</svg>`;

class ArkNovaApp {
  constructor() {
    this.sound = new SoundManager();
    this.engine = new ArkNovaEngine(
      state => this.onStateUpdated(state),
      sfx => this.sound.play(sfx)
    );
    this.ai = new ArkNovaAI(this.engine);

    // UI 瞬态控制状态
    this.setupThemeId = 'real_world'; // 'real_world' | 'wizarding'
    this.setupMarineExpansion = true; // 默认启用《海洋世界与现代野化》扩展包，可自由取消回归原版
    this.seatConfigs = JSON.parse(JSON.stringify(THEME_PRESETS.real_world.defaultSeats.slice(0, 2)));
    this.stageMode = 'zoo'; // 'zoo' | 'association'
    this.viewingPlayerId = null;
    this.riverCollapsed = false;
    this.riverFullMode = false; // false = 等高缩略模式, true = 完整 MTG 阅读模式
    this.bannerCollapsed = { partners: false, unis: false };
    this.summaryPrefs = this._loadSummaryPrefs();
    this.logCategoryFilter = 'all';
    this.logPlayerFilter = null;

    // 当前选中的行动卡工作流状态
    this.activeAction = null; // null | { id, xBoost, ... }
    this.pendingFreeBuild = null; // null | { decisionId, playerId, subKind, buildingType, shapeVariant, rotation, stagedAnchorKey, errorMsg }
    this._freeBuildFlashTimer = null;
    this.decisionSelection = new Set();
    this.activeDecisionId = null;
    this._decisionBatch = { seenIds: new Set(), completed: 0, lastHeadId: null };
    this._aiTimer = null;
    this._lastShownSummaryId = null;
    this._activeSummaryKey = null;
    this._summaryTimer = null;
    this._summaryHideTimer = null;
    this._summaryBlockingTurn = false;
    this._settingsOpen = false;
    this.assetCache = new AssetCacheManager(() => this._syncCacheSettingsUI());

    this._initDOM();
    this._hydrateStaticIcons();
    this._syncSettingsMenuUI();
    this._initLayoutObservers();
    this._renderSetupSeats();

    // 若存在未完结的进行中对局存档，刷新页面后直接无缝恢复回当前对局沙盘（支持零打断热更新；想开新对局可随时从右上设置进入）
    if (this.engine.getSavedGameSummary()) {
      this.resumeSavedGame();
    }

    // 启动 Service Worker 本地缓存优先守护与空闲静默预热
    const activeState = this.engine.state;
    this.assetCache.init({
      themeId: (activeState && activeState.themeId) || this.setupThemeId,
      marineExpansion: activeState ? Boolean(activeState.marineExpansion) : this.setupMarineExpansion
    });
  }

  _loadSummaryPrefs() {
    const fallback = { byPlayer: {}, autoCloseMs: 2000 };
    try {
      const raw = localStorage.getItem('ark_nova_summary_prefs_v1');
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const ms = Number(parsed.autoCloseMs);
      const safeMs = Number.isFinite(ms) ? Math.max(500, Math.min(8000, Math.round(ms / 500) * 500)) : 2000;
      const byPlayer = parsed.byPlayer && typeof parsed.byPlayer === 'object' ? { ...parsed.byPlayer } : {};
      return { byPlayer, autoCloseMs: safeMs };
    } catch {
      return fallback;
    }
  }

  _saveSummaryPrefs() {
    try {
      localStorage.setItem('ark_nova_summary_prefs_v1', JSON.stringify(this.summaryPrefs));
    } catch { /* ignore storage errors */ }
  }

  _getSummaryTargetKey(sum) {
    if (!sum || sum.kind === 'break' || !sum.actor || !sum.actor.id) return '_break';
    return sum.actor.id;
  }

  _isAutoCloseForKey(key) {
    return Boolean(this.summaryPrefs && this.summaryPrefs.byPlayer && this.summaryPrefs.byPlayer[key]);
  }

  _formatAutoCloseSec(ms = this.summaryPrefs.autoCloseMs) {
    return (Math.max(500, Number(ms) || 2000) / 1000).toFixed(1);
  }

  _setPlayerAutoClose(key, enabled) {
    if (!this.summaryPrefs.byPlayer) this.summaryPrefs.byPlayer = {};
    this.summaryPrefs.byPlayer[key] = Boolean(enabled);
    this._saveSummaryPrefs();
    this._syncSettingsMenuUI();

    // 若当前屏幕上正显示该玩家/休息的结算浮卡，实时同步勾选状态并立即启停鎏金倒计时
    if (this._summaryBlockingTurn && this._activeSummaryKey === key) {
      const chk = document.getElementById('chk-toast-autoskip');
      if (chk) chk.checked = Boolean(enabled);
      if (enabled) {
        this._startSummaryAutoCloseCountdown();
      } else {
        this._stopSummaryAutoCloseCountdown();
      }
    }
  }

  _setSummaryAutoCloseMs(ms) {
    const clamped = Math.max(500, Math.min(8000, Math.round(ms / 500) * 500));
    this.summaryPrefs.autoCloseMs = clamped;
    this._saveSummaryPrefs();
    this._syncSettingsMenuUI();

    const secEl = document.getElementById('toast-autoskip-sec');
    if (secEl) secEl.textContent = this._formatAutoCloseSec(clamped);

    // 若当前结算浮卡正在自动倒计时中，按新时长平滑重置倒计时
    if (this._summaryBlockingTurn && this._activeSummaryKey && this._isAutoCloseForKey(this._activeSummaryKey)) {
      this._startSummaryAutoCloseCountdown();
    }
  }

  _syncSettingsMenuUI() {
    const soundIco = document.getElementById('sound-menu-ico');
    const soundVal = document.getElementById('sound-menu-val');
    if (soundIco) soundIco.innerHTML = svgIcon(this.sound.muted ? 'sound_off' : 'sound_on', '', 14);
    if (soundVal) {
      soundVal.textContent = this.sound.muted ? '静音' : '开启';
      soundVal.classList.toggle('is-on', !this.sound.muted);
    }

    const folderVal = document.getElementById('folder-menu-val');
    if (folderVal) {
      folderVal.textContent = this.riverCollapsed ? '收起' : '展开';
      folderVal.classList.toggle('is-on', !this.riverCollapsed);
    }

    const foldBtn = document.getElementById('btn-toggle-river');
    if (foldBtn) {
      const txt = foldBtn.querySelector('.fold-txt');
      if (txt) txt.textContent = this.riverCollapsed ? '展开' : '收起';
      foldBtn.classList.toggle('is-folded', this.riverCollapsed);
    }

    // 同步结算自动关闭时长显示、步进禁用态与快捷档位高亮
    const ms = this.summaryPrefs.autoCloseMs;
    const durVal = document.getElementById('settings-dur-val');
    if (durVal) durVal.textContent = `${this._formatAutoCloseSec(ms)}秒`;
    const btnMinus = document.getElementById('btn-dur-minus');
    const btnPlus = document.getElementById('btn-dur-plus');
    if (btnMinus) btnMinus.disabled = ms <= 500;
    if (btnPlus) btnPlus.disabled = ms >= 8000;
    const presetsWrap = document.getElementById('settings-dur-presets');
    if (presetsWrap) {
      presetsWrap.querySelectorAll('.dur-preset-btn').forEach(btn => {
        btn.classList.toggle('active', Number(btn.dataset.ms) === ms);
      });
    }

    // 动态渲染每位玩家 + 咖啡休息的独立「手动 / 自动」开关行
    const listHost = document.getElementById('settings-player-autoclose-list');
    if (listHost) {
      const players = (this.engine && this.engine.state && this.engine.state.players) || [];
      const rows = players.map(p => {
        const isAuto = this._isAutoCloseForKey(p.id);
        const shortName = this._shortPlayerName(p.name);
        return `
          <button type="button" class="settings-player-row" data-summary-key="${p.id}" title="切换 ${shortName} 回合结算浮卡的手动/自动关闭">
            <span class="settings-player-left">
              <span class="settings-mini-av" style="--avatar-ring:${p.color || '#cfa861'}">
                <img src="${p.avatar || SEAT_PRESETS[0].avatar}" alt="${shortName}" />
              </span>
              <span class="settings-player-name">${shortName}</span>
            </span>
            <span class="settings-state-pill ${isAuto ? 'is-on' : ''}">${isAuto ? '自动' : '手动'}</span>
          </button>
        `;
      });

      const breakAuto = this._isAutoCloseForKey('_break');
      rows.push(`
        <button type="button" class="settings-player-row" data-summary-key="_break" title="切换咖啡休息结算浮卡的手动/自动关闭">
          <span class="settings-player-left">
            <span class="settings-mini-av is-coffee-ico">${svgIcon('coffee', 'ico-gold', 11)}</span>
            <span class="settings-player-name">休息结算</span>
          </span>
          <span class="settings-state-pill ${breakAuto ? 'is-on' : ''}">${breakAuto ? '自动' : '手动'}</span>
        </button>
      `);

      listHost.innerHTML = rows.join('');
      listHost.querySelectorAll('.settings-player-row').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.summaryKey;
          this._setPlayerAutoClose(key, !this._isAutoCloseForKey(key));
        });
      });
    }

    this._syncCacheSettingsUI();
  }

  _syncCacheSettingsUI() {
    if (!this.assetCache) return;
    const st = this.assetCache.status;
    const pillEl = document.getElementById('cache-status-pill');
    const metaEl = document.getElementById('cache-stats-line');
    const fillEl = document.getElementById('cache-progress-fill');
    const btnWarm = document.getElementById('btn-cache-prewarm');
    const btnClear = document.getElementById('btn-cache-clear');

    if (!st.supported) {
      if (pillEl) {
        pillEl.textContent = '常规缓存';
        pillEl.classList.remove('is-on');
      }
      if (metaEl) metaEl.textContent = '非 HTTPS 局域网连接，GitHub Pages / HTTPS 下自动启用离线持久图库';
      if (fillEl) fillEl.style.width = '0%';
      if (btnWarm) btnWarm.disabled = true;
      if (btnClear) btnClear.disabled = true;
      return;
    }

    const total = st.totalCount || 414;
    const cached = Math.min(total, st.cachedCount || 0);
    const pct = total > 0 ? Math.min(100, Math.round((cached / total) * 100)) : 0;
    if (fillEl) fillEl.style.width = `${pct}%`;

    if (st.phase === 'warming') {
      const tTotal = st.targetTotal || total;
      const tDone = Math.min(tTotal, st.targetDone || 0);
      const tPct = tTotal > 0 ? Math.min(100, Math.round((tDone / tTotal) * 100)) : pct;
      if (pillEl) {
        pillEl.textContent = `预载 ${tPct}%`;
        pillEl.classList.add('is-on');
      }
      if (metaEl) metaEl.textContent = `静默落盘 ${tDone} / ${tTotal} 张 · 已存 ${st.approxMB} MB`;
      if (btnWarm) {
        btnWarm.disabled = true;
        btnWarm.textContent = '正在预载…';
      }
      if (btnClear) btnClear.disabled = false;
      return;
    }

    if (st.phase === 'clearing') {
      if (pillEl) {
        pillEl.textContent = '清理中';
        pillEl.classList.remove('is-on');
      }
      if (metaEl) metaEl.textContent = '正在清空本地持久化图库缓存…';
      if (btnWarm) btnWarm.disabled = true;
      if (btnClear) btnClear.disabled = true;
      return;
    }

    const isFull = total > 0 && cached >= total;
    if (pillEl) {
      pillEl.textContent = isFull ? '全量就绪' : '缓存优先';
      pillEl.classList.toggle('is-on', cached > 0 || st.swReady);
    }
    if (metaEl) {
      metaEl.textContent = cached > 0
        ? `本地已存 ${cached} / ${total} 张 (${st.approxMB} MB) · 0 请求秒开`
        : `本地已存 0 / ${total} 张 · 浏览或点击预载自动持久化`;
    }
    if (btnWarm) {
      btnWarm.disabled = isFull;
      btnWarm.textContent = isFull ? '全套已就绪' : '预载全套图库';
    }
    if (btnClear) {
      btnClear.disabled = cached === 0;
    }
  }

  _setSettingsOpen(open) {
    this._settingsOpen = Boolean(open);
    const pop = document.getElementById('settings-popover');
    const btn = document.getElementById('btn-settings');
    if (pop) pop.classList.toggle('hidden', !this._settingsOpen);
    if (btn) {
      btn.classList.toggle('active', this._settingsOpen);
      btn.setAttribute('aria-expanded', this._settingsOpen ? 'true' : 'false');
    }
    if (this._settingsOpen && this.assetCache) {
      this.assetCache.refreshStats();
    }
  }

  _toggleFolderCollapsed() {
    this.riverCollapsed = !this.riverCollapsed;
    const sec = document.getElementById('river-section');
    if (sec) sec.classList.toggle('is-folded', this.riverCollapsed);
    this._syncSettingsMenuUI();
    this._syncRiverLayout();
    requestAnimationFrame(() => this._syncRiverLayout());
  }

  _syncFolderHeightVar() {
    const sec = document.getElementById('river-section');
    if (sec) {
      const h = Math.max(34, Math.ceil(sec.getBoundingClientRect().height));
      if (this._lastFolderH !== h) {
        this._lastFolderH = h;
        document.documentElement.style.setProperty('--folder-h', `${h}px`);
      }
    }
  }

  _measureRiverSafeCorridor() {
    const vw = window.innerWidth || document.documentElement.clientWidth || 1440;
    const alliancesHud = document.getElementById('alliances-hud');
    const leaderHub = document.getElementById('leader-hub');

    // 1. 左侧 #alliances-hud 真实右沿（兼顾容器本身、标题胶囊及展开中的旗杆，防收起态圆点外扩碰撞）
    let alliancesRight = vw <= 960 ? 94 : vw <= 1240 ? 102 : 106;
    if (alliancesHud) {
      const hudRect = alliancesHud.getBoundingClientRect();
      if (hudRect.width > 0) {
        alliancesRight = Math.max(alliancesRight, hudRect.right);
      }
      alliancesHud.querySelectorAll('.banner-string-tag').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.right > alliancesRight) {
          alliancesRight = r.right;
        }
      });
      alliancesHud.querySelectorAll('.banner-string:not(.is-collapsed) .v-flagpole-stage').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.right > alliancesRight) {
          alliancesRight = r.right;
        }
      });
    }

    // 2. 右侧 #leader-hub 真实左沿（右上角自然学家大头像与双轨同心环计分仪）
    const fallbackHubW = vw <= 960 ? 174 : vw <= 1240 ? 184 : 196;
    const fallbackHubRight = vw <= 960 ? 8 : 12;
    let leaderLeft = vw - fallbackHubW - fallbackHubRight;
    if (leaderHub) {
      const hubRect = leaderHub.getBoundingClientRect();
      if (hubRect.width > 0) {
        leaderLeft = hubRect.left;
      }
    }

    // 安全走廊留白：左侧距旗杆至少 +10px，右侧距头像计分仪至少 -14px
    const LEFT_CLEARANCE = 10;
    const RIGHT_CLEARANCE = 14;
    const safeLeft = Math.ceil(alliancesRight + LEFT_CLEARANCE);
    const safeRight = Math.floor(leaderLeft - RIGHT_CLEARANCE);
    const corridorW = Math.max(240, safeRight - safeLeft);

    return { vw, alliancesRight, leaderLeft, safeLeft, safeRight, corridorW };
  }

  _syncRiverLayout() {
    const sec = document.getElementById('river-section');
    if (!sec) return;

    const { vw, safeLeft, safeRight, corridorW } = this._measureRiverSafeCorridor();
    const isFull = Boolean(this.riverFullMode);
    const isFolded = Boolean(this.riverCollapsed);

    const riverEl = document.getElementById('display-river');
    const slotCount = riverEl ? riverEl.children.length : 6;
    const cardCount = Math.max(1, slotCount || 6);

    const cs = getComputedStyle(sec);
    const borderX = Math.ceil((parseFloat(cs.borderLeftWidth) || 2) + (parseFloat(cs.borderRightWidth) || 2));

    let folderW;
    let scrollable = false;
    let isFullDense = false;
    let isFullTight = false;

    if (isFolded) {
      // 收起态：仅保留顶部书脊条，严格约束在安全走廊内
      sec.classList.remove('is-scrollable', 'is-full-dense', 'is-full-tight');
      sec.style.setProperty('--river-max-w', `${corridorW}px`);
      sec.style.setProperty('--river-width', 'auto');
      const measuredW = Math.ceil(sec.getBoundingClientRect().width);
      folderW = Math.min(corridorW, Math.max(240, measuredW || 476));
    } else if (isFull) {
      // 完整 MTG 阅读模式：6 张卡牌按可用安全走廊宽度等比自适应；极端窄屏走廊不足时切换容器内平滑横滑
      const MAX_POCKET_W = 150;
      const MIN_POCKET_W = 100;
      const SCROLL_POCKET_W = 114;

      const padX = corridorW >= 954 ? 10 : corridorW >= 760 ? 8 : 7;
      const gap = corridorW >= 760 ? 6 : 5;
      const availForPockets = corridorW - borderX - padX * 2 - gap * Math.max(0, cardCount - 1);
      const fitPocketW = Math.floor(availForPockets / cardCount);

      let pocketW;
      if (fitPocketW >= MIN_POCKET_W) {
        scrollable = false;
        pocketW = Math.min(MAX_POCKET_W, fitPocketW);
        const cardsFolderW = borderX + padX * 2 + cardCount * pocketW + Math.max(0, cardCount - 1) * gap;
        const spineMinW = Math.min(corridorW, 476);
        folderW = Math.min(corridorW, Math.max(cardsFolderW, spineMinW));
      } else {
        scrollable = true;
        pocketW = SCROLL_POCKET_W;
        folderW = corridorW;
      }

      // 等比缩放卡面与插画/段高，确保 6 张牌像素级等高且规则文本框与收益条清晰不挤压
      const cardW = Math.max(88, pocketW - 6);
      const ratio = Math.max(0, Math.min(1, (cardW - 94) / (144 - 94)));
      const cardH = Math.round(176 + ratio * (214 - 176));
      const artH = Math.round(62 + ratio * (88 - 62));
      const hdrH = Math.round(22 + ratio * 2);
      const typeH = Math.round(19 + ratio * 2);
      const ftrH = Math.round(24 + ratio * 2);

      isFullDense = cardW < 126;
      isFullTight = cardW < 110;

      sec.style.setProperty('--river-count', String(cardCount));
      sec.style.setProperty('--river-pad-x', `${padX}px`);
      sec.style.setProperty('--river-gap', `${gap}px`);
      sec.style.setProperty('--river-pocket-w', `${pocketW}px`);
      sec.style.setProperty('--river-full-card-w', `${cardW}px`);
      sec.style.setProperty('--river-full-card-h', `${cardH}px`);
      sec.style.setProperty('--river-full-art-h', `${artH}px`);
      sec.style.setProperty('--river-full-hdr-h', `${hdrH}px`);
      sec.style.setProperty('--river-full-type-h', `${typeH}px`);
      sec.style.setProperty('--river-full-ftr-h', `${ftrH}px`);
      sec.style.setProperty('--river-max-w', `${corridorW}px`);
      sec.style.setProperty('--river-width', `${folderW}px`);
    } else {
      // 缩略模式：保持 6 张牌像素级等高与经典比例，严守左右安全边界
      const desiredPocketW = vw <= 960 ? 76 : vw <= 1240 ? 86 : 98;
      const MIN_COMPACT_POCKET_W = 70;
      const padX = corridorW >= 600 ? 9 : 6;
      const gap = corridorW >= 600 ? 6 : 4;
      const availForPockets = corridorW - borderX - padX * 2 - gap * Math.max(0, cardCount - 1);
      const fitPocketW = Math.floor(availForPockets / cardCount);

      let pocketW;
      if (fitPocketW >= MIN_COMPACT_POCKET_W) {
        scrollable = false;
        pocketW = Math.min(desiredPocketW, fitPocketW);
        const cardsFolderW = borderX + padX * 2 + cardCount * pocketW + Math.max(0, cardCount - 1) * gap;
        const spineMinW = Math.min(corridorW, 476);
        folderW = Math.min(corridorW, Math.max(cardsFolderW, spineMinW));
      } else {
        scrollable = true;
        pocketW = 76;
        folderW = corridorW;
      }

      const compactH = pocketW >= 94 ? 138 : pocketW >= 82 ? 128 : 118;
      const compactArtH = pocketW >= 94 ? 55 : pocketW >= 82 ? 48 : 42;

      sec.style.setProperty('--river-count', String(cardCount));
      sec.style.setProperty('--river-pad-x', `${padX}px`);
      sec.style.setProperty('--river-gap', `${gap}px`);
      sec.style.setProperty('--river-pocket-w', `${pocketW}px`);
      sec.style.setProperty('--river-compact-h', `${compactH}px`);
      sec.style.setProperty('--river-compact-art-h', `${compactArtH}px`);
      sec.style.setProperty('--river-max-w', `${corridorW}px`);
      sec.style.setProperty('--river-width', `${folderW}px`);
    }

    sec.classList.toggle('is-scrollable', scrollable);
    sec.classList.toggle('is-full-dense', isFullDense);
    sec.classList.toggle('is-full-tight', isFullTight);

    // 精准定位：宽屏优先视觉居中于视口；逼近右侧头像或左侧旗杆时自动夹紧在安全走廊内
    let leftPx;
    if (safeRight - safeLeft >= folderW) {
      const idealLeft = Math.round((vw - folderW) / 2);
      leftPx = Math.max(safeLeft, Math.min(safeRight - folderW, idealLeft));
    } else {
      leftPx = Math.max(8, Math.min(vw - folderW - 8, safeLeft));
    }

    sec.style.setProperty('--river-left', `${leftPx}px`);
    sec.style.setProperty('--river-transform', 'none');

    this._syncFolderHeightVar();
  }

  _hydrateStaticIcons() {
    document.querySelectorAll('[data-icon]').forEach(el => {
      const key = el.dataset.icon;
      const size = el.dataset.size ? Number(el.dataset.size) : null;
      if (key) {
        el.innerHTML = svgIcon(key, '', size);
      }
    });
  }

  _initLayoutObservers() {
    let rafPending = false;
    const scheduleSync = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        this._syncRiverLayout();
        this._applyHandFanGeometry();
      });
    };

    if (typeof ResizeObserver !== 'undefined') {
      this._hudResizeObserver = new ResizeObserver(scheduleSync);
      const alliancesHud = document.getElementById('alliances-hud');
      const leaderHub = document.getElementById('leader-hub');
      if (alliancesHud) this._hudResizeObserver.observe(alliancesHud);
      if (leaderHub) this._hudResizeObserver.observe(leaderHub);

      const folder = document.getElementById('river-section');
      if (folder) {
        this._folderHeightObserver = new ResizeObserver(() => this._syncFolderHeightVar());
        this._folderHeightObserver.observe(folder);
      }
    }
    window.addEventListener('resize', scheduleSync);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleSync).catch(() => {});
    }
    requestAnimationFrame(() => {
      this._syncRiverLayout();
      this._applyHandFanGeometry();
    });
  }

  _applyHandFanGeometry() {
    const handEl = document.getElementById('hand-container');
    if (!handEl) return;
    const cards = handEl.querySelectorAll('.ark-card');
    const n = cards.length;
    if (n === 0) return;

    const vw = window.innerWidth;
    const dockEl = document.querySelector('.action-dock');
    const dockW = dockEl ? dockEl.getBoundingClientRect().width : (vw <= 960 ? 352 : vw <= 1240 ? 404 : 446);
    const availW = Math.max(220, vw - dockW - 36);
    const cardW = vw <= 960 ? 118 : vw <= 1240 ? 134 : 150;

    // 计算无滚动条且不侵占左下角行动坞的精准重叠量
    let overlap = -12;
    if (n > 1) {
      const neededStep = (availW - cardW) / (n - 1);
      const maxOverlap = -10;
      const minOverlap = -(cardW - 34);
      const computed = Math.floor(neededStep - cardW);
      overlap = Math.max(minOverlap, Math.min(maxOverlap, computed));
    }
    handEl.style.setProperty('--hand-overlap', `${overlap}px`);

    const mid = (n - 1) / 2;
    const maxAngle = Math.min(4.2, 1.4 * Math.max(1, mid));
    cards.forEach((card, i) => {
      const ratio = mid > 0 ? (i - mid) / mid : 0;
      const rot = (ratio * maxAngle).toFixed(2);
      const ty = Math.round(Math.abs(ratio) * Math.abs(ratio) * 6);
      card.style.setProperty('--card-rot', `${rot}deg`);
      card.style.setProperty('--card-ty', `${ty}px`);
    });
  }

  _initDOM() {
    this.canvas = document.getElementById('zoo-canvas');
    this.mapRenderer = new ZooMapRenderer(this.canvas, this.engine, {
      onHexClick: cell => this.handleHexClick(cell),
      onBuildingClick: bld => this.handleEnclosureClick(bld),
      onBuildingInspect: (bld, clickedAnimal, candidateAnimals) => this.handleBuildingInspect(bld, clickedAnimal, candidateAnimals),
      onBuildStageChange: anchorKey => this.handleBuildStageChange(anchorKey),
      onBlueprintViewportChange: rect => this._positionMapBuildPopover(rect),
      onRightClickRotate: () => this.rotateBuildPreview()
    });

    // 中央回合结算浮卡：点击遮罩背景即可关闭并流转下一位
    const summaryOverlay = document.getElementById('turn-summary-overlay');
    if (summaryOverlay) {
      summaryOverlay.addEventListener('click', e => {
        if (e.target === summaryOverlay) {
          this._dismissTurnSummary();
        }
      });
    }

    // 顶部正中央收藏夹展开/收起按钮
    const btnFoldRiver = document.getElementById('btn-toggle-river');
    if (btnFoldRiver) {
      btnFoldRiver.addEventListener('click', () => this._toggleFolderCollapsed());
    }

    // 收藏夹「缩略 | 完整」常驻切换开关
    const modeToggle = document.getElementById('river-mode-toggle');
    if (modeToggle) {
      modeToggle.querySelectorAll('.rm-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const wantFull = btn.dataset.riverMode === 'full';
          if (this.riverFullMode === wantFull) return;
          this.riverFullMode = wantFull;
          if (this.riverCollapsed) {
            this.riverCollapsed = false;
            const sec = document.getElementById('river-section');
            if (sec) sec.classList.remove('is-folded');
            this._syncSettingsMenuUI();
          }
          modeToggle.querySelectorAll('.rm-btn').forEach(b => {
            b.classList.toggle('active', (b.dataset.riverMode === 'full') === wantFull);
          });
          if (this.engine.state) {
            this._renderRiverDisplay(this.engine.state, this.engine.getActivePlayer());
          } else {
            const sec = document.getElementById('river-section');
            if (sec) sec.classList.toggle('is-full-mode', wantFull);
          }
          this._syncRiverLayout();
          requestAnimationFrame(() => this._syncRiverLayout());
        });
      });
    }

    // 右上角「协会」与「日志」快捷按钮
    const btnQuickAssocHub = document.getElementById('btn-quick-assoc-hub');
    if (btnQuickAssocHub) {
      btnQuickAssocHub.addEventListener('click', () => {
        if (this.stageMode === 'association') {
          this.closeAssociationPanel({ cancelAction: true });
        } else {
          this.stageMode = 'association';
          this._syncStageVisibility();
          if (this.engine.state) {
            this.onStateUpdated(this.engine.state);
          }
        }
      });
    }

    const toggleDrawerBtn = document.getElementById('btn-toggle-drawer');
    if (toggleDrawerBtn) {
      toggleDrawerBtn.addEventListener('click', () => {
        const sb = document.getElementById('right-sidebar');
        this._setChronicleOpen(sb ? sb.classList.contains('hidden') : false);
      });
    }
    const closeDrawerBtn = document.getElementById('btn-close-drawer');
    if (closeDrawerBtn) {
      closeDrawerBtn.addEventListener('click', () => {
        this._setChronicleOpen(false);
      });
    }
    const chronicleBackdrop = document.getElementById('right-sidebar');
    if (chronicleBackdrop) {
      chronicleBackdrop.addEventListener('click', e => {
        if (e.target === chronicleBackdrop) {
          this._setChronicleOpen(false);
        }
      });
    }
    const logCatFilters = document.getElementById('log-cat-filters');
    if (logCatFilters) {
      logCatFilters.addEventListener('click', e => {
        const btn = e.target.closest('.log-filter-pill');
        if (!btn) return;
        this.logCategoryFilter = btn.dataset.logCat || 'all';
        logCatFilters.querySelectorAll('.log-filter-pill').forEach(el => {
          el.classList.toggle('active', el === btn);
        });
        if (this.engine.state) {
          this._renderChronicleLogs(this.engine.state);
        }
      });
    }

    // 低调圆形黄铜设置按钮 & 弹出菜单 (收纳音量/自动跳过/收藏夹/规则/新对局)
    const btnSettings = document.getElementById('btn-settings');
    if (btnSettings) {
      btnSettings.addEventListener('click', e => {
        e.stopPropagation();
        this._setSettingsOpen(!this._settingsOpen);
      });
    }
    const settingsPopover = document.getElementById('settings-popover');
    if (settingsPopover) {
      settingsPopover.addEventListener('click', e => e.stopPropagation());
    }
    document.addEventListener('click', () => {
      if (this._settingsOpen) this._setSettingsOpen(false);
    });

    const btnDurMinus = document.getElementById('btn-dur-minus');
    if (btnDurMinus) {
      btnDurMinus.addEventListener('click', () => {
        this._setSummaryAutoCloseMs(this.summaryPrefs.autoCloseMs - 500);
      });
    }
    const btnDurPlus = document.getElementById('btn-dur-plus');
    if (btnDurPlus) {
      btnDurPlus.addEventListener('click', () => {
        this._setSummaryAutoCloseMs(this.summaryPrefs.autoCloseMs + 500);
      });
    }
    const durPresets = document.getElementById('settings-dur-presets');
    if (durPresets) {
      durPresets.querySelectorAll('.dur-preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this._setSummaryAutoCloseMs(Number(btn.dataset.ms));
        });
      });
    }
    const btnMenuFolder = document.getElementById('btn-menu-folder');
    if (btnMenuFolder) {
      btnMenuFolder.addEventListener('click', () => {
        this._toggleFolderCollapsed();
      });
    }

    const btnCachePrewarm = document.getElementById('btn-cache-prewarm');
    if (btnCachePrewarm) {
      btnCachePrewarm.addEventListener('click', () => {
        if (this.assetCache) {
          this.assetCache.prewarm({ scope: 'all', manual: true });
        }
      });
    }
    const btnCacheClear = document.getElementById('btn-cache-clear');
    if (btnCacheClear) {
      btnCacheClear.addEventListener('click', () => {
        if (this.assetCache) {
          this.assetCache.clearArtCache();
        }
      });
    }

    // 沙盘相机微控按钮
    document.getElementById('btn-cam-in').addEventListener('click', () => {
      this.mapRenderer.camZoom = Math.min(1.65, this.mapRenderer.camZoom * 1.15);
      this.mapRenderer.render();
    });
    document.getElementById('btn-cam-out').addEventListener('click', () => {
      this.mapRenderer.camZoom = Math.max(0.72, this.mapRenderer.camZoom / 1.15);
      this.mapRenderer.render();
    });
    document.getElementById('btn-cam-reset').addEventListener('click', () => {
      this.mapRenderer.resetCamera();
    });

    document.getElementById('btn-rules').addEventListener('click', () => {
      this._setSettingsOpen(false);
      document.getElementById('rules-modal').classList.remove('hidden');
    });
    document.getElementById('btn-close-rules').addEventListener('click', () => {
      document.getElementById('rules-modal').classList.add('hidden');
    });

    // 版本徽章与离线更新日志弹窗绑定
    this._syncVersionBadges();
    this._renderChangelogModal();
    ['btn-setup-version', 'btn-hud-version', 'btn-changelog'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', e => {
          e.stopPropagation();
          this._openChangelogModal();
        });
      }
    });
    const btnCloseChangelog = document.getElementById('btn-close-changelog');
    if (btnCloseChangelog) {
      btnCloseChangelog.addEventListener('click', () => this._closeChangelogModal());
    }
    const changelogModal = document.getElementById('changelog-modal');
    if (changelogModal) {
      changelogModal.addEventListener('click', e => {
        if (e.target === changelogModal) {
          this._closeChangelogModal();
        }
      });
    }

    document.getElementById('btn-sound').addEventListener('click', () => {
      this.sound.toggleMute();
      this._syncSettingsMenuUI();
    });

    document.getElementById('btn-new-game').addEventListener('click', () => {
      this._setSettingsOpen(false);
      if (this.engine.state) {
        document.getElementById('btn-cancel-setup').classList.remove('hidden');
      }
      this._syncResumeSavedButton();
      document.getElementById('setup-modal').classList.remove('hidden');
    });

    document.getElementById('btn-cancel-setup').addEventListener('click', () => {
      document.getElementById('setup-modal').classList.add('hidden');
    });

    document.getElementById('btn-launch-game').addEventListener('click', () => {
      this.launchConfiguredGame();
    });

    // 胜利弹窗
    document.getElementById('btn-inspect-final-board').addEventListener('click', () => {
      document.getElementById('victory-modal').classList.add('hidden');
    });
    document.getElementById('btn-restart-victory').addEventListener('click', () => {
      document.getElementById('victory-modal').classList.add('hidden');
      this._syncResumeSavedButton();
      document.getElementById('setup-modal').classList.remove('hidden');
    });

    // 检视弹窗背景点击关闭
    document.getElementById('inspect-modal').addEventListener('click', e => {
      if (e.target.id === 'inspect-modal') {
        document.getElementById('inspect-modal').classList.add('hidden');
      }
    });

    // 协会版图外点击/触摸空白区域自动收回（参照建造面板流畅体验）
    document.addEventListener('pointerdown', e => {
      if (this.stageMode !== 'association') return;
      const target = e.target;
      if (!target || typeof target.closest !== 'function') return;
      if (target.closest('#association-view, #btn-quick-assoc-hub, [data-act="association"], [data-action-id="association"], .v-pennant-wrap, #free-build-banner, #decision-modal, #inspect-modal, #rules-modal, #changelog-modal, #setup-modal, #victory-modal, #turn-summary-overlay, #settings-popover, #btn-settings')) {
        return;
      }
      this.closeAssociationPanel({ cancelAction: true });
    });

    // 键盘快捷键 (Space/Enter 关闭中央结算卡, R 旋转建筑 60°, Esc 关闭弹窗/协会面板/取消当前行动)
    window.addEventListener('keydown', e => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (!isTyping && (e.key === ' ' || e.key === 'Enter')) {
        if (this._summaryBlockingTurn) {
          e.preventDefault();
          this._dismissTurnSummary();
          return;
        }
      }
      if (isTyping) return;
      if (e.key === 'r' || e.key === 'R') {
        if (
          (this.pendingFreeBuild && this.stageMode === 'zoo' && this.viewingPlayerId === this.pendingFreeBuild.playerId) ||
          (this.activeAction && this.activeAction.id === 'build')
        ) {
          this.rotateBuildPreview();
        }
      } else if (e.key === 'Escape') {
        if (this._settingsOpen) {
          this._setSettingsOpen(false);
          return;
        }
        if (this._summaryBlockingTurn) {
          this._dismissTurnSummary();
          return;
        }
        const chgModal = document.getElementById('changelog-modal');
        if (chgModal && !chgModal.classList.contains('hidden')) {
          this._closeChangelogModal();
          return;
        }
        const chronicleModal = document.getElementById('right-sidebar');
        if (chronicleModal && !chronicleModal.classList.contains('hidden')) {
          this._setChronicleOpen(false);
          return;
        }
        const inspectModal = document.getElementById('inspect-modal');
        if (inspectModal && !inspectModal.classList.contains('hidden')) {
          inspectModal.classList.add('hidden');
          return;
        }
        if (this.stageMode === 'association') {
          this.closeAssociationPanel({ cancelAction: true });
          return;
        }
        const rulesModal = document.getElementById('rules-modal');
        if (rulesModal && !rulesModal.classList.contains('hidden')) {
          rulesModal.classList.add('hidden');
          return;
        }
        if (this.pendingFreeBuild) {
          this._flashFreeBuildBanner();
          return;
        }
        if (this.activeAction) {
          this.cancelActiveAction();
        }
      }
    });
  }

  _syncVersionBadges() {
    const setupBadge = document.getElementById('btn-setup-version');
    if (setupBadge) setupBadge.textContent = APP_VERSION;

    const hudBadge = document.getElementById('btn-hud-version');
    if (hudBadge) hudBadge.textContent = APP_VERSION;

    const menuLabel = document.getElementById('btn-changelog-label');
    if (menuLabel) menuLabel.textContent = `更新日志 · ${APP_VERSION}`;

    const metaEl = document.getElementById('changelog-version-meta');
    if (metaEl) metaEl.textContent = `${APP_VERSION} · ${RELEASE_DATE}`;
  }

  _renderChangelogModal() {
    const host = document.getElementById('changelog-body');
    if (!host) return;
    host.innerHTML = CHANGELOG_RELEASES.map((rel, idx) => `
      <article class="changelog-release ${idx === 0 ? 'is-latest' : ''}">
        <header class="changelog-release-head">
          <div class="changelog-release-ver-row">
            <span class="changelog-ver-pill">${rel.version}</span>
            ${rel.badge ? `<span class="changelog-state-tag ${idx === 0 ? 'is-latest' : ''}">${rel.badge}</span>` : ''}
            <strong class="changelog-release-title">${rel.title}</strong>
          </div>
          <time class="changelog-release-date">${rel.date}</time>
        </header>
        ${rel.summary ? `<p class="changelog-release-summary">${rel.summary}</p>` : ''}
        <div class="changelog-sections">
          ${(rel.sections || []).map(sec => `
            <section class="changelog-section tone-${sec.tone || 'gold'}">
              <h4 class="changelog-sec-title">${sec.category}</h4>
              <ul class="changelog-list">
                ${(sec.items || []).map(item => `<li>${item}</li>`).join('')}
              </ul>
            </section>
          `).join('')}
        </div>
      </article>
    `).join('');
  }

  _openChangelogModal() {
    this._setSettingsOpen(false);
    this._syncVersionBadges();
    const modal = document.getElementById('changelog-modal');
    if (modal) modal.classList.remove('hidden');
  }

  _closeChangelogModal() {
    const modal = document.getElementById('changelog-modal');
    if (modal) modal.classList.add('hidden');
  }

  _renderAvatar(src, color, sizeClass = 'tab', title = '') {
    const safeSrc = src || SEAT_PRESETS[0].avatar;
    return `<span class="player-avatar av-${sizeClass}" style="--avatar-ring:${color || '#cfa861'}" title="${title}"><img src="${safeSrc}" alt="${title}" loading="eager" /></span>`;
  }

  _getSetupPack() {
    return buildActivePack({
      themeId: this.setupThemeId,
      marineExpansion: this.setupThemeId === 'real_world' ? this.setupMarineExpansion : false,
      playerCount: Math.max(1, (this.seatConfigs && this.seatConfigs.length) || 2)
    });
  }

  _switchSetupTheme(nextThemeId) {
    if (this.setupThemeId === nextThemeId) return;
    this.setupThemeId = nextThemeId;
    const preset = THEME_PRESETS[nextThemeId] || THEME_PRESETS.real_world;
    const nextPack = this._getSetupPack();
    const validMapIds = new Set(nextPack.maps.map(m => m.id));
    this.seatConfigs.forEach((seat, idx) => {
      const defSeat = preset.defaultSeats[idx % preset.defaultSeats.length];
      if (ALL_DEFAULT_PRESET_NAMES.has(seat.name)) {
        seat.name = defSeat.name;
      }
      seat.avatar = defSeat.avatar;
      if (!validMapIds.has(seat.mapId)) {
        seat.mapId = defSeat.mapId && validMapIds.has(defSeat.mapId) ? defSeat.mapId : nextPack.maps[0].id;
      }
    });
    this._renderSetupSeats();
  }

  _syncThemeUI(pack) {
    if (!pack) return;
    const isWiz = pack.themeId === 'wizarding';
    const terms = pack.preset.terms;
    document.body.classList.toggle('theme-wizarding', isWiz);
    document.body.classList.toggle('exp-marine', Boolean(pack.marineExpansion));
    document.title = isWiz
      ? '霍格沃茨 · 神奇动物在哪里 — 2.5D 魔法保护区策略桌游'
      : (pack.marineExpansion ? '方舟动物园：海洋世界与野化 — 2.5D 策略桌游' : '方舟动物园 ARK NOVA — 2.5D 写实策略桌游');

    const folderTabStrong = document.querySelector('.folder-brand-tab strong');
    if (folderTabStrong) folderTabStrong.textContent = terms.folder;

    const coffeeLabelSpan = document.querySelector('.coffee-dock-label span:last-child');
    if (coffeeLabelSpan) coffeeLabelSpan.textContent = terms.breakName;

    const assocBtnSpan = document.querySelector('#btn-quick-assoc-hub span:last-child');
    if (assocBtnSpan) assocBtnSpan.textContent = terms.association;
  }

  _renderSetupSeats() {
    const container = document.getElementById('seat-list');
    const setupPack = this._getSetupPack();
    const themePresets = setupPack.preset.defaultSeats;
    const isWiz = this.setupThemeId === 'wizarding';
    const canRemove = this.seatConfigs.length > 1;
    const canAdd = this.seatConfigs.length < 4;

    // 同步开局弹窗顶部大图、标题与开始按钮文案
    const heroImg = document.querySelector('#setup-modal .setup-hero-img');
    if (heroImg) heroImg.src = setupPack.preset.heroBanner;
    const heroH2 = document.querySelector('#setup-modal .setup-hero-overlay h2');
    const heroP = document.querySelector('#setup-modal .setup-hero-overlay p');
    const heroTag = document.querySelector('#setup-modal .setup-hero-overlay .hero-tag');
    if (heroTag) {
      heroTag.textContent = isWiz
        ? 'WIZARDING WORLD TOTAL CONVERSION · FANTASTIC BEASTS'
        : (this.setupMarineExpansion ? 'ARK NOVA + MARINE WORLDS EXPANSION' : '2.5D ISOMETRIC STRATEGY BOARD GAME');
    }
    if (heroH2) {
      heroH2.textContent = isWiz
        ? '霍格沃茨 · 神奇动物在哪里'
        : (this.setupMarineExpansion ? '方舟动物园 · 海洋世界与野化' : '方舟动物园 · ARK NOVA');
    }
    if (heroP) {
      heroP.textContent = isWiz
        ? '纽特无痕伸展皮箱与禁林保护区 · 魔法部 X~XXXXX 危险评级 · 五大魔法学院锦旗'
        : (this.setupMarineExpansion
          ? '完整收录海洋水族馆、珊瑚礁共振、海浪潮汐刷新、珊瑚海湾地图 C 与现代野化扩展'
          : '《文明 6》级立体六边形生态沙盘 · 全套大画幅写实物种与现代场馆图鉴');
    }
    const launchBtn = document.getElementById('btn-launch-game');
    if (launchBtn) {
      launchBtn.innerHTML = `${svgIcon(isWiz ? 'wand' : 'animals', 'ico-ivory', 15)} <span>${isWiz ? '开启霍格沃茨神奇动物保护区' : (this.setupMarineExpansion ? '开启方舟动物园（含海洋扩展）' : '开启 2.5D 方舟动物园对局')}</span>`;
    }

    // 渲染顶部世界观共存切换器 + 海洋扩展勾选条
    let themeHost = document.getElementById('setup-theme-picker');
    if (!themeHost) {
      themeHost = document.createElement('div');
      themeHost.id = 'setup-theme-picker';
      themeHost.className = 'setup-theme-picker';
      container.parentNode.insertBefore(themeHost, container);
    }

    themeHost.innerHTML = `
      <div class="theme-cards-row" role="radiogroup" aria-label="选择游戏世界观">
        <button type="button" class="theme-choice-card ${!isWiz ? 'active' : ''}" data-theme-id="real_world">
          <div class="theme-choice-head">
            <span class="theme-choice-ico">${svgIcon('globe', 'ico-emerald', 15)}</span>
            <strong>现代自然方舟</strong>
            <span class="theme-choice-pill">${this.setupMarineExpansion ? '+ 海洋扩展' : '经典原版'}</span>
          </div>
          <p class="theme-choice-desc">原版写实生态动物园 · 达尔文/古道尔/林奈/爱登堡 · 可选叠加《海洋世界》扩展</p>
        </button>
        <button type="button" class="theme-choice-card is-wiz ${isWiz ? 'active' : ''}" data-theme-id="wizarding">
          <div class="theme-choice-head">
            <span class="theme-choice-ico">${svgIcon('wand', 'ico-violet', 15)}</span>
            <strong>霍格沃茨 · 神奇动物</strong>
            <span class="theme-choice-pill wiz-pill">全转换</span>
          </div>
          <p class="theme-choice-desc">${setupPack.animals.length} 种魔法部 X~XXXXX 奇兽 · 无痕伸展咒 · 凤凰浴火重生 · 五大魔法学院与 6 座 2.5D 魔法地标</p>
        </button>
      </div>
      ${!isWiz ? `
        <div class="setup-expansion-bar ${this.setupMarineExpansion ? 'is-enabled' : ''}">
          <div class="exp-info">
            <span class="exp-badge">${svgIcon('sea', 'ico-sky', 13)} 扩展包</span>
            <span class="exp-text">
              <strong>《海洋世界与现代野化》</strong>：+18 海洋/野化动物 · +10 现代科考赞助商 · 珊瑚礁水族馆/深海穹顶 · 珊瑚礁共振 & 海浪机制 · 地图 C
            </span>
          </div>
          <label class="mode-toggle-label">
            <input type="checkbox" id="chk-marine-exp" ${this.setupMarineExpansion ? 'checked' : ''} />
            <span>启用扩展</span>
          </label>
        </div>
      ` : `
        <div class="setup-expansion-bar is-wiz-banner">
          <div class="exp-info">
            <span class="exp-badge wiz-badge">${svgIcon('wand', 'ico-violet', 13)} 魔法世界已就绪</span>
            <span class="exp-text">
              内置<strong>纽特无痕伸展箱(+1围栏容量)</strong>、<strong>凤凰福克斯(1号槽直推5号满蓄)</strong>、<strong>嗅嗅/隐形兽/匈牙利树蜂</strong>与霍格沃茨天文塔！
            </span>
          </div>
        </div>
      `}
    `;

    themeHost.querySelectorAll('.theme-choice-card').forEach(btn => {
      btn.addEventListener('click', () => this._switchSetupTheme(btn.dataset.themeId));
    });
    const chkMarine = document.getElementById('chk-marine-exp');
    if (chkMarine) {
      chkMarine.addEventListener('change', e => {
        this.setupMarineExpansion = Boolean(e.target.checked);
        const nextPack = this._getSetupPack();
        const validIds = new Set(nextPack.maps.map(m => m.id));
        this.seatConfigs.forEach(s => {
          if (!validIds.has(s.mapId)) s.mapId = nextPack.maps[0].id;
        });
        this._renderSetupSeats();
      });
    }

    // 确保所有座位的 mapId 在当前 pack 合法
    const validMapIds = new Set(setupPack.maps.map(m => m.id));
    this.seatConfigs.forEach(seat => {
      if (!validMapIds.has(seat.mapId)) seat.mapId = setupPack.maps[0].id;
    });

    // 按扩展分组生成 <optgroup> 地图下拉列表，并实时展示所选地图轮廓与被动说明
    const mapGroups = [];
    const groupIdxMap = new Map();
    setupPack.maps.forEach(m => {
      const g = m.group || '全部版图';
      if (!groupIdxMap.has(g)) {
        groupIdxMap.set(g, mapGroups.length);
        mapGroups.push({ label: g, items: [] });
      }
      groupIdxMap.get(g) >= 0 && mapGroups[groupIdxMap.get(g)].items.push(m);
    });
    const renderMapOptions = selectedId => mapGroups.map(grp => `
      <optgroup label="${grp.label}">
        ${grp.items.map(m => `<option value="${m.id}" ${selectedId === m.id ? 'selected' : ''}>${m.name}</option>`).join('')}
      </optgroup>
    `).join('');

    container.innerHTML = this.seatConfigs.map((seat, idx) => {
      const curMap = setupPack.maps.find(m => m.id === seat.mapId) || setupPack.maps[0];
      return `
      <div class="seat-row">
        <div class="seat-row-top">
          <button type="button" class="seat-avatar-btn" data-idx="${idx}" style="--avatar-ring:${seat.color}" title="点击循环切换角色头像（默认名将同步更新）">
            <img src="${seat.avatar || themePresets[idx % themePresets.length].avatar}" alt="${seat.name}" />
          </button>
          <input type="text" class="ark-input seat-name" data-idx="${idx}" value="${seat.name}" style="flex:1" />
          <select class="ark-select seat-type" data-idx="${idx}">
            <option value="human" ${seat.type === 'human' ? 'selected' : ''}>${isWiz ? '真人守护者' : '真人园长'}</option>
            <option value="ai" ${seat.type === 'ai' ? 'selected' : ''}>智能 AI</option>
          </select>
          ${canRemove ? `<button type="button" class="mini-remove-seat" data-idx="${idx}" title="移除此玩家">${svgIcon('close', '', 11)} 移除</button>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:8px;font-size:12px;">
          <span class="title-with-ico" style="color:var(--text-muted)">${svgIcon('map', 'ico-brass', 13)} ${isWiz ? '保护区地形：' : '园区地形：'}</span>
          <select class="ark-select seat-map" data-idx="${idx}" style="flex:1">
            ${renderMapOptions(seat.mapId)}
          </select>
        </div>
        <div class="seat-map-desc" data-idx="${idx}" style="font-size:11px;color:var(--text-muted);line-height:1.45;padding:2px 4px 0;">
          <strong style="color:var(--accent-gold)">[${curMap.shapeTag || '异形六边轮廓'}]</strong> ${curMap.subtitle || ''}
        </div>
      </div>
    `;
    }).join('');

    // 动态添加玩家按钮 + 规则模式开关条 (挂载于 #seat-list 正下方)
    let controlsWrap = document.getElementById('setup-extra-controls');
    if (!controlsWrap) {
      controlsWrap = document.createElement('div');
      controlsWrap.id = 'setup-extra-controls';
      controlsWrap.className = 'setup-extra-controls';
      container.parentNode.appendChild(controlsWrap);
    }

    const dp = setupPack.deckProfile || null;
    const pCount = Math.max(1, Math.min(4, this.seatConfigs.length || 2));
    const aniN = dp ? dp.animalsCount : (setupPack.animals || []).length;
    const spoN = dp ? dp.sponsorsCount : (setupPack.sponsors || []).length;
    const prjN = dp ? dp.deckProjectsCount : (setupPack.deckProjects || []).length;
    const mainN = dp ? dp.mainDeckTotal : (aniN + spoN + prjN);
    const baseN = dp ? dp.baseProjectsCount : (setupPack.baseProjects || []).length;
    const finN = dp ? dp.finalCardsCount : (setupPack.finalCards || []).length;
    const isMarineSetup = Boolean(setupPack.marineExpansion);

    let deckBannerCls = 'is-optimal';
    let deckBannerIco = svgIcon('cards', 'ico-emerald', 13);
    let deckBannerBadge = '双人黄金平衡';
    let deckBannerDesc = `动态主牌库 <strong>${mainN}</strong> 张（${aniN} 动 / ${spoN} 赞 / ${prjN} 项）+ ${baseN} 基础项目 / ${finN} 终局卡 · 针对 1~2 人局深度调优，0% 弃牌重洗率`;

    if (pCount === 1) {
      deckBannerCls = 'is-optimal';
      deckBannerIco = svgIcon('cards', 'ico-emerald', 13);
      deckBannerBadge = '单人精调牌库';
      deckBannerDesc = `动态主牌库 <strong>${mainN}</strong> 张（${aniN} 动 / ${spoN} 赞 / ${prjN} 项）+ ${baseN} 基础项目 / ${finN} 终局卡 · 已自动精简无对手的多人攻击卡，收紧单人构筑密度`;
    } else if (pCount === 3) {
      deckBannerCls = 'is-adapted';
      deckBannerIco = svgIcon('river', 'ico-sky', 13);
      deckBannerBadge = '三人全量牌库';
      deckBannerDesc = isMarineSetup
        ? `动态主牌库 <strong>${mainN}</strong> 张（${aniN} 动 / ${spoN} 赞 / ${prjN} 项）+ ${baseN} 基础项目 / ${finN} 终局卡 · 已扩容至 ${mainN} 张全量叠加不删卡，三人局零重洗畅玩`
        : `动态主牌库 <strong>${mainN}</strong> 张（${aniN} 动 / ${spoN} 赞 / ${prjN} 项）+ ${baseN} 基础项目 / ${finN} 终局卡 · 优先保证 1~2 人平衡，3 人局后期可能触发 1 次重洗${!isWiz ? '（勾选《海洋世界》可扩容至 123 张）' : ''}`;
    } else if (pCount >= 4) {
      deckBannerCls = 'is-4p-notice';
      deckBannerIco = svgIcon('warn', 'ico-gold', 13);
      deckBannerBadge = '4 人局开局提示';
      deckBannerDesc = `当前版本卡库优先保证 1~2 人局平衡（本局启用最大 <strong>${mainN}</strong> 张主牌库 + ${baseN} 基础项目 / ${finN} 终局卡）。4 人局中后期摸牌量大、将触发弃牌堆重洗；200+ 张完整大卡库将在后续迭代补充，当前可直接开始游玩。`;
    }

    controlsWrap.innerHTML = `
      <div class="setup-add-row">
        ${canAdd ? `
          <button type="button" id="btn-add-seat" class="brass-btn setup-add-btn">
            ${svgIcon('worker', 'ico-gold', 13)} <span>＋ 添加玩家 (${this.seatConfigs.length}/4)</span>
          </button>
        ` : `
          <span class="setup-full-tip">${svgIcon('check', 'ico-emerald', 13)} 已达最大人数 (4/4 满员)</span>
        `}
        <span class="setup-count-hint">${this.seatConfigs.length === 1 ? '当前为单人挑战模式' : `当前 ${this.seatConfigs.length} 人对局`}</span>
      </div>

      <div class="setup-deck-banner ${deckBannerCls}">
        <span class="deck-tier-badge">${deckBannerIco} ${deckBannerBadge}</span>
        <span class="deck-tier-desc">${deckBannerDesc}</span>
      </div>
    `;

    container.querySelectorAll('.seat-avatar-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const seat = this.seatConfigs[idx];
        const curPos = themePresets.findIndex(p => p.avatar === seat.avatar);
        const nextPreset = themePresets[(curPos + 1) % themePresets.length];
        if (ALL_DEFAULT_PRESET_NAMES.has(seat.name)) {
          seat.name = nextPreset.name;
        }
        seat.avatar = nextPreset.avatar;
        this._renderSetupSeats();
      });
    });

    container.querySelectorAll('.seat-name').forEach(el => {
      el.addEventListener('input', e => {
        this.seatConfigs[Number(e.target.dataset.idx)].name = e.target.value || '园长';
      });
    });
    container.querySelectorAll('.seat-type').forEach(el => {
      el.addEventListener('change', e => {
        this.seatConfigs[Number(e.target.dataset.idx)].type = e.target.value;
      });
    });
    container.querySelectorAll('.seat-map').forEach(el => {
      el.addEventListener('change', e => {
        const idx = Number(e.target.dataset.idx);
        const newMapId = e.target.value;
        this.seatConfigs[idx].mapId = newMapId;
        const descEl = container.querySelector(`.seat-map-desc[data-idx="${idx}"]`);
        const curMap = setupPack.maps.find(m => m.id === newMapId);
        if (descEl && curMap) {
          descEl.innerHTML = `<strong style="color:var(--accent-gold)">[${curMap.shapeTag || '异形六边轮廓'}]</strong> ${curMap.subtitle || ''}`;
        }
      });
    });
    container.querySelectorAll('.mini-remove-seat').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        if (this.seatConfigs.length > 1) {
          this.seatConfigs.splice(idx, 1);
          this._renderSetupSeats();
        }
      });
    });

    const addBtn = document.getElementById('btn-add-seat');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        if (this.seatConfigs.length >= 4) return;
        const usedColors = new Set(this.seatConfigs.map(s => s.color));
        const nextPreset = themePresets.find(p => !usedColors.has(p.color)) || themePresets[this.seatConfigs.length % themePresets.length];
        const mapId = validMapIds.has(nextPreset.mapId) ? nextPreset.mapId : setupPack.maps[0].id;
        this.seatConfigs.push({ ...nextPreset, mapId, type: 'ai' });
        this._renderSetupSeats();
      });
    }

    this._syncResumeSavedButton();
  }

  _syncResumeSavedButton() {
    const footer = document.querySelector('#setup-modal .modal-footer');
    if (!footer) return;
    let btn = document.getElementById('btn-resume-saved');
    const summary = this.engine.getSavedGameSummary();
    if (!summary) {
      if (btn) btn.remove();
      return;
    }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'btn-resume-saved';
      btn.type = 'button';
      btn.className = 'brass-btn active';
      btn.style.marginRight = 'auto';
      btn.addEventListener('click', () => this.resumeSavedGame());
      footer.prepend(btn);
    }
    const modeTag = summary.themeId === 'wizarding'
      ? '霍格沃茨'
      : (summary.marineExpansion ? '海洋扩展' : '经典版');
    btn.innerHTML = `${svgIcon('rotate', 'ico-emerald', 14)} <span>继续上次对局 (${modeTag} · 第 ${summary.round} 轮)</span>`;
    btn.title = `恢复上次自动保存的进度：${modeTag} 第 ${summary.round} 轮（当前回合：${summary.activePlayerName}）`;
  }

  resumeSavedGame() {
    clearTimeout(this._aiTimer);
    this.activeAction = null;
    this.activeDecisionId = null;
    this.decisionSelection = new Set();
    this.stageMode = 'zoo';
    this.viewingPlayerId = null;
    this._lastActiveTurnPlayerId = null;
    this._hideTurnSummaryToast(true);
    this._suppressNextSummary = true;
    const ok = this.engine.loadFromStorage();
    this._suppressNextSummary = false;
    if (!ok) {
      this._syncResumeSavedButton();
      return;
    }
    if (this.engine.state && this.engine.state.lastTurnSummary) {
      this._lastShownSummaryId = this.engine.state.lastTurnSummary.id;
    }
    document.getElementById('setup-modal').classList.add('hidden');
    document.getElementById('victory-modal').classList.add('hidden');
    setTimeout(() => this.mapRenderer.resize(), 40);
  }

  launchConfiguredGame() {
    const presetSeats = (THEME_PRESETS[this.setupThemeId] || THEME_PRESETS.real_world).defaultSeats;
    if (this.seatConfigs.length === 0) {
      this.seatConfigs = [{ ...presetSeats[0] }];
    }
    clearTimeout(this._aiTimer);
    this.activeAction = null;
    this.stageMode = 'zoo';
    this.viewingPlayerId = null;
    this._lastActiveTurnPlayerId = null;
    this._lastShownSummaryId = null;
    this._hideTurnSummaryToast(true);
    document.getElementById('setup-modal').classList.add('hidden');
    document.getElementById('victory-modal').classList.add('hidden');

    this.engine.startNewGame({
      themeId: this.setupThemeId,
      marineExpansion: this.setupThemeId === 'real_world' ? this.setupMarineExpansion : false,
      seats: this.seatConfigs
    });
    setTimeout(() => this.mapRenderer.resize(), 40);
    if (this.assetCache && !this.assetCache._autoWarmPause) {
      const nextTheme = this.setupThemeId;
      const nextMarine = this.setupThemeId === 'real_world' ? this.setupMarineExpansion : false;
      setTimeout(() => {
        if (this.assetCache && this.assetCache.status.phase !== 'warming') {
          this.assetCache.prewarm({ scope: 'active', themeId: nextTheme, marineExpansion: nextMarine, manual: false });
        }
      }, 1500);
    }
  }

  // ==========================================================================
  // 状态同步与整体 UI 刷新
  // ==========================================================================
  onStateUpdated(state) {
    if (!state) return;
    this._syncThemeUI(this.engine.getPack());
    const activePlayer = this.engine.getActivePlayer();
    if (!this.viewingPlayerId || !this.engine.getPlayer(this.viewingPlayerId)) {
      this.viewingPlayerId = activePlayer.id;
    }
    // 仅在回合切换给人类玩家时自动切回该人类玩家的园区视角，允许玩家随时点击对手头像观察对手园区与圆环计分
    if (this._lastActiveTurnPlayerId !== activePlayer.id) {
      this._lastActiveTurnPlayerId = activePlayer.id;
      if (!activePlayer.isAI) {
        this.viewingPlayerId = activePlayer.id;
      }
    }

    const batch = this._syncDecisionBatch(state);
    this._syncPendingFreeBuild(state);

    this._renderHeaderTracks(state, activePlayer);
    this._renderAlliancesHud(state, activePlayer);
    this._renderRiverDisplay(state, activePlayer);
    this._renderStageTabs(state, activePlayer);
    this._renderActionDrawer(state, activePlayer);
    this._renderFreeBuildBanner(state, activePlayer, batch);
    this._renderMapBuildPopover();
    this._renderAssociationBoard(state, activePlayer);
    this._renderRightSidebar(state, activePlayer);
    this._renderBottomDock(state, activePlayer);
    this._renderDecisionModal(state, batch);
    this._syncSettingsMenuUI();
    this._renderTurnSummaryToast(state);

    this.mapRenderer.setViewingPlayer(this.viewingPlayerId);
    requestAnimationFrame(() => {
      this.mapRenderer.resize();
      this._syncRiverLayout();
      this._applyHandFanGeometry();
      if (
        (this.activeAction && this.activeAction.id === 'build' && this.activeAction.stagedAnchorKey) ||
        (this.pendingFreeBuild && this.pendingFreeBuild.stagedAnchorKey && this.stageMode === 'zoo' && this.viewingPlayerId === this.pendingFreeBuild.playerId)
      ) {
        const rect = this.mapRenderer.getStagedBlueprintAnchorScreen ? this.mapRenderer.getStagedBlueprintAnchorScreen() : null;
        this._positionMapBuildPopover(rect);
      }
    });

    if (state.gameOver && state.standings) {
      this._hideTurnSummaryToast(true);
      this._showVictoryModal(state.standings);
      return;
    }

    this._scheduleAIIfReady();
  }

  _scheduleAIIfReady() {
    clearTimeout(this._aiTimer);
    const state = this.engine.state;
    if (!state || state.gameOver) return;
    if (state.pendingQueue.length > 0) return;
    if (this._summaryBlockingTurn) return; // 结算浮卡展示/倒计时期间暂停触发下一位 AI，关闭后立即流转
    const activePlayer = this.engine.getActivePlayer();
    if (activePlayer && activePlayer.isAI) {
      this._aiTimer = setTimeout(() => {
        if (!this._summaryBlockingTurn && this.engine.state && !this.engine.state.gameOver && this.engine.state.pendingQueue.length === 0) {
          this.ai.takeTurn();
        }
      }, 420);
    }
  }

  _startSummaryAutoCloseCountdown() {
    clearTimeout(this._summaryTimer);
    const ms = Math.max(500, Number(this.summaryPrefs.autoCloseMs) || 2000);
    const track = document.getElementById('toast-countdown-track');
    const fill = document.getElementById('toast-countdown-fill');
    if (track && fill) {
      track.classList.remove('hidden');
      fill.style.transition = 'none';
      fill.style.transform = 'scaleX(1)';
      void fill.offsetWidth;
      fill.style.transition = `transform ${ms}ms linear`;
      fill.style.transform = 'scaleX(0)';
    }
    this._summaryTimer = setTimeout(() => {
      if (this._summaryBlockingTurn) {
        this._dismissTurnSummary();
      }
    }, ms);
  }

  _stopSummaryAutoCloseCountdown() {
    clearTimeout(this._summaryTimer);
    this._summaryTimer = null;
    const track = document.getElementById('toast-countdown-track');
    const fill = document.getElementById('toast-countdown-fill');
    if (fill) {
      fill.style.transition = 'none';
      fill.style.transform = 'scaleX(1)';
    }
    if (track) {
      track.classList.add('hidden');
    }
  }

  // ==========================================================================
  // 屏幕正中央大画幅破框回合行动结算艺术浮卡 (#turn-summary-overlay / #turn-summary-toast)
  // 支持按每位玩家（含咖啡休息）独立配置手动/自动关闭 + 可调鎏金倒计时条
  // ==========================================================================
  _renderTurnSummaryToast(state) {
    const overlay = document.getElementById('turn-summary-overlay');
    const toast = document.getElementById('turn-summary-toast');
    if (!overlay || !toast || !state) return;

    // 终局或待决弹窗优先，绝不遮压 #decision-modal 或 #victory-modal
    if (state.gameOver) {
      this._hideTurnSummaryToast(true);
      return;
    }
    if (state.pendingQueue && state.pendingQueue.length > 0) {
      if (this._summaryBlockingTurn || !overlay.classList.contains('hidden')) {
        this._hideTurnSummaryToast(true);
      }
      return;
    }

    const sum = state.lastTurnSummary;
    if (!sum) return;
    if (this._suppressNextSummary) {
      this._lastShownSummaryId = sum.id;
      return;
    }
    if (sum.id === this._lastShownSummaryId) return;
    this._lastShownSummaryId = sum.id;

    clearTimeout(this._summaryTimer);
    clearTimeout(this._summaryHideTimer);

    const isBreak = sum.kind === 'break';
    const targetKey = this._getSummaryTargetKey(sum);
    const isAutoForThis = this._isAutoCloseForKey(targetKey);
    const targetLabel = isBreak || !sum.actor ? '休息结算' : this._shortPlayerName(sum.actor.name);
    const secStr = this._formatAutoCloseSec();

    this._activeSummaryKey = targetKey;
    toast.classList.toggle('is-break', isBreak);
    overlay.classList.remove('is-passthrough');

    // 左侧破框大头像 (74×74px，或咖啡休息鎏金徽章)
    const leftBadgeHTML = isBreak || !sum.actor
      ? `<div class="toast-left-orb is-coffee">${svgIcon('coffee', 'ico-gold', 34)}</div>`
      : `<div class="toast-left-orb" style="--avatar-ring:${sum.actor.color || '#cfa861'}">
           <img src="${sum.actor.avatar || SEAT_PRESETS[0].avatar}" alt="${sum.actor.name}" />
         </div>`;

    // 右侧破框突出主视觉 (104×104px 透明动物抠图 / 3D 建筑模型 / 卡图 / 鎏金咖啡杯 / 矢量图标)
    let rightVisualHTML = '';
    if (sum.visualType === 'animal' && sum.visualUrl) {
      const fb = sum.fallbackUrl || '';
      rightVisualHTML = `
        <div class="toast-right-hero is-cutout">
          <img src="${sum.visualUrl}" alt="${sum.title}" onerror="if('${fb}' && this.src !== '${fb}'){this.src='${fb}';this.parentElement.classList.add('is-card-fallback');}" />
        </div>`;
    } else if (sum.visualType === 'building' && sum.visualUrl) {
      rightVisualHTML = `
        <div class="toast-right-hero is-cutout">
          <img src="${sum.visualUrl}" alt="${sum.title}" />
        </div>`;
    } else if (sum.visualType === 'card' && sum.visualUrl) {
      rightVisualHTML = `
        <div class="toast-right-hero is-framed-card">
          <img src="${sum.visualUrl}" alt="${sum.title}" />
        </div>`;
    } else {
      const icoKey = sum.visualIcon || 'sponsors';
      rightVisualHTML = `
        <div class="toast-right-hero is-medallion">
          ${svgIcon(icoKey, 'ico-gold', 38)}
        </div>`;
    }

    const deltasHTML = (sum.deltas || []).map(d => `
      <span class="toast-delta tone-${d.tone || 'gold'}">
        ${svgIcon(d.icon || 'coin', '', 13)}
        <span>${d.label}</span>
      </span>
    `).join('');

    const breakIncomesHTML = isBreak && Array.isArray(sum.playerIncomes)
      ? `<div class="toast-deltas-row">${sum.playerIncomes.map(inc => {
          const recBadge = Array.isArray(inc.recurringTags) && inc.recurringTags.length > 0
            ? `<span class="toast-rec-mini" title="已触发紫色版图每轮休息奖励">${inc.recurringTags.join(' / ')}</span>`
            : '';
          return `
          <span class="toast-delta tone-gold">
            <span class="toast-mini-dot" style="background:${inc.color}"></span>
            <span>${this._shortPlayerName(inc.name)} +${inc.coins}${svgIcon('ark_currency', 'inline-ico', 10)}</span>
            ${recBadge}
          </span>`;
        }).join('')}</div>`
      : '';

    const actorPrefix = sum.actor
      ? `<span class="toast-actor-name" style="color:${sum.actor.color}">${this._shortPlayerName(sum.actor.name)}</span><span class="toast-sep">·</span>`
      : '';

    const nextActive = this.engine.getActivePlayer();
    const nextHint = nextActive
      ? (nextActive.isAI ? `下一位：${this._shortPlayerName(nextActive.name)}` : `轮到 ${this._shortPlayerName(nextActive.name)}`)
      : '';

    const footerHTML = `
      <div class="toast-footer-bar">
        <label class="toast-autoskip-label" title="单独记忆「${targetLabel}」的结算浮卡偏好：勾选后将在 ${secStr} 秒倒计时结束时自动关闭并流转">
          <input type="checkbox" id="chk-toast-autoskip" ${isAutoForThis ? 'checked' : ''} />
          <span>${targetLabel} 自动关闭 (<span id="toast-autoskip-sec">${secStr}</span>秒)</span>
        </label>
        <div class="toast-footer-right">
          ${nextHint ? `<span class="toast-next-hint">${nextHint}</span>` : ''}
          <button type="button" id="btn-toast-continue" class="brass-btn gold-cta toast-continue-btn">
            <span>继续</span>
            ${svgIcon('arrow_right', 'ico-ivory', 14)}
          </button>
        </div>
      </div>
    `;

    toast.innerHTML = `
      ${leftBadgeHTML}
      <div class="toast-center-body">
        <div class="toast-title-line">${actorPrefix}<span class="toast-headline">${formatGameText(sum.title, 'dark', 17)}</span></div>
        ${deltasHTML ? `<div class="toast-deltas-row">${deltasHTML}</div>` : breakIncomesHTML}
        ${sum.subtitle ? `<div class="toast-sub-line">${formatGameText(sum.subtitle, 'dark', 13)}</div>` : ''}
        ${footerHTML}
      </div>
      ${rightVisualHTML}
      <div id="toast-countdown-track" class="toast-countdown-track ${isAutoForThis ? '' : 'hidden'}" aria-hidden="true">
        <div id="toast-countdown-fill" class="toast-countdown-fill"></div>
      </div>
    `;

    overlay.classList.remove('hidden', 'is-leaving');
    toast.classList.remove('is-leaving');
    void toast.offsetWidth;
    overlay.classList.add('is-visible');
    toast.classList.add('is-visible');

    this._summaryBlockingTurn = true;
    clearTimeout(this._aiTimer);

    const btnCont = document.getElementById('btn-toast-continue');
    if (btnCont) {
      btnCont.addEventListener('click', e => {
        e.stopPropagation();
        this._dismissTurnSummary();
      });
    }
    const chkAuto = document.getElementById('chk-toast-autoskip');
    if (chkAuto) {
      chkAuto.addEventListener('change', e => {
        e.stopPropagation();
        this._setPlayerAutoClose(targetKey, e.target.checked);
      });
    }

    if (isAutoForThis) {
      this._startSummaryAutoCloseCountdown();
    }
  }

  _dismissTurnSummary() {
    const wasBlocking = this._summaryBlockingTurn;
    this._summaryBlockingTurn = false;
    this._activeSummaryKey = null;
    this._hideTurnSummaryToast(false);
    if (wasBlocking) {
      this._scheduleAIIfReady();
    }
  }

  _hideTurnSummaryToast(immediate = false) {
    const overlay = document.getElementById('turn-summary-overlay');
    const toast = document.getElementById('turn-summary-toast');
    clearTimeout(this._summaryTimer);
    clearTimeout(this._summaryHideTimer);
    this._summaryBlockingTurn = false;
    this._activeSummaryKey = null;
    if (!overlay || !toast || overlay.classList.contains('hidden')) return;
    if (immediate) {
      overlay.classList.add('hidden');
      overlay.classList.remove('is-visible', 'is-leaving', 'is-passthrough');
      toast.classList.remove('is-visible', 'is-leaving');
      return;
    }
    overlay.classList.remove('is-visible');
    toast.classList.remove('is-visible');
    overlay.classList.add('is-leaving');
    toast.classList.add('is-leaving');
    this._summaryHideTimer = setTimeout(() => {
      overlay.classList.add('hidden');
      overlay.classList.remove('is-leaving', 'is-passthrough');
      toast.classList.remove('is-leaving');
    }, 210);
  }

  _shortPlayerName(name) {
    if (!name) return '园长';
    return name.replace(/\s*\(你\)$/, '').replace(/\s*\(AI\)$/, ' AI').slice(0, 7);
  }

  // 构建 114 格精确比例尺双轨同心圆环 SVG (外环顺时针金魅力 / 内环逆时针绿保护)
  _buildConcentricScoreRingSVG(appeal, conservation, crossTarget) {
    const cx = 58;
    const cy = 58;
    const rOut = 50;
    const rIn = 41;
    const cOut = 2 * Math.PI * rOut;
    const cIn = 2 * Math.PI * rIn;

    const appFrac = Math.max(0, Math.min(1, appeal / 114));
    const consProgress = Math.max(0, 114 - crossTarget);
    const consFrac = Math.max(0, Math.min(1, consProgress / 114));
    const crossed = appeal >= crossTarget;

    const appDash = (appFrac * cOut).toFixed(2);
    const consDash = (consFrac * cIn).toFixed(2);

    const pack = this.engine.getPack();
    const isWiz = pack.themeId === 'wizarding';
    const isMarine = Boolean(pack.marineExpansion);

    const dialBg = isWiz
      ? 'rgba(18, 12, 32, 0.96)'
      : isMarine
        ? 'rgba(6, 26, 40, 0.95)'
        : 'rgba(9, 18, 20, 0.94)';
    const dialRim = crossed
      ? '#fde047'
      : isWiz
        ? 'rgba(223, 184, 96, 0.85)'
        : isMarine
          ? 'rgba(56, 189, 248, 0.78)'
          : 'rgba(201, 164, 92, 0.72)';
    const tickMajorColor = isWiz ? '#f5dc93' : isMarine ? '#7dd3fc' : '#ebd08f';
    const tickMinorColor = isWiz ? 'rgba(192,132,252,0.45)' : isMarine ? 'rgba(56,189,248,0.42)' : 'rgba(201,164,92,0.42)';
    const topDiamondFill = isWiz ? '#f5dc93' : isMarine ? '#38bdf8' : '#f6d884';

    // 12 枚钟表刻度点 (0° 为 12 点钟双轨起点)
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const ang = (i * 30 * Math.PI) / 180;
      const major = i % 3 === 0;
      const r1 = major ? 54.4 : 54.8;
      const r2 = 57.0;
      const x1 = (cx + r1 * Math.sin(ang)).toFixed(1);
      const y1 = (cy - r1 * Math.cos(ang)).toFixed(1);
      const x2 = (cx + r2 * Math.sin(ang)).toFixed(1);
      const y2 = (cy - r2 * Math.cos(ang)).toFixed(1);
      ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${major ? tickMajorColor : tickMinorColor}" stroke-width="${major ? 1.5 : 0.9}" stroke-linecap="round"/>`;
    }

    // 外环末端亮珠 (顺时针)
    let appTip = '';
    if (appeal > 0) {
      const aRad = appFrac * Math.PI * 2;
      const ax = (cx + rOut * Math.sin(aRad)).toFixed(1);
      const ay = (cy - rOut * Math.cos(aRad)).toFixed(1);
      appTip = `<circle cx="${ax}" cy="${ay}" r="3.4" fill="#fff7cc" stroke="${isMarine ? '#0284c7' : '#d99a26'}" stroke-width="1.4"/>`;
    }

    // 内环末端亮珠 (逆时针)
    let consTip = '';
    if (consProgress > 0) {
      const cRad = consFrac * Math.PI * 2;
      const gx = (cx - rIn * Math.sin(cRad)).toFixed(1);
      const gy = (cy - rIn * Math.cos(cRad)).toFixed(1);
      consTip = `<circle cx="${gx}" cy="${gy}" r="3.2" fill="${isMarine ? '#cffafe' : '#d1fae5'}" stroke="${isMarine ? '#14b8a6' : '#10b981'}" stroke-width="1.4"/>`;
    }

    const outerGradStops = isMarine
      ? `<stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0284c7"/>`
      : isWiz
        ? `<stop offset="0%" stop-color="#fef3c7"/><stop offset="55%" stop-color="#e5b84b"/><stop offset="100%" stop-color="#9f1239"/>`
        : `<stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#e5b340"/><stop offset="100%" stop-color="#b87816"/>`;

    const innerGradStops = isMarine
      ? `<stop offset="0%" stop-color="#99f6e4"/><stop offset="55%" stop-color="#14b8a6"/><stop offset="100%" stop-color="#0f766e"/>`
      : isWiz
        ? `<stop offset="0%" stop-color="#a7f3d0"/><stop offset="55%" stop-color="#10b981"/><stop offset="100%" stop-color="#6b21a8"/>`
        : `<stop offset="0%" stop-color="#6ee7b7"/><stop offset="55%" stop-color="#22b573"/><stop offset="100%" stop-color="#0f7648"/>`;

    return `
      <svg class="leader-ring-svg ${crossed ? 'is-crossed' : ''}" viewBox="0 0 116 116" width="116" height="116" aria-hidden="true">
        <defs>
          <linearGradient id="arkGoldArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            ${outerGradStops}
          </linearGradient>
          <linearGradient id="arkGreenArcGrad" x1="100%" y1="0%" x2="0%" y2="100%">
            ${innerGradStops}
          </linearGradient>
        </defs>
        <!-- 分世界观定制计分表盘底圈与外沿 -->
        <circle cx="${cx}" cy="${cy}" r="56.5" fill="${dialBg}" stroke="${dialRim}" stroke-width="${crossed ? 2 : 1.45}"/>
        ${isWiz ? `<circle cx="${cx}" cy="${cy}" r="52.6" fill="none" stroke="rgba(223,184,96,0.22)" stroke-width="0.7" stroke-dasharray="2.5 3.5"/>` : ''}
        ${isMarine ? `<circle cx="${cx}" cy="${cy}" r="52.6" fill="none" stroke="rgba(56,189,248,0.20)" stroke-width="0.7" stroke-dasharray="3 3"/>` : ''}
        ${ticks}
        <!-- 12点钟双轨起点钻饰标记 -->
        <polygon points="58,0.8 61.2,4.6 58,8.4 54.8,4.6" fill="${topDiamondFill}" stroke="#111e20" stroke-width="0.9"/>
        <!-- 外环轨道底槽 (魅力/奇观 114) -->
        <circle cx="${cx}" cy="${cy}" r="${rOut}" fill="none" stroke="${isMarine ? 'rgba(56,189,248,0.18)' : 'rgba(201,164,92,0.16)'}" stroke-width="5.6"/>
        <!-- 内环轨道底槽 (保护/保育 114 换算) -->
        <circle cx="${cx}" cy="${cy}" r="${rIn}" fill="none" stroke="${isWiz ? 'rgba(168,85,247,0.18)' : 'rgba(46,168,111,0.15)'}" stroke-width="5.2"/>
        <!-- 外环 (12点钟顺时针推进) -->
        ${appeal > 0 ? `<circle cx="${cx}" cy="${cy}" r="${rOut}" fill="none" stroke="url(#arkGoldArcGrad)" stroke-width="5.6" stroke-linecap="round" stroke-dasharray="${appDash} ${cOut.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>` : ''}
        <!-- 内环 (12点钟逆时针推进) -->
        ${consProgress > 0 ? `<circle cx="${cx}" cy="${cy}" r="${rIn}" fill="none" stroke="url(#arkGreenArcGrad)" stroke-width="5.2" stroke-linecap="round" stroke-dasharray="${consDash} ${cIn.toFixed(2)}" transform="translate(${cx},${cy}) scale(-1,1) rotate(-90) translate(-${cx},-${cy})"/>` : ''}
        ${appTip}
        ${consTip}
      </svg>
    `;
  }

  _renderHeaderTracks(state, activePlayer) {
    const roundEl = document.getElementById('round-badge');
    if (roundEl) roundEl.textContent = `第 ${state.round} 轮`;
    const settingsRoundEl = document.getElementById('settings-round-tag');
    if (settingsRoundEl) settingsRoundEl.textContent = `第 ${state.round} 轮`;

    const finalBanner = document.getElementById('final-banner');
    if (finalBanner) finalBanner.classList.toggle('hidden', !state.finalRoundTriggered || state.gameOver);

    // 1. 左下角动作区正上方的 Coffee Break 分段咖啡休息进度条（正向填充 0 -> breakMax）
    const totalSegs = Math.max(1, state.breakMax || 9);
    const remaining = Math.max(0, Math.min(totalSegs, state.breakCounter ?? totalSegs));
    const filled = totalSegs - remaining;
    const breakVal = document.getElementById('break-val');
    if (breakVal) breakVal.textContent = `${filled} / ${totalSegs}`;
    const coffeeBar = document.getElementById('coffee-dock-bar');
    if (coffeeBar) {
      coffeeBar.classList.toggle('is-imminent', remaining <= 2);
      coffeeBar.title = `咖啡休息进度 ${filled} / ${totalSegs}（距下次休息还剩 ${remaining} 格；集满触发休息结算：回收员工、刷新收藏夹并领取收入）`;
    }
    const coffeeSegHost = document.getElementById('coffee-segments');
    if (coffeeSegHost) {
      let segsHTML = '';
      for (let i = 0; i < totalSegs; i++) {
        segsHTML += `<span class="coffee-seg ${i < filled ? 'is-filled' : ''}"></span>`;
      }
      coffeeSegHost.innerHTML = segsHTML;
    }

    // 2. 右上角自然学家大头像 + 双轨同心圆环计分仪 (#leader-hub)
    const viewed = this.engine.getPlayer(this.viewingPlayerId) || activePlayer;
    const crossTarget = getCrossoverAppeal(viewed.conservation);
    const gap = crossTarget - viewed.appeal;
    const crossed = gap <= 0;

    const ringWrap = document.getElementById('leader-ring-wrap');
    if (ringWrap) ringWrap.classList.toggle('is-crossed', crossed);

    const ringHost = document.getElementById('leader-ring-svg-host');
    if (ringHost) {
      ringHost.innerHTML = this._buildConcentricScoreRingSVG(viewed.appeal, viewed.conservation, crossTarget);
    }

    const avImg = document.getElementById('leader-avatar-img');
    if (avImg) {
      avImg.src = viewed.avatar || SEAT_PRESETS[0].avatar;
      avImg.alt = viewed.name;
    }
    const avDisc = document.getElementById('leader-avatar-disc');
    if (avDisc) {
      avDisc.style.setProperty('--avatar-ring', viewed.color || '#cfa861');
    }

    const ringAppPill = document.getElementById('ring-appeal-pill');
    if (ringAppPill) {
      ringAppPill.innerHTML = `${svgIcon('appeal', 'ico-gold', 11)}<span>${viewed.appeal}</span>`;
    }
    const ringConsPill = document.getElementById('ring-cons-pill');
    if (ringConsPill) {
      ringConsPill.innerHTML = `${svgIcon('conservation', 'ico-emerald', 11)}<span>${viewed.conservation}</span>`;
    }

    const ownerNameEl = document.getElementById('leader-owner-name');
    if (ownerNameEl) {
      const isViewingOther = viewed.id !== activePlayer.id && !activePlayer.isAI;
      ownerNameEl.textContent = isViewingOther ? `观察 · ${this._shortPlayerName(viewed.name)}` : this._shortPlayerName(viewed.name);
      ownerNameEl.style.color = viewed.color || '#f4d68c';
    }

    const hintEl = document.getElementById('crossover-hint');
    if (hintEl) {
      hintEl.classList.toggle('is-crossed', crossed);
      hintEl.innerHTML = crossed
        ? `${svgIcon('flame', 'inline-ico ico-gold', 12)} <strong>已交汇 +${-gap}</strong>`
        : `距交汇差 <strong>${gap}</strong> <small>(线 ${crossTarget})</small>`;
    }

    // 3. 精简三项核心资源胶囊：金币(+休息收入) | 声望 | 协会员工
    const resStrip = document.getElementById('active-res-strip');
    if (resStrip) {
      const pack = this.engine.getPack();
      const terms = pack.preset.terms;
      const cardsName = (pack.actionDefs.cards && pack.actionDefs.cards.name) || '卡牌';
      const cardsUp = this.engine.isActionUpgraded(viewed, 'cards');
      const repTitle = cardsUp
        ? `${terms.reputation}等级（上限 15 点，满 15 后每溢出 1 点转为 +1 ${terms.appeal}）`
        : (viewed.reputation >= 9
          ? `${terms.reputation}等级（已达未升级【${cardsName} II】上限 9 点，升级后解锁 10~15）`
          : `${terms.reputation}等级（未升级【${cardsName} II】上限 9 点）`);
      const inc = this.engine.calculateBreakIncome(viewed).totalCoins;
      resStrip.innerHTML = `
        <span class="leader-res-item" title="${terms.coin} (每次${terms.breakName}收入 +${inc})">
          ${svgIcon('coin', 'ico-gold', 13)}
          <strong>${viewed.coins}</strong>
          <small class="res-inc">+${inc}</small>
        </span>
        <span class="leader-res-item" title="${repTitle}">
          ${svgIcon('reputation', 'ico-gold', 13)}
          <strong>${viewed.reputation}</strong>
        </span>
        <span class="leader-res-item" title="可用${terms.association}员工 / 总员工">
          ${svgIcon('worker', 'ico-gold', 13)}
          <strong>${viewed.availableWorkers}/${viewed.totalWorkers}</strong>
        </span>
      `;
    }
  }

  _renderAlliancesHud(state, activePlayer) {
    const hud = document.getElementById('alliances-hud');
    if (!hud) return;

    const pack = this.engine.getPack();
    const isWiz = pack.themeId === 'wizarding';
    const terms = pack.preset.terms;
    const partnerBgMap = isWiz ? WIZ_PARTNER_HUD_BG : PARTNER_HUD_BG;

    const viewed = this.engine.getPlayer(this.viewingPlayerId) || activePlayer;
    const ownedPartners = new Set(viewed.partners || []);
    const ownedUnis = new Set(viewed.universities || []);

    const partnerFlags = Object.values(pack.continents).map(c => {
      const achieved = ownedPartners.has(c.id);
      const left = (state.partnerPool && state.partnerPool[c.id]) || 0;
      const allExh = this.engine.isAllianceExhaustedForAll ? this.engine.isAllianceExhaustedForAll('partner', c.id) : false;
      const snatched = !achieved && left <= 0 && !allExh;
      const takenBy = snatched && state.partnerTakenThisBreak ? state.partnerTakenThisBreak[c.id] : null;
      const tone = partnerBgMap[c.id] || { top: '#c9881d', mid: '#8c560d', bot: '#543205' };
      const tip = achieved
        ? `${c.name}【已达成】· ${c.name}${terms.animalUnit}费用 -3 ${terms.coin}（点击打开${terms.association}版图）`
        : snatched
          ? `${c.name}【本轮已被${takenBy ? ` ${takenBy.name} ` : ''}抢占】· 协会版图本轮空缺，下次${terms.breakName}阶段自动补回 1 枚`
          : `${c.name}【本轮在场可抢 · 1枚】· 执行强度 3 ${terms.association}行动先到先得，${c.name}${terms.animalUnit}费用 -3 ${terms.coin}`;
      const flagLabel = isWiz ? c.name.slice(0, 4) : c.name.slice(0, 2);
      return `
        <button
          class="v-pennant-wrap partner-pennant ${achieved ? 'is-achieved' : 'is-locked'} ${snatched ? 'is-snatched-break' : ''}"
          data-alliance-kind="partner"
          data-alliance-id="${c.id}"
          style="--flag-top:${tone.top};--flag-mid:${tone.mid};--flag-bot:${tone.bot};"
          title="${tip}"
        >
          <span class="v-pennant-loops"><i></i><i></i></span>
          ${achieved
            ? `<span class="pennant-crown v-crown">${svgIcon('check', '', 8)}</span>`
            : snatched
              ? `<span class="pennant-snatched-badge v-crown">${svgIcon('coffee', '', 7)}</span>`
              : ''}
          <span class="v-pennant-cloth h-shield-shape">
            ${H_SHIELD_STITCH_SVG}
            <span class="pennant-crest">${tagIcon(c.id, '', 13)}</span>
            <span class="pennant-title">${flagLabel}</span>
          </span>
        </button>
      `;
    }).join('');

    const uniFlags = pack.universities.map(u => {
      const achieved = ownedUnis.has(u.id);
      const left = (state.uniPool && state.uniPool[u.id]) || 0;
      const allExh = this.engine.isAllianceExhaustedForAll ? this.engine.isAllianceExhaustedForAll('university', u.id) : false;
      const snatched = !achieved && left <= 0 && !allExh;
      const takenBy = snatched && state.uniTakenThisBreak ? state.uniTakenThisBreak[u.id] : null;
      const baseMeta = UNI_HUD_META[u.id] || { short: u.name.slice(0, 4), perk: '', top: '#2a62cf', mid: '#1a3f8f', bot: '#0e2457' };
      const shortTxt = u.short || baseMeta.short;
      const perkTxt = u.sub || baseMeta.perk;
      const plainDesc = stripEmojisPlain(u.desc);
      const tip = achieved
        ? `${u.name}【已达成】· ${plainDesc}（点击打开${terms.association}版图）`
        : snatched
          ? `${u.name}【本轮已被${takenBy ? ` ${takenBy.name} ` : ''}抢占】· 协会版图本轮空缺，下次${terms.breakName}阶段自动补回 1 枚（${plainDesc}）`
          : `${u.name}【本轮在场可抢 · 1枚】· 执行强度 4 ${terms.association}行动先到先得：${plainDesc}`;
      return `
        <button
          class="v-pennant-wrap uni-pennant ${achieved ? 'is-achieved' : 'is-locked'} ${snatched ? 'is-snatched-break' : ''}"
          data-alliance-kind="university"
          data-alliance-id="${u.id}"
          style="--flag-top:${baseMeta.top};--flag-mid:${baseMeta.mid};--flag-bot:${baseMeta.bot};"
          title="${tip}"
        >
          <span class="v-pennant-loops"><i></i><i></i></span>
          ${achieved
            ? `<span class="pennant-crown v-crown">${svgIcon('check', '', 8)}</span>`
            : snatched
              ? `<span class="pennant-snatched-badge v-crown">${svgIcon('coffee', '', 7)}</span>`
              : ''}
          <span class="v-pennant-cloth h-swallow-shape">
            ${H_SWALLOW_STITCH_SVG}
            <span class="v-uni-head">
              <span class="pennant-crest">${svgIcon(isWiz ? 'wand' : 'university', '', 10)}</span>
              <span class="pennant-title">${shortTxt}</span>
            </span>
            <span class="pennant-sub">${perkTxt}</span>
          </span>
        </button>
      `;
    }).join('');

    const partnerCollapsed = Boolean(this.bannerCollapsed.partners);
    const uniCollapsed = Boolean(this.bannerCollapsed.unis);

    const partnerPips = Object.values(pack.continents).map(c => {
      const lit = ownedPartners.has(c.id);
      const left = (state.partnerPool && state.partnerPool[c.id]) || 0;
      const allExh = this.engine.isAllianceExhaustedForAll ? this.engine.isAllianceExhaustedForAll('partner', c.id) : false;
      const snatched = !lit && left <= 0 && !allExh;
      return `<span class="collapsed-dot ${lit ? 'lit' : ''} ${snatched ? 'snatched' : ''}" style="--dot-c:${c.color}" title="${c.name}：${lit ? '已达成' : snatched ? '本轮已被抢占（休息补满）' : '在场可抢'}"></span>`;
    }).join('');

    const uniPips = pack.universities.map(u => {
      const lit = ownedUnis.has(u.id);
      const left = (state.uniPool && state.uniPool[u.id]) || 0;
      const allExh = this.engine.isAllianceExhaustedForAll ? this.engine.isAllianceExhaustedForAll('university', u.id) : false;
      const snatched = !lit && left <= 0 && !allExh;
      return `<span class="collapsed-dot ${lit ? 'lit' : ''} ${snatched ? 'snatched' : ''}" style="--dot-c:${u.color}" title="${u.name}：${lit ? '已达成' : snatched ? '本轮已被抢占（休息补满）' : '在场可抢'}"></span>`;
    }).join('');

    hud.innerHTML = `
      <div class="banner-string v-banner-group ${partnerCollapsed ? 'is-collapsed' : ''}" data-banner-group="partners">
        <button type="button" class="banner-string-tag" data-toggle-banner="partners" title="${partnerCollapsed ? `点击展开${terms.partners}竖旗杆` : `点击收起${terms.partners}竖旗杆`}">
          <span class="title-with-ico">${svgIcon(isWiz ? 'wand' : 'globe', 'ico-gold', 11)} ${terms.partners}</span>
          <span class="alliance-count">${ownedPartners.size}/4</span>
          <span class="collapsed-pips">${partnerPips}</span>
          ${BANNER_CHEVRON_SVG}
        </button>
        <div class="banner-collapse-wrap">
          <div class="banner-collapse-inner">
            <div class="v-flagpole-stage">
              <div class="v-flagpole" aria-hidden="true">
                <span class="v-pole-finial"></span>
                <span class="v-pole-shaft"></span>
                <span class="v-pole-base"></span>
              </div>
              <div class="v-flags-col">${partnerFlags}</div>
            </div>
          </div>
        </div>
      </div>
      <div class="banner-string v-banner-group ${uniCollapsed ? 'is-collapsed' : ''}" data-banner-group="unis">
        <button type="button" class="banner-string-tag" data-toggle-banner="unis" title="${uniCollapsed ? `点击展开${terms.universities}竖旗杆` : `点击收起${terms.universities}竖旗杆`}">
          <span class="title-with-ico">${svgIcon('university', 'ico-sky', 11)} ${terms.universities}</span>
          <span class="alliance-count">${ownedUnis.size}/3</span>
          <span class="collapsed-pips">${uniPips}</span>
          ${BANNER_CHEVRON_SVG}
        </button>
        <div class="banner-collapse-wrap">
          <div class="banner-collapse-inner">
            <div class="v-flagpole-stage">
              <div class="v-flagpole" aria-hidden="true">
                <span class="v-pole-finial"></span>
                <span class="v-pole-shaft"></span>
                <span class="v-pole-base"></span>
              </div>
              <div class="v-flags-col">${uniFlags}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    hud.querySelectorAll('[data-toggle-banner]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const grp = btn.dataset.toggleBanner;
        this.bannerCollapsed[grp] = !this.bannerCollapsed[grp];
        const wrap = hud.querySelector(`.banner-string[data-banner-group="${grp}"]`);
        if (wrap) {
          wrap.classList.toggle('is-collapsed', this.bannerCollapsed[grp]);
        }
        this._syncRiverLayout();
      });
    });

    hud.querySelectorAll('.v-pennant-wrap').forEach(btn => {
      btn.addEventListener('click', () => {
        this.stageMode = 'association';
        this._syncStageVisibility();
        this.onStateUpdated(this.engine.state);
      });
    });
  }

  _renderRiverDisplay(state, activePlayer) {
    document.getElementById('deck-count').textContent = state.deck.length;
    document.getElementById('discard-count').textContent = `弃 ${state.discardPile.length}`;

    const riverSection = document.getElementById('river-section');
    if (riverSection) {
      riverSection.classList.toggle('is-full-mode', this.riverFullMode);
    }

    const pack = this.engine.getPack();
    const terms = pack.preset.terms;
    const reach = getReputationReach(activePlayer.reputation);
    document.getElementById('rep-reach-tip').innerHTML =
      `<span class="title-with-ico">${svgIcon('reputation', 'ico-gold', 11)} ${terms.reputation} <strong>${activePlayer.reputation}</strong> · 触及 <strong>1~${reach} 号夹</strong></span>`;

    const river = document.getElementById('display-river');
    river.innerHTML = state.display.map((card, idx) => {
      const slotNum = idx + 1;
      const inReach = slotNum <= reach;

      let playable = null;
      let discountedCost = card.cost;
      let selected = false;

      if (this.activeAction && !activePlayer.isAI) {
        if (this.activeAction.id === 'cards' && this.activeAction.mode === 'snap') {
          playable = true;
          selected = this.activeAction.snapIndex === idx;
        } else if (this.activeAction.id === 'animals' && this.engine.isActionUpgraded(activePlayer, 'animals')) {
          const chk = this.engine.canPlayAnimal(activePlayer, card, idx);
          const maxAniStr = this.engine.getActionStrength(activePlayer, 'animals', activePlayer.xTokens);
          playable = chk.ok && maxAniStr >= 2;
          discountedCost = this.engine.getAnimalCost(activePlayer, card, idx);
          selected = (this.activeAction.selectedPlays || []).some(p => p.cardId === card.id);
        } else if (this.activeAction.id === 'sponsors' && this.engine.isActionUpgraded(activePlayer, 'sponsors')) {
          const str = this.engine.getActionStrength(activePlayer, 'sponsors', this.activeAction.xBoost);
          const chk = this.engine.canPlaySponsor(activePlayer, card, str, idx);
          playable = chk.ok;
        }
      }

      const markOwnerId = state.markedDisplayCards && state.markedDisplayCards[card.id];
      const markOwner = markOwnerId ? this.engine.getPlayer(markOwnerId) : null;
      const markBadgeHTML = markOwnerId
        ? `<span class="river-mark-badge" title="已被 ${markOwner ? markOwner.name : '园长'} 标记追踪：淘汰入其手牌 / 被拿走获 +2 金币"><span class="mark-owner-dot" style="background:${(markOwner && markOwner.color) || '#38bdf8'}"></span>${svgIcon('mark', '', 10)} 追踪</span>`
        : '';

      return `
        <div class="river-slot folder-pocket ${inReach ? 'in-reach' : 'out-of-reach'} ${markOwnerId ? 'is-marked' : ''}" data-slot-idx="${idx}">
          <div class="pocket-tab">
            <span class="pocket-num">#${slotNum}</span>
            ${inReach ? '' : `<span class="pocket-lock">${svgIcon('lock', '', 8)}</span>`}
          </div>
          <div class="pocket-sleeve">
            ${markBadgeHTML}
            ${renderCardHTML(card, {
              pack,
              compact: !this.riverFullMode,
              slotBadge: `#${slotNum}`,
              locked: !inReach,
              playable,
              selected,
              discountedCost
            })}
          </div>
        </div>
      `;
    }).join('');

    river.querySelectorAll('.river-slot').forEach(el => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.slotIdx);
        this.handleDisplayCardClick(idx);
      });
    });

    this._syncRiverLayout();
  }

  _renderStageTabs(state, activePlayer) {
    const tabs = document.getElementById('board-tabs');
    if (tabs) {
      tabs.innerHTML = state.players.map(p => {
        const isViewed = this.stageMode === 'zoo' && this.viewingPlayerId === p.id;
        const isCurrentTurn = activePlayer.id === p.id;
        const shortName = this._shortPlayerName(p.name);
        return `
          <button
            type="button"
            class="hub-avatar-btn ${isViewed ? 'active' : ''} ${isCurrentTurn ? 'is-turn' : ''}"
            data-pid="${p.id}"
            style="--avatar-ring:${p.color || '#cfa861'}"
            title="点击查看 ${shortName} 的园区与圆环计分 (${p.buildings.length} 座建筑 · 魅力 ${p.appeal} / 保护 ${p.conservation})"
          >
            <img src="${p.avatar || SEAT_PRESETS[0].avatar}" alt="${shortName}" />
            ${isCurrentTurn ? '<span class="hub-turn-dot" aria-hidden="true"></span>' : ''}
          </button>
        `;
      }).join('');

      tabs.querySelectorAll('.hub-avatar-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.stageMode = 'zoo';
          this.viewingPlayerId = btn.dataset.pid;
          this._syncStageVisibility();
          this.onStateUpdated(this.engine.state);
        });
      });
    }

    const assocBtn = document.getElementById('btn-quick-assoc-hub');
    if (assocBtn) {
      assocBtn.classList.toggle('active', this.stageMode === 'association');
      assocBtn.title = `国际动物园协会与保护项目 (${state.activeProjects.length} 个项目)`;
    }

    this._syncStageVisibility();

    const statusPill = document.getElementById('turn-status-pill');
    if (statusPill) {
      if (activePlayer.isAI) {
        statusPill.innerHTML = `${svgIcon('ai', 'ico-sky', 11)} <span>${this._shortPlayerName(activePlayer.name)} 思考中...</span>`;
      } else if (this.activeAction) {
        const actId = this.activeAction.id;
        const actDef = this.engine.getPack().actionDefs[actId] || { name: actId };
        statusPill.innerHTML = `${svgIcon(actId, 'ico-gold', 11)} <span>执行【${actDef.name}】</span>`;
      } else {
        statusPill.innerHTML = `${svgIcon('bolt', 'ico-gold', 11)} <span>点击左下行动卡</span>`;
      }
    }
  }

  _syncStageVisibility() {
    const isAssoc = this.stageMode === 'association';
    document.getElementById('association-view').classList.toggle('hidden', !isAssoc);
  }

  // ==========================================================================
  // 浮动行动卡执行面板 (Cards / Build / Animals / Association / Sponsors)
  // ==========================================================================
  selectActionCard(actionId) {
    const state = this.engine.state;
    if (!state || state.gameOver) return;
    const player = this.engine.getActivePlayer();
    if (player.isAI || state.pendingQueue.length > 0 || this._summaryBlockingTurn) return;

    // 双重行动 (×2) / 催眠 / 果敢额外行动连动锁定期间仅允许操作被允许的行动卡
    const chain = state.multiplierChain;
    if (chain && chain.playerId === player.id && chain.actionId !== actionId) {
      return;
    }
    const bChain = state.bonusActionChain;
    if (bChain && bChain.playerId === player.id) {
      if (bChain.kind === 'hypnosis' && bChain.actionId !== actionId) return;
      if (bChain.kind === 'extra_action' && Array.isArray(bChain.allowedActions) && bChain.allowedActions.length && !bChain.allowedActions.includes(actionId)) {
        return;
      }
    }

    if (this.activeAction && this.activeAction.id === actionId) {
      this.cancelActiveAction();
      return;
    }

    this.sound.play('card');
    this.mapRenderer.setBuildPreview(null);
    this.mapRenderer.setSelectableEnclosures([]);

    this.activeAction = {
      id: actionId,
      xBoost: 0,
      mode: actionId === 'sponsors' ? 'play' : 'draw',
      snapIndex: null,
      buildingType: 'enc_2',
      shapeVariant: 0,
      rotation: 0,
      builtCountThisTurn: 0,
      builtTypesThisTurn: [],
      builtInfosThisTurn: [],
      beforeBuildSnap: actionId === 'build' ? this.engine._snapshotRes(player) : null,
      usedStrengthThisTurn: 0,
      stagedAnchorKey: null,
      buildMenuOpen: true,
      selectedPlays: [],
      focusedPlayIndex: 0,
      selectHint: '',
      stagedTask: null,
      assocError: ''
    };

    if (actionId === 'build') {
      this.stageMode = 'zoo';
      this.viewingPlayerId = player.id;
      const str = this.engine.getActionStrength(player, 'build', 0);
      const preferred = str >= 3 ? 'enc_3' : str >= 2 ? 'enc_2' : 'enc_1';
      const eligible = this._getEligibleBuildTypes(player, str, []);
      const pick = eligible.find(b => b.type === preferred) || eligible[0];
      this.activeAction.buildingType = pick ? pick.type : preferred;
      this._updateMapBuildPreview();
    } else if (actionId === 'association') {
      this.stageMode = 'association';
    } else if (actionId === 'animals') {
      this.stageMode = 'zoo';
      this.viewingPlayerId = player.id;
    }

    this.onStateUpdated(this.engine.state);
  }

  closeAssociationPanel({ cancelAction = true } = {}) {
    const wasOpen = this.stageMode === 'association';
    this.stageMode = 'zoo';
    this._syncStageVisibility();
    if (cancelAction && this.activeAction && this.activeAction.id === 'association') {
      this.cancelActiveAction();
      return;
    }
    if (wasOpen && this.engine.state) {
      this.onStateUpdated(this.engine.state);
    }
  }

  cancelActiveAction() {
    if (this.activeAction && this.activeAction.id === 'build' && this.activeAction.builtCountThisTurn > 0) {
      this._finishMultiBuildTurn();
      return;
    }
    const wasAssoc = this.activeAction && this.activeAction.id === 'association';
    this.activeAction = null;
    if (wasAssoc && this.stageMode === 'association') {
      this.stageMode = 'zoo';
      this._syncStageVisibility();
    }
    this.mapRenderer.setBuildPreview(null);
    this.mapRenderer.setSelectableEnclosures([]);
    this._renderMapBuildPopover();
    this.onStateUpdated(this.engine.state);
  }

  cancelStagedBlueprint() {
    if (!this.activeAction || this.activeAction.id !== 'build') return;
    this.activeAction.stagedAnchorKey = null;
    this.activeAction.buildMenuOpen = true;
    this._updateMapBuildPreview();
    this._renderMapBuildPopover();
    this._renderActionDrawer(this.engine.state, this.engine.getActivePlayer());
  }

  _findInitialBuildAnchor(player, buildingType, remStr) {
    const map = this.engine.getMap(player);
    // 优先寻找直接合法的空地（遍历旋转 0..5）
    for (const cell of map.cells) {
      if (cell.terrain !== 'grass' || player.occupiedHexKeys.has(cell.key)) continue;
      for (let rot = 0; rot < 6; rot++) {
        const chk = this.engine.validateBuild(player, buildingType, cell.key, 0, rot, remStr);
        if (chk.ok) return { key: cell.key, rotation: rot };
      }
    }
    // 兜底：返回靠近园区中央的任意空草坪格，方便玩家直接拖动调整
    const fallback = map.cells.find(c => c.terrain === 'grass' && !player.occupiedHexKeys.has(c.key));
    return fallback ? { key: fallback.key, rotation: 0 } : null;
  }

  _findInitialFreeBuildAnchor(player, buildingType) {
    const map = this.engine.getMap(player);
    if (!map) return null;
    const cat = this.engine.getPack().buildingCatalog.find(b => b.type === buildingType);
    const maxRot = (cat && cat.size > 1) ? 6 : 1;
    let best = null;
    let bestScore = -Infinity;

    for (const cell of map.cells) {
      if (cell.terrain !== 'grass' || player.occupiedHexKeys.has(cell.key)) continue;
      for (let rot = 0; rot < maxRot; rot++) {
        const chk = this.engine.validateBuild(player, buildingType, cell.key, 0, rot, 5, { isFree: true });
        if (!chk.ok) continue;
        let score = (chk.bonuses ? chk.bonuses.length * 14 : 0);
        if (buildingType === 'kiosk' && Array.isArray(chk.cells) && chk.cells[0]) {
          score += this._countAdjacentBuildingsForCell(player, map, chk.cells[0]) * 6;
        } else if (buildingType.startsWith('enc_')) {
          score += (chk.waterAdj || 0) * 3 + (chk.rockAdj || 0) * 3;
        }
        if (score > bestScore) {
          bestScore = score;
          best = { key: cell.key, rotation: rot };
        }
      }
    }
    if (best) return best;
    const fallback = map.cells.find(c => c.terrain === 'grass' && !player.occupiedHexKeys.has(c.key));
    return fallback ? { key: fallback.key, rotation: 0 } : null;
  }

  _countAdjacentBuildingsForCell(player, map, cell) {
    if (!player || !map || !cell || !this.engine.getNeighbors) return 0;
    const nbs = this.engine.getNeighbors(map, cell);
    const nbKeys = new Set(nbs.map(n => n.key));
    let count = 0;
    for (const b of (player.buildings || [])) {
      const generatesKioskIncome = b.type === 'pavilion' || (Array.isArray(b.occupants) && b.occupants.length > 0);
      if (generatesKioskIncome && Array.isArray(b.cells) && b.cells.some(k => nbKeys.has(k))) {
        count += 1;
      }
    }
    return count;
  }

  _getHexBonusIconKey(bonusId) {
    const id = String(bonusId || '');
    if (id.includes('rep')) return 'reputation';
    if (id.includes('xtoken') || id.includes('x_')) return 'xtoken';
    if (id.includes('coin')) return 'coin';
    if (id.includes('draw') || id.includes('card') || id.includes('snap')) return 'cards';
    if (id.includes('clever')) return 'rotate';
    if (id.includes('appeal')) return 'appeal';
    if (id.includes('dig') || id.includes('rescue')) return 'animals';
    if (id.includes('hollywood') || id.includes('sponsor')) return 'sponsors';
    if (id.includes('enc') || id.includes('build')) return 'build';
    if (id.includes('worker')) return 'worker';
    if (id.includes('cons')) return 'conservation';
    return 'bolt';
  }

  _getBonusTileIconKey(tile) {
    if (!tile) return 'trophy';
    if (tile.icon && (ICONS[tile.icon] || ICON_ALIASES[tile.icon])) return tile.icon;
    const id = String(tile.id || '');
    if (id === 'bt_enc3') return 'build';
    if (id === 'bt_pav_kiosk') return 'pavilion';
    if (id === 'bt_rep2') return 'reputation';
    if (id === 'bt_x3') return 'xtoken';
    if (id === 'bt_snap') return 'river';
    if (id === 'bt_clever_x1') return 'rotate';
    if (id === 'bt_pouch2') return 'cards';
    if (id === 'bt_draw2_appeal2') return 'appeal';
    return 'trophy';
  }

  _getDonationInfoSafe(state) {
    if (this.engine && typeof this.engine.getNextDonationInfo === 'function') {
      return this.engine.getNextDonationInfo();
    }
    const baseCosts = Array.isArray(DONATION_COSTS) && DONATION_COSTS.length >= 5 ? DONATION_COSTS.slice(0, 5) : [2, 5, 7, 10, 12];
    const slots = (state && Array.isArray(state.donationSlots) && state.donationSlots.length > 0)
      ? state.donationSlots
      : baseCosts.map((cost, idx) => ({
          idx,
          cost,
          claimedBy: state && idx < (state.donationIndex || 0) ? '__legacy__' : null
        }));
    const open = slots.find(s => !s.claimedBy);
    if (open) {
      return { slotIndex: open.idx, cost: open.cost, isOverflow: false, unlocksBoardBonus: true, slots };
    }
    return { slotIndex: -1, cost: 12, isOverflow: true, unlocksBoardBonus: false, slots };
  }

  _renderDonationLadderHTML(dInfo) {
    const slots = (dInfo && Array.isArray(dInfo.slots)) ? dInfo.slots : [];
    const stepsHTML = slots.map(slot => {
      if (slot.claimedBy) {
        const owner = slot.claimedBy !== '__legacy__' ? this.engine.getPlayer(slot.claimedBy) : null;
        const ownerName = owner ? owner.name : '园长';
        const tip = `已被 ${ownerName} 占领`;
        const dotHTML = owner
          ? `<span class="donate-owner-dot" style="background:${owner.color}" aria-hidden="true"></span>`
          : '';
        return `<span class="donate-step is-spent is-owned" title="${tip}">${dotHTML}${slot.cost}${svgIcon('ark_currency', 'inline-ico', 8)}</span>`;
      }
      const isCur = !dInfo.isOverflow && slot.idx === dInfo.slotIndex;
      const tip = isCur
        ? `当前可捐款格（-${slot.cost} 金币 ➔ +1 保护点并解锁版图左侧奖励）`
        : `待占领捐款格（-${slot.cost} 金币）`;
      return `<span class="donate-step ${isCur ? 'is-current' : ''}" title="${tip}">${slot.cost}${svgIcon('ark_currency', 'inline-ico', 8)}</span>`;
    }).join('');

    const overflowTip = '5 个单占格全满后的溢出捐款位：每次 12 金币仅获得 +1 保护点，不再解锁版图左侧奖励';
    const overflowHTML = `<span class="donate-step is-overflow-step ${dInfo && dInfo.isOverflow ? 'is-current' : ''}" title="${overflowTip}">12+${dInfo && dInfo.isOverflow ? ' 溢出' : ''}</span>`;
    return `${stepsHTML}${overflowHTML}`;
  }

  _renderPopoverBonusChips(player, buildingType, check) {
    if (!check || !check.ok) return '';
    const chips = [];
    const bonuses = Array.isArray(check.bonuses) ? check.bonuses : [];
    for (const bid of bonuses) {
      const label = this.engine.getHexBonusLabel ? this.engine.getHexBonusLabel(bid) : bid;
      const ico = this._getHexBonusIconKey(bid);
      chips.push(`<span class="pop-bonus-chip is-hex">${svgIcon(ico, 'ico-gold', 11)} ${formatGameText(label, 'dark', 10)}</span>`);
    }
    if (buildingType && buildingType.startsWith('enc_')) {
      if ((check.waterAdj || 0) > 0) {
        chips.push(`<span class="pop-bonus-chip is-water">${svgIcon('water', 'ico-sky', 11)} 临水 ×${check.waterAdj}</span>`);
      }
      if ((check.rockAdj || 0) > 0) {
        chips.push(`<span class="pop-bonus-chip is-rock">${svgIcon('rock', 'ico-gold', 11)} 临岩 ×${check.rockAdj}</span>`);
      }
    } else if (buildingType === 'pavilion') {
      chips.push(`<span class="pop-bonus-chip is-appeal">${svgIcon('appeal', 'ico-gold', 11)} 立即 +1 魅力</span>`);
    } else if (buildingType === 'kiosk' && Array.isArray(check.cells) && check.cells.length > 0) {
      const map = this.engine.getMap(player);
      const adj = this._countAdjacentBuildingsForCell(player, map, check.cells[0]);
      chips.push(`<span class="pop-bonus-chip is-coin">${svgIcon('coin', 'ico-gold', 11)} 邻接 ${adj} 座收益建筑（休息 +${adj} 金币）</span>`);
    }
    if (chips.length === 0) return '';
    return `<div class="pop-bonus-strip">${chips.join('')}</div>`;
  }

  _syncDecisionBatch(state) {
    if (!state || !Array.isArray(state.pendingQueue) || state.pendingQueue.length === 0) {
      this._decisionBatch = { seenIds: new Set(), completed: 0, lastHeadId: null };
      return { step: 0, total: 0, queueLen: 0 };
    }
    const q = state.pendingQueue;
    const headId = q[0].id;
    const curIds = new Set(q.map(x => x.id));
    if (this._decisionBatch.lastHeadId && this._decisionBatch.lastHeadId !== headId && !curIds.has(this._decisionBatch.lastHeadId)) {
      this._decisionBatch.completed += 1;
    }
    this._decisionBatch.lastHeadId = headId;
    q.forEach(x => this._decisionBatch.seenIds.add(x.id));
    const total = Math.max(this._decisionBatch.seenIds.size, this._decisionBatch.completed + q.length);
    const step = Math.min(total, this._decisionBatch.completed + 1);
    return { step, total, queueLen: q.length };
  }

  _getDecisionSourceMeta(item, queue = []) {
    if (!item) return { badge: '待决事项', tone: 'gold', icon: 'bolt', shortLabel: '待决事项', contextNote: '', alwaysShowBadge: false };
    const hasLaterUnlock = Array.isArray(queue) && queue.slice(1).some(x => x.type === 'conservation_unlock');
    switch (item.type) {
      case 'milestone_choice': {
        const isPublicTileMs = item.milestoneKey === 'c5' || item.milestoneKey === 'c8';
        return {
          badge: isPublicTileMs ? '保护轨限量板块抢占' : '保护轨里程碑奖励',
          tone: 'emerald',
          icon: 'conservation',
          shortLabel: isPublicTileMs ? '保护轨限量板块' : '保护轨里程碑奖励',
          alwaysShowBadge: true,
          contextNote: isPublicTileMs
            ? `你的保护点数跨过了 ${item.milestoneKey === 'c8' ? '8' : '5'} 点里程碑！可抢占 1 枚公共限量奖励板块（先到先得、拿走即全员永久移除），或改领无限量的保底 +5 金币。${hasLaterUnlock ? '选完后将接着解锁版图左侧保护奖励。' : ''}`
            : `你的保护点数首次跨过里程碑格，按官方规则触发独立的「保护轨里程碑」奖励（与项目版图解锁分开结算）。${hasLaterUnlock ? '选完后将接着解锁版图左侧保护奖励。' : ''}`
        };
      }
      case 'conservation_unlock':
        return {
          badge: '支持保护项目 · 版图左侧解锁',
          tone: 'violet',
          icon: 'trophy',
          shortLabel: '版图左侧保护奖励',
          alwaysShowBadge: true,
          contextNote: '支持保护项目成功！现在可从版图左侧 7 个保护奖励槽位中解锁 1 项（紫色每轮休息自动触发，黄色仅即时一次）。'
        };
      case 'assoc_donation': {
        const isOv = item.isOverflow === true || item.unlocksBoardBonus === false;
        return {
          badge: isOv ? '协会 II 特权 · 溢出捐款' : '协会 II 特权 · 基金会捐款',
          tone: 'gold',
          icon: 'association',
          shortLabel: '协会 II 捐款',
          alwaysShowBadge: true,
          contextNote: isOv
            ? '【协会 II】基金会 5 个单占捐款格已全部占满：本次 12 金币溢出捐款仅换取 +1 保护点，不再解锁版图左侧奖励，也可直接跳过。'
            : '【协会 II】赋予的额外捐款特权：可自愿花费金币再换 +1 保护点并解锁 1 项版图奖励，也可直接跳过。'
        };
      }
      case 'upgrade_action':
        return {
          badge: '行动卡升级 (I → II)',
          tone: 'crimson',
          icon: 'upgrade',
          shortLabel: '行动卡升级',
          alwaysShowBadge: true,
          contextNote: '由里程碑或声望触发的独立升级奖励：可翻转任意 1 张 I 级行动卡至 II 级（原版全局最多升级 4 张）。'
        };
      case 'discard_final_card':
        return {
          badge: '保护轨 10 点里程碑 · 终局卡锁定',
          tone: 'gold',
          icon: 'trophy',
          shortLabel: '终局卡 2 选 1',
          alwaysShowBadge: true,
          contextNote: '本局首次有园长达到 10 点保护里程碑，按原版规则需舍弃 1 张终局计分卡，保留其余目标参与终局结算。'
        };
      case 'free_map_build':
        return {
          badge: item.sourceBadge || (item.subKind === 'free_enc3' ? '保护轨板块 · 免费建造' : item.subKind === 'posturing' ? '动物技能 · 免费建造' : '版图紫槽 · 免费建造'),
          tone: 'violet',
          icon: 'build',
          shortLabel: '地图免费建造',
          alwaysShowBadge: true,
          contextNote: ''
        };
      case 'clever_slide':
        return { badge: '机敏滑移', tone: 'gold', icon: 'rotate', shortLabel: '机敏滑移', contextNote: '', alwaysShowBadge: false };
      case 'pouch_cards':
        return { badge: '育儿袋垫牌', tone: 'emerald', icon: 'cards', shortLabel: '育儿袋垫牌', contextNote: '', alwaysShowBadge: false };
      case 'sunbathing_cards':
        return { badge: '日光浴售牌', tone: 'gold', icon: 'coin', shortLabel: '日光浴售牌', contextNote: '', alwaysShowBadge: false };
      case 'discard_to_limit':
        return { badge: '手牌整理', tone: 'gold', icon: 'cards', shortLabel: '手牌弃置', contextNote: '', alwaysShowBadge: false };
      case 'initial_draft':
        return { badge: '开局起手选牌', tone: 'gold', icon: 'cards', shortLabel: '开局选牌', contextNote: '', alwaysShowBadge: false };
      case 'pick_drawn_cards':
        return { badge: '抓牌留牌', tone: 'gold', icon: 'cards', shortLabel: '抓牌留牌', contextNote: '', alwaysShowBadge: false };
      case 'place_multiplier_token':
        return { badge: '双重行动标记 (×2)', tone: 'violet', icon: 'multiplier', shortLabel: '放置 ×2 标记', contextNote: '', alwaysShowBadge: false };
      case 'pick_pool_cards': {
        const subMap = {
          snapping: '精准截胡选牌',
          scavenging: '食腐弃牌寻回',
          assertion: '威慑索取项目',
          shark_attack: '鲨鱼捕食',
          mark: '洄游标记追踪',
          cards_l2_display_pick: '卡牌 II 混合抓牌',
          science_lab_break: '科学实验室休息选牌',
          rescue_station_dig: '救助站自选动物',
          hollywood_sponsor_pick: '好莱坞赞助商选牌',
          drawn_keep_pool: '捕食选牌'
        };
        const lbl = subMap[item.subKind] || '牌池选牌';
        return { badge: lbl, tone: 'emerald', icon: 'cards', shortLabel: lbl, contextNote: '', alwaysShowBadge: false };
      }
      case 'generic_option_pick': {
        const subMap = {
          pilfer_target: '顺手牵羊目标',
          pilfer_victim_choice: '顺手牵羊防卫抉择',
          hypnosis_pick: '催眠借用行动',
          resistance_pick: '坚韧追加终局卡',
          digging_step: '挖掘刷牌换牌',
          boost_pick: '振奋推升行动卡',
          symbiosis_pick: '共生复制技能'
        };
        const lbl = subMap[item.subKind] || '技能抉择';
        return { badge: lbl, tone: 'violet', icon: 'bolt', shortLabel: lbl, contextNote: '', alwaysShowBadge: false };
      }
      default:
        return { badge: '待决事项', tone: 'gold', icon: 'bolt', shortLabel: '待决事项', contextNote: '', alwaysShowBadge: false };
    }
  }

  _syncPendingFreeBuild(state) {
    const head = state && Array.isArray(state.pendingQueue) ? state.pendingQueue[0] : null;
    if (!head || head.type !== 'free_map_build') {
      if (this.pendingFreeBuild) {
        this.pendingFreeBuild = null;
        if (!this.activeAction || this.activeAction.id !== 'build') {
          this.mapRenderer.setBuildPreview(null);
        }
      }
      return;
    }

    const targetPlayer = this.engine.getPlayer(head.playerId);
    if (!targetPlayer || targetPlayer.isAI) {
      this.pendingFreeBuild = null;
      return;
    }

    const defaultFreeType = head.subKind === 'free_enc3' ? 'enc_3' : 'enc_2';
    const availTypes = Array.isArray(head.availableTypes) && head.availableTypes.length > 0
      ? head.availableTypes
      : (Array.isArray(head.allowedTypes) && head.allowedTypes.length > 0 ? head.allowedTypes : [defaultFreeType]);

    const isNewDecision = !this.pendingFreeBuild || this.pendingFreeBuild.decisionId !== head.id;
    if (isNewDecision) {
      if (this.activeAction && this.activeAction.id === 'build') {
        this.activeAction = null;
      }
      this.stageMode = 'zoo';
      this.viewingPlayerId = targetPlayer.id;
      this.mapRenderer.setViewingPlayer(targetPlayer.id);
      this._syncStageVisibility();

      const btype = availTypes[0];
      const init = this._findInitialFreeBuildAnchor(targetPlayer, btype);
      this.pendingFreeBuild = {
        decisionId: head.id,
        playerId: targetPlayer.id,
        subKind: head.subKind || 'free_enc2',
        buildingType: btype,
        shapeVariant: 0,
        rotation: init ? init.rotation : 0,
        stagedAnchorKey: init ? init.key : null,
        errorMsg: ''
      };
    } else {
      if (!availTypes.includes(this.pendingFreeBuild.buildingType)) {
        const nextType = availTypes[0];
        const init = this._findInitialFreeBuildAnchor(targetPlayer, nextType);
        this.pendingFreeBuild.buildingType = nextType;
        this.pendingFreeBuild.rotation = init ? init.rotation : 0;
        this.pendingFreeBuild.stagedAnchorKey = init ? init.key : null;
        this.pendingFreeBuild.errorMsg = '';
      } else if (!this.pendingFreeBuild.stagedAnchorKey) {
        const init = this._findInitialFreeBuildAnchor(targetPlayer, this.pendingFreeBuild.buildingType);
        if (init) {
          this.pendingFreeBuild.stagedAnchorKey = init.key;
          this.pendingFreeBuild.rotation = init.rotation;
        }
      }
    }

    this._updateMapBuildPreview();
  }

  _flashFreeBuildBanner() {
    const el = document.getElementById('free-build-banner');
    if (!el || el.classList.contains('hidden')) return;
    el.classList.remove('is-flash-remind');
    void el.offsetWidth;
    el.classList.add('is-flash-remind');
    clearTimeout(this._freeBuildFlashTimer);
    this._freeBuildFlashTimer = setTimeout(() => {
      el.classList.remove('is-flash-remind');
    }, 900);
  }

  _renderFreeBuildBanner(state, activePlayer, batch) {
    const banner = document.getElementById('free-build-banner');
    if (!banner) return;
    const head = state && Array.isArray(state.pendingQueue) ? state.pendingQueue[0] : null;
    const fb = this.pendingFreeBuild;
    if (!head || head.type !== 'free_map_build' || !fb || fb.decisionId !== head.id) {
      banner.classList.add('hidden');
      banner.innerHTML = '';
      return;
    }
    const targetPlayer = this.engine.getPlayer(fb.playerId);
    if (!targetPlayer || targetPlayer.isAI) {
      banner.classList.add('hidden');
      banner.innerHTML = '';
      return;
    }

    const isViewingOwnZoo = this.stageMode === 'zoo' && this.viewingPlayerId === targetPlayer.id;
    const isOffTurn = activePlayer && targetPlayer.id !== activePlayer.id;
    const defaultFreeType = head.subKind === 'free_enc3' ? 'enc_3' : 'enc_2';
    const availTypes = Array.isArray(head.availableTypes) && head.availableTypes.length > 0
      ? head.availableTypes
      : (Array.isArray(head.allowedTypes) && head.allowedTypes.length > 0 ? head.allowedTypes : [defaultFreeType]);
    const allowedTypes = Array.isArray(head.allowedTypes) && head.allowedTypes.length > 0 ? head.allowedTypes : availTypes;

    const stepChipHTML = batch && batch.total > 1
      ? `<span class="fb-step-pill">第 ${batch.step} / ${batch.total} 步</span>`
      : '';
    const sourceLabel = head.sourceBadge || (head.subKind === 'free_enc3' ? '保护轨板块 · 免费建造' : head.subKind === 'posturing' ? '免费建造' : '版图紫槽 · 免费建造');
    const actorChipHTML = isOffTurn
      ? `<span class="fb-actor-pill">${this._renderAvatar(targetPlayer.avatar, targetPlayer.color, 'pill', targetPlayer.name)} 【${this._shortPlayerName(targetPlayer.name)}】</span>`
      : '';

    const skipLabel = head.skipLabel || (head.subKind === 'posturing' ? '放弃剩余免费建造' : '暂不建造（改领 +4 金币）');
    let mainBodyHTML = '';

    if (!isViewingOwnZoo) {
      mainBodyHTML = `
        <div class="fb-cross-zoo-row">
          <span class="fb-cross-hint">${svgIcon('warn', 'ico-gold', 13)} 正在查看其他园区，免费建造蓝图已暂隐</span>
          <button type="button" id="btn-fb-return-zoo" class="brass-btn gold-cta fb-btn">
            ${svgIcon('map', 'ico-ivory', 13)} <span>返回我的园区继续免费建造</span>
          </button>
        </div>
      `;
    } else if (head.subKind === 'posturing') {
      const rem = head.remaining || 1;
      const posturingTitle = head.cardName
        ? `${head.cardName}免费建造（剩余 <strong>${rem}</strong> 座）`
        : `免费建造凉亭 / 售货亭（剩余 <strong>${rem}</strong> 座）`;
      const typeCards = [
        { type: 'pavilion', name: '凉亭', perk: '+1 魅力', blockedTip: '当前园区无可建凉亭的空位' },
        { type: 'kiosk', name: '售货亭', perk: '休息 +邻接金币', blockedTip: '当前园区无可建售货亭的空位（售货亭不可紧邻另一座售货亭）' }
      ].filter(t => allowedTypes.includes(t.type));

      mainBodyHTML = `
        <div class="fb-main-row">
          <div class="fb-info-col">
            <div class="fb-title">${posturingTitle}</div>
            <div class="fb-sub">点击或拖动蓝图至目标草坪格并确认，零花费领取覆盖格奖励</div>
          </div>
          <div class="fb-type-switcher" role="group" aria-label="选择免费建筑类型">
            ${typeCards.map(tc => {
              const isAvail = availTypes.includes(tc.type);
              const isActive = fb.buildingType === tc.type;
              return `
                <button type="button" class="fb-type-card ${isActive ? 'is-active' : ''}" data-fb-type="${tc.type}" ${isAvail ? '' : 'disabled'} title="${isAvail ? `${tc.name}（${tc.perk}）` : tc.blockedTip}">
                  <span class="fb-type-svg">${this._renderHexFootprintSVG(tc.type, 0)}</span>
                  <span class="fb-type-meta">
                    <strong>${tc.name}</strong>
                    <small>${isAvail ? tc.perk : '无合法空位'}</small>
                  </span>
                </button>
              `;
            }).join('')}
          </div>
          ${head.allowSkip !== false ? `
            <button type="button" id="btn-fb-skip" class="brass-btn fb-skip-btn">
              ${svgIcon('close', 'ico-ivory', 12)} <span>${skipLabel}</span>
            </button>
          ` : ''}
        </div>
      `;
    } else {
      const isEnc3 = head.subKind === 'free_enc3' || fb.buildingType === 'enc_3';
      const encTitle = isEnc3 ? '免费建造 1 座 3 格标准围栏' : '免费建造 1 座 2 格标准围栏';
      mainBodyHTML = `
        <div class="fb-main-row">
          <div class="fb-info-col">
            <div class="fb-title">${encTitle}</div>
            <div class="fb-sub">点击或拖动蓝图调位 · <code>R</code> 键 / 右键旋转 60° · 立即领取覆盖格版图奖励</div>
          </div>
          ${head.allowSkip !== false ? `
            <button type="button" id="btn-fb-skip" class="brass-btn fb-skip-btn">
              ${svgIcon('coin', 'ico-gold', 13)} <span>${skipLabel}</span>
            </button>
          ` : ''}
        </div>
      `;
    }

    banner.innerHTML = `
      <div class="fb-meta-row">
        ${stepChipHTML}
        <span class="fb-source-pill">${svgIcon('build', 'ico-violet', 11)} ${sourceLabel}</span>
        ${actorChipHTML}
        <span class="fb-free-pill">${svgIcon('coin', 'ico-emerald', 10)} 0 金币</span>
      </div>
      ${mainBodyHTML}
    `;
    banner.classList.remove('hidden');

    const retBtn = document.getElementById('btn-fb-return-zoo');
    if (retBtn) {
      retBtn.addEventListener('click', () => {
        this.stageMode = 'zoo';
        this.viewingPlayerId = targetPlayer.id;
        this.mapRenderer.setViewingPlayer(targetPlayer.id);
        this._syncStageVisibility();
        this._updateMapBuildPreview();
        this.onStateUpdated(this.engine.state);
      });
    }

    banner.querySelectorAll('.fb-type-card:not(:disabled)').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextType = btn.dataset.fbType;
        if (!nextType || fb.buildingType === nextType) return;
        fb.buildingType = nextType;
        fb.shapeVariant = 0;
        fb.rotation = 0;
        fb.errorMsg = '';
        // 优先沿用当前合法锚点，不合法则自动吸附高价值合法位
        const curOk = fb.stagedAnchorKey && this.engine.validateBuild(targetPlayer, nextType, fb.stagedAnchorKey, 0, 0, 5, { isFree: true }).ok;
        if (!curOk) {
          const init = this._findInitialFreeBuildAnchor(targetPlayer, nextType);
          if (init) {
            fb.stagedAnchorKey = init.key;
            fb.rotation = init.rotation;
          }
        }
        this._updateMapBuildPreview();
        this._renderFreeBuildBanner(this.engine.state, this.engine.getActivePlayer(), this._syncDecisionBatch(this.engine.state));
        this._renderMapBuildPopover();
      });
    });

    const skipBtn = document.getElementById('btn-fb-skip');
    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        this.pendingFreeBuild = null;
        this.mapRenderer.setBuildPreview(null);
        this.engine.resolvePendingDecision(head.id, { skipped: true });
      });
    }
  }

  confirmStagedFreeBuild() {
    const state = this.engine.state;
    const fb = this.pendingFreeBuild;
    if (!state || state.gameOver || !fb || !fb.stagedAnchorKey) return;
    const targetPlayer = this.engine.getPlayer(fb.playerId);
    if (!targetPlayer || targetPlayer.isAI) return;
    const check = this.engine.validateBuild(targetPlayer, fb.buildingType, fb.stagedAnchorKey, fb.shapeVariant, fb.rotation, 5, { isFree: true });
    if (!check.ok) {
      fb.errorMsg = check.reason || '当前位置无法建造';
      this._renderMapBuildPopover();
      return;
    }
    const res = this.engine.resolvePendingDecision(fb.decisionId, {
      buildingType: fb.buildingType,
      anchorKey: fb.stagedAnchorKey,
      shapeVariant: fb.shapeVariant || 0,
      rotation: fb.rotation || 0,
      skipped: false
    });
    if (res && res.ok === false) {
      fb.errorMsg = res.reason || '当前位置无法建造';
      this._renderMapBuildPopover();
    }
  }

  _renderHexFootprintSVG(buildingType, shapeVariant = 0) {
    const shapes = this.engine.getPack().buildingShapes;
    const variants = shapes[buildingType] || [[[0, 0]]];
    const shape = variants[shapeVariant % variants.length];
    const R = 10;
    const sqrt3 = Math.sqrt(3);
    const centers = shape.map(([q, r]) => ({
      x: 1.5 * R * q,
      y: sqrt3 * R * (r + q / 2)
    }));

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const pt of centers) {
      minX = Math.min(minX, pt.x - R);
      maxX = Math.max(maxX, pt.x + R);
      minY = Math.min(minY, pt.y - R * 0.92);
      maxY = Math.max(maxY, pt.y + R * 0.92);
    }
    const pad = 4;
    const vbX = (minX - pad).toFixed(1);
    const vbY = (minY - pad).toFixed(1);
    const vbW = (maxX - minX + pad * 2).toFixed(1);
    const vbH = (maxY - minY + pad * 2).toFixed(1);

    const toneMap = {
      kiosk:          { fill: 'rgba(217, 119, 6, 0.42)',  stroke: '#fbbf24' },
      pavilion:       { fill: 'rgba(34, 197, 94, 0.38)',  stroke: '#4ade80' },
      petting_zoo:    { fill: 'rgba(236, 72, 153, 0.34)', stroke: '#f9a8d4' },
      aviary:         { fill: 'rgba(56, 189, 248, 0.36)', stroke: '#7dd3fc' },
      reptile_house:  { fill: 'rgba(20, 184, 166, 0.38)', stroke: '#5eead4' },
      aquarium_small: { fill: 'rgba(14, 165, 233, 0.44)', stroke: '#38bdf8' },
      aquarium_dome:  { fill: 'rgba(2, 132, 199, 0.48)',  stroke: '#7dd3fc' }
    };
    const tone = toneMap[buildingType] || { fill: 'rgba(207, 168, 97, 0.34)', stroke: '#ebd08f' };

    const polys = centers.map(pt => {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i;
        pts.push(`${(pt.x + (R - 0.8) * Math.cos(ang)).toFixed(1)},${(pt.y + (R - 0.8) * Math.sin(ang)).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" fill="${tone.fill}" stroke="${tone.stroke}" stroke-width="1.6" stroke-linejoin="round"/>`;
    }).join('');

    return `<svg class="bld-hex-svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" aria-hidden="true">${polys}</svg>`;
  }

  _getEligibleBuildTypes(player, remStr, builtTypes = []) {
    const upgraded = this.engine.isActionUpgraded(player, 'build');
    const catalog = this.engine.getPack().buildingCatalog;
    return catalog.filter(b => {
      const cost = this.engine.getBuildCost(player, b.size);
      const lockedLvl2 = b.reqLvl2 && !upgraded;
      const alreadyBuiltUnique = ['petting_zoo', 'aviary', 'reptile_house', 'aquarium_small', 'aquarium_dome'].includes(b.type) &&
        player.buildings.some(x => x.type === b.type);
      const builtThisTurn = builtTypes.includes(b.type);
      return !lockedLvl2 && !alreadyBuiltUnique && !builtThisTurn && b.size <= remStr && player.coins >= cost;
    });
  }

  _updateMapBuildPreview() {
    if (this.pendingFreeBuild) {
      const fb = this.pendingFreeBuild;
      if (this.stageMode !== 'zoo' || this.viewingPlayerId !== fb.playerId) {
        this.mapRenderer.setBuildPreview(null);
        return;
      }
      this.mapRenderer.setBuildPreview({
        buildingType: fb.buildingType,
        shapeVariant: fb.shapeVariant || 0,
        rotation: fb.rotation || 0,
        maxStrength: 5,
        stagedAnchorKey: fb.stagedAnchorKey || null,
        isFree: true
      });
      return;
    }
    if (!this.activeAction || this.activeAction.id !== 'build') {
      this.mapRenderer.setBuildPreview(null);
      return;
    }
    const player = this.engine.getActivePlayer();
    const totalStr = this.engine.getActionStrength(player, 'build', this.activeAction.xBoost);
    const remStr = totalStr - (this.activeAction.usedStrengthThisTurn || 0);
    this.mapRenderer.setBuildPreview({
      buildingType: this.activeAction.buildingType,
      shapeVariant: this.activeAction.shapeVariant,
      rotation: this.activeAction.rotation,
      maxStrength: remStr,
      stagedAnchorKey: this.activeAction.stagedAnchorKey || null,
      isFree: false
    });
  }

  handleBuildStageChange(anchorKey) {
    const state = this.engine.state;
    if (!state || state.gameOver) return;
    if (this.pendingFreeBuild) {
      const fb = this.pendingFreeBuild;
      const fbPlayer = this.engine.getPlayer(fb.playerId);
      if (!fbPlayer || fbPlayer.isAI || this.stageMode !== 'zoo' || this.viewingPlayerId !== fb.playerId) return;
      const nextKey = anchorKey || null;
      fb.stagedAnchorKey = nextKey;
      fb.errorMsg = '';
      this._updateMapBuildPreview();
      this._renderMapBuildPopover();
      return;
    }
    const player = this.engine.getActivePlayer();
    if (player.isAI || !this.activeAction || this.activeAction.id !== 'build') return;

    const nextKey = anchorKey || null;
    const changed = this.activeAction.stagedAnchorKey !== nextKey;
    this.activeAction.stagedAnchorKey = nextKey;
    if (nextKey) {
      // 蓝图一落上地图，立即收起建造菜单，释放完整 2.5D 地图视野
      this.activeAction.buildMenuOpen = false;
    }
    if (changed || nextKey) {
      this._updateMapBuildPreview();
      this._renderActionDrawer(state, player);
      this._renderMapBuildPopover();
    }
  }

  rotateBuildPreview() {
    if (this.pendingFreeBuild) {
      const fb = this.pendingFreeBuild;
      if (this.stageMode !== 'zoo' || this.viewingPlayerId !== fb.playerId) return;
      fb.rotation = (fb.rotation + 1) % 6;
      fb.errorMsg = '';
      this._updateMapBuildPreview();
      this._renderMapBuildPopover();
      return;
    }
    if (!this.activeAction || this.activeAction.id !== 'build') return;
    this.activeAction.rotation = (this.activeAction.rotation + 1) % 6;
    this._updateMapBuildPreview();
    if (this.engine.state) {
      this._renderMapBuildPopover();
      if (this.activeAction.buildMenuOpen) {
        this._renderActionDrawer(this.engine.state, this.engine.getActivePlayer());
      }
    }
  }

  cycleBuildVariant() {
    if (!this.activeAction || this.activeAction.id !== 'build') return;
    const shapes = this.engine.getPack().buildingShapes;
    const variants = shapes[this.activeAction.buildingType] || [[[0, 0]]];
    this.activeAction.shapeVariant = (this.activeAction.shapeVariant + 1) % variants.length;
    this._updateMapBuildPreview();
    if (this.engine.state) {
      this._renderMapBuildPopover();
      if (this.activeAction.buildMenuOpen) {
        this._renderActionDrawer(this.engine.state, this.engine.getActivePlayer());
      }
    }
  }

  // 地图原位浮动建造确认条 (#map-build-popover — 同时服务常规建造与原生 2.5D 免费建造)
  _renderMapBuildPopover() {
    const pop = document.getElementById('map-build-popover');
    if (!pop) return;
    const state = this.engine.state;
    const fb = this.pendingFreeBuild;
    const head = state && Array.isArray(state.pendingQueue) ? state.pendingQueue[0] : null;
    const isFreeMode = Boolean(
      state &&
      fb &&
      head &&
      head.type === 'free_map_build' &&
      head.id === fb.decisionId &&
      fb.stagedAnchorKey &&
      this.stageMode === 'zoo' &&
      this.viewingPlayerId === fb.playerId &&
      !this._isExternalDraggingBuild
    );

    if (isFreeMode) {
      const targetPlayer = this.engine.getPlayer(fb.playerId);
      if (!targetPlayer || targetPlayer.isAI) {
        pop.classList.add('hidden');
        return;
      }
      const check = this.engine.validateBuild(
        targetPlayer,
        fb.buildingType,
        fb.stagedAnchorKey,
        fb.shapeVariant || 0,
        fb.rotation || 0,
        5,
        { isFree: true }
      );
      const pack = this.engine.getPack();
      const curCat = pack.buildingCatalog.find(b => b.type === fb.buildingType);
      const canRotate = (curCat ? curCat.size : 1) > 1;
      const bonusStripHTML = this._renderPopoverBonusChips(targetPlayer, fb.buildingType, check);
      const errTxt = !check.ok ? check.reason : fb.errorMsg;

      pop.classList.add('is-free-mode');
      pop.innerHTML = `
        <div class="pop-header">
          <span class="title-with-ico pop-title">
            ${tagIcon(fb.buildingType, 'ico-gold', 13)} ${curCat ? curCat.name : '建筑'}
            <span class="pop-free-tag">免费</span>
          </span>
          ${check.ok && !fb.errorMsg
            ? `<span class="pop-status ok">${svgIcon('check', 'ico-emerald', 11)} 可落位 · 拖动微调</span>`
            : `<span class="pop-status err">${svgIcon('warn', 'ico-rose', 11)} ${formatGameText(errTxt || '无法建造', 'dark', 10)}</span>`}
        </div>
        ${bonusStripHTML}
        <div class="pop-actions">
          <button type="button" id="btn-pop-confirm" class="brass-btn gold-cta pop-btn" ${check.ok ? '' : 'disabled'}>
            ${svgIcon('check', 'ico-ivory', 14)} 确认免费建造 (0${svgIcon('ark_currency', 'inline-ico ico-ivory', 10)})
          </button>
          ${canRotate ? `
            <button type="button" id="btn-pop-rotate" class="brass-btn pop-btn" title="旋转 60° (R)">
              ${svgIcon('rotate', 'ico-gold', 14)} 旋转 60°
            </button>
          ` : ''}
        </div>
      `;
      pop.classList.remove('hidden');

      document.getElementById('btn-pop-confirm').addEventListener('click', () => this.confirmStagedFreeBuild());
      const btnRot = document.getElementById('btn-pop-rotate');
      if (btnRot) btnRot.addEventListener('click', () => this.rotateBuildPreview());

      const rect = this.mapRenderer.getStagedBlueprintAnchorScreen ? this.mapRenderer.getStagedBlueprintAnchorScreen() : null;
      this._positionMapBuildPopover(rect);
      return;
    }

    pop.classList.remove('is-free-mode');
    const player = state ? this.engine.getActivePlayer() : null;
    const act = this.activeAction;

    if (!state || !player || player.isAI || !act || act.id !== 'build' || !act.stagedAnchorKey || this._isExternalDraggingBuild) {
      pop.classList.add('hidden');
      return;
    }

    const totalStr = this.engine.getActionStrength(player, 'build', act.xBoost);
    const remStr = totalStr - (act.usedStrengthThisTurn || 0);
    const builtTypes = act.builtTypesThisTurn || [];
    const dupType = builtTypes.includes(act.buildingType);
    const check = dupType
      ? { ok: false, reason: '建造 II 同一次行动不可建造两座相同类型的建筑' }
      : this.engine.validateBuild(player, act.buildingType, act.stagedAnchorKey, act.shapeVariant, act.rotation, remStr);

    const pack = this.engine.getPack();
    const curCat = pack.buildingCatalog.find(b => b.type === act.buildingType);
    const curCost = curCat ? this.engine.getBuildCost(player, curCat.size) : 0;
    const canRotate = (curCat ? curCat.size : 1) > 1;
    const bonusStripHTML = this._renderPopoverBonusChips(player, act.buildingType, check);

    pop.innerHTML = `
      <div class="pop-header">
        <span class="title-with-ico pop-title">${tagIcon(act.buildingType, 'ico-gold', 13)} ${curCat ? curCat.name : '建筑'}</span>
        ${check.ok
          ? `<span class="pop-status ok">${svgIcon('check', 'ico-emerald', 11)} 可建造 · 拖动微调</span>`
          : `<span class="pop-status err">${svgIcon('warn', 'ico-rose', 11)} ${formatGameText(check.reason, 'dark', 10)}</span>`}
      </div>
      ${bonusStripHTML}
      <div class="pop-actions">
        <button type="button" id="btn-pop-confirm" class="brass-btn gold-cta pop-btn" ${check.ok ? '' : 'disabled'}>
          ${svgIcon('check', 'ico-ivory', 14)} 确认建造 (-${curCost}${svgIcon('ark_currency', 'inline-ico ico-ivory', 10)})
        </button>
        ${canRotate ? `
          <button type="button" id="btn-pop-rotate" class="brass-btn pop-btn" title="旋转 60° (R)">
            ${svgIcon('rotate', 'ico-gold', 14)} 旋转
          </button>
        ` : ''}
        <button type="button" id="btn-pop-cancel" class="brass-btn crimson pop-btn" title="取消当前落位并返回建造菜单">
          ${svgIcon('close', 'ico-ivory', 13)} 取消
        </button>
      </div>
    `;

    pop.classList.remove('hidden');

    document.getElementById('btn-pop-confirm').addEventListener('click', () => this.confirmStagedBuild());
    const btnRot = document.getElementById('btn-pop-rotate');
    if (btnRot) btnRot.addEventListener('click', () => this.rotateBuildPreview());
    document.getElementById('btn-pop-cancel').addEventListener('click', () => this.cancelStagedBlueprint());

    const rect = this.mapRenderer.getStagedBlueprintAnchorScreen ? this.mapRenderer.getStagedBlueprintAnchorScreen() : null;
    this._positionMapBuildPopover(rect);
  }

  _positionMapBuildPopover(rect) {
    const pop = document.getElementById('map-build-popover');
    if (!pop || pop.classList.contains('hidden')) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pw = pop.offsetWidth || 320;
    const ph = pop.offsetHeight || 78;

    let bottomGuard = 160;
    if (this.pendingFreeBuild) {
      const fbEl = document.getElementById('free-build-banner');
      const fbH = (fbEl && !fbEl.classList.contains('hidden')) ? fbEl.offsetHeight : 88;
      bottomGuard = Math.max(220, 196 + fbH);
    }

    let left = Math.round((vw - pw) / 2);
    let top = Math.round(vh - ph - Math.max(176, bottomGuard));

    if (rect && (typeof rect.clientX === 'number' || typeof rect.cx === 'number')) {
      const anchorX = typeof rect.clientX === 'number' ? rect.clientX : rect.cx;
      const anchorTop = typeof rect.clientTopY === 'number' ? rect.clientTopY : (rect.topY ?? rect.cy);
      const anchorBottom = typeof rect.clientBottomY === 'number' ? rect.clientBottomY : (rect.bottomY ?? rect.cy);

      left = Math.round(anchorX - pw / 2);
      // 优先紧贴蓝图正下方，若下方会撞到底部行动坞/免费建造横幅则自动翻转到蓝图正上方
      const belowY = Math.round(anchorBottom + 14);
      const aboveY = Math.round(anchorTop - ph - 14);
      if (belowY + ph <= vh - bottomGuard) {
        top = belowY;
      } else if (aboveY >= 72) {
        top = aboveY;
      } else {
        top = Math.max(72, Math.min(vh - ph - bottomGuard, belowY));
      }
    }

    left = Math.max(12, Math.min(vw - pw - 12, left));
    top = Math.max(66, Math.min(vh - ph - 12, top));

    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  _renderActionDrawer(state, player) {
    const drawer = document.getElementById('action-drawer');
    if (this.pendingFreeBuild || !this.activeAction || player.isAI) {
      drawer.classList.add('hidden');
      return;
    }
    // 建造模式下蓝图已放上地图且菜单已收起时，自动隐藏底部抽屉还空间给地图
    if (this.activeAction.id === 'build' && this.activeAction.stagedAnchorKey && !this.activeAction.buildMenuOpen) {
      drawer.classList.add('hidden');
      return;
    }
    // 协会模式打开议事厅面板时，所有指挥操作已统一收敛进 #association-view，不再弹出重复底部抽屉
    if (this.activeAction.id === 'association' && this.stageMode === 'association') {
      drawer.classList.add('hidden');
      return;
    }
    drawer.classList.remove('hidden');

    const act = this.activeAction;
    const pack = this.engine.getPack();
    const def = pack.actionDefs[act.id] || { name: act.id, lvl1Desc: '', lvl2Desc: '' };
    const upgraded = this.engine.isActionUpgraded(player, act.id);
    const baseStr = this.engine.getActionStrength(player, act.id, 0);
    const totalStr = baseStr + act.xBoost;
    const tok = (player.actionTokens && player.actionTokens[act.id]) || {};
    const actArtPath = upgraded ? def.lvl2Art : def.lvl1Art;
    const actArtUrl = actArtPath ? resolveArtUrl(actArtPath) : '';
    const chain = state.multiplierChain;
    const inChain = Boolean(chain && chain.playerId === player.id && chain.actionId === act.id);
    const bChain = state.bonusActionChain;
    const inHypnosis = Boolean(bChain && bChain.playerId === player.id && bChain.kind === 'hypnosis' && bChain.actionId === act.id);
    const inExtra = Boolean(bChain && bChain.playerId === player.id && bChain.kind === 'extra_action');
    const lowStrBlocked = totalStr < 1;

    const statusTagsHTML = [
      inChain ? `<span class="drawer-token-chip is-mult">${svgIcon('multiplier', '', 11)} 双重第 2 次 (锁强 ${chain.lockedStrength})</span>` : '',
      inHypnosis ? `<span class="drawer-token-chip is-hypnosis">${svgIcon('hypnosis', '', 11)} 催眠借用 (基础 ${bChain.lockedStrength})</span>` : '',
      inExtra ? `<span class="drawer-token-chip is-extra">${svgIcon('bolt', '', 11)} 果敢额外行动</span>` : '',
      !inChain && tok.multiplier ? `<span class="drawer-token-chip is-mult">${svgIcon('multiplier', '', 11)} 双重 ×2</span>` : '',
      tok.constriction ? `<span class="drawer-token-chip is-constrict">${svgIcon('constriction', '', 11)} 缠绕 -2</span>` : '',
      tok.venom ? `<span class="drawer-token-chip is-venom">${svgIcon('venom', '', 11)} 毒液</span>` : ''
    ].filter(Boolean).join('');

    const topBar = `
      <div class="drawer-top">
        <div class="drawer-title">
          ${actArtUrl ? `
            <span class="drawer-act-thumb ${upgraded ? 'is-l2' : 'is-l1'}">
              <img src="${actArtUrl}" alt="${def.name}" draggable="false" />
              <span class="drawer-act-lvl">${upgraded ? 'II' : 'I'}</span>
            </span>
          ` : ''}
          <span class="title-with-ico">${svgIcon(act.id, 'ico-gold', 16)} 【${def.name} ${upgraded ? 'II 级' : 'I 级'}】</span>
          <span class="brass-pill ${lowStrBlocked ? 'is-low-str' : ''}">有效强度 ${totalStr} ${act.xBoost > 0 ? `(基础 ${baseStr} + X ${act.xBoost})` : `(基础 ${baseStr})`}</span>
          ${statusTagsHTML}
          <div class="xboost-ctrl">
            ${svgIcon('xtoken', 'ico-violet', 12)}
            <span>增强：</span>
            <button id="btn-x-minus" class="mini-btn" ${act.xBoost <= 0 || act.builtCountThisTurn > 0 ? 'disabled' : ''}>−</button>
            <strong>${act.xBoost}</strong>
            <button id="btn-x-plus" class="mini-btn" ${act.xBoost >= player.xTokens ? 'disabled' : ''}>+</button>
          </div>
        </div>
        <div style="display:flex;gap:6px;">
          ${inChain ? `
            <button id="btn-drawer-skip-chain" class="brass-btn" title="放弃双重行动第 2 次执行，立即滑回 1 号位并结束回合">
              ${svgIcon('multiplier', 'ico-gold', 13)} 跳过第 2 次并结束回合
            </button>
          ` : (inHypnosis || inExtra) ? `
            <button id="btn-drawer-skip-bonus" class="brass-btn" title="${inHypnosis ? '放弃本次催眠借用行动' : '放弃本次果敢额外行动'}">
              ${svgIcon(inHypnosis ? 'hypnosis' : 'bolt', inHypnosis ? 'ico-violet' : 'ico-emerald', 13)} ${inHypnosis ? '跳过催眠行动' : '跳过额外行动'}
            </button>
          ` : (act.builtCountThisTurn === 0 ? `
            <button id="btn-take-xtoken" class="brass-btn" title="不执行卡牌效果，直接将此卡移至 1 号槽位并获得 +1 X 增强标记（同时解除缠绕/毒液）">
              ${svgIcon('xtoken', 'ico-violet', 13)} 移回 1 号位换取 +1 X
            </button>
          ` : '')}
          <button id="btn-cancel-act" class="brass-btn ${act.builtCountThisTurn > 0 ? 'active touch-btn' : 'crimson'}">
            ${act.builtCountThisTurn > 0
              ? `${svgIcon('check', 'ico-emerald', 13)} 结束建造回合`
              : `${svgIcon('close', 'ico-ivory', 12)} 取消`}
          </button>
        </div>
      </div>
    `;

    const lowStrWarnHTML = lowStrBlocked
      ? `<div class="drawer-constrict-warn">
           ${svgIcon('constriction', 'ico-gold', 13)}
           <span>该行动受【缠绕 (-2 强度)】影响，当前有效强度不足 1：请点击上方 <strong>+</strong> 使用 X 标记补足至 ≥ 1，或点击「移回 1 号位换取 +1 X」解除缠绕！</span>
         </div>`
      : '';

    let bodyHTML = '';

    // 1. CARDS 抽屉
    if (act.id === 'cards') {
      const clamped = Math.max(1, Math.min(5, totalStr));
      const tbl = upgraded ? CARDS_TABLE_L2[clamped] : CARDS_TABLE_L1[clamped];
      const discardCount = tbl.discardExisting > 0 ? tbl.discardExisting : Math.max(0, tbl.draw - tbl.keep);
      const drawBtnText = upgraded
        ? `抓 ${tbl.draw} 张（可从声望内收藏夹自选 + 牌库补足${tbl.draw > tbl.keep ? `，随后从手牌弃 ${tbl.draw - tbl.keep} 张` : ''} · 推进休息 2 格）`
        : discardCount > 0
          ? `从牌库抽 ${tbl.draw} 张入手，随后从全部手牌选弃 ${discardCount} 张 · 推进休息 2 格`
          : `从牌库抓牌（抽 ${tbl.draw} 张，全部保留 · 推进休息 2 格）`;

      bodyHTML = `
        ${lowStrWarnHTML}
        <div class="drawer-options">
          <button id="btn-exec-draw" class="brass-btn gold-cta" ${lowStrBlocked ? 'disabled' : ''}>
            ${svgIcon('cards', 'ico-ivory', 14)}
            <span>${drawBtnText}</span>
          </button>
          ${!lowStrBlocked && tbl.canSnap ? `
            <button id="btn-toggle-snap" class="brass-btn ${act.mode === 'snap' ? 'active' : ''}">
              ${svgIcon('river', 'ico-gold', 14)}
              <span>直接拿取(Snap)展示区任意 1 张牌（无视声望）${act.mode === 'snap' ? '（点击顶部绿框展示卡）' : ''}</span>
            </button>
          ` : (!lowStrBlocked ? `<span style="font-size:11.5px;color:var(--text-muted)">（强度达到 ${upgraded ? 3 : 5} 时解锁直接拿取展示区卡牌）</span>` : '')}
        </div>
      `;
    }

    // 2. BUILD 抽屉 (精简可视化六边形占地卡片，轻点或直接拖上地图自动收起菜单并在地图上原位确认)
    else if (act.id === 'build') {
      const remStr = totalStr - (act.usedStrengthThisTurn || 0);
      const builtTypes = act.builtTypesThisTurn || [];
      const cardsHTML = pack.buildingCatalog.map(b => {
        const cost = this.engine.getBuildCost(player, b.size);
        const lockedLvl2 = b.reqLvl2 && !upgraded;
        const alreadyBuilt = ['petting_zoo', 'aviary', 'reptile_house', 'aquarium_small', 'aquarium_dome'].includes(b.type) &&
          player.buildings.some(x => x.type === b.type);
        const builtThisTurn = builtTypes.includes(b.type);
        const disabled = lockedLvl2 || alreadyBuilt || builtThisTurn || b.size > remStr || player.coins < cost;
        const sel = act.buildingType === b.type && !builtThisTurn ? 'selected' : '';
        return `
          <button
            type="button"
            class="bld-card-tile ${sel} ${builtThisTurn ? 'built-this-turn' : ''}"
            data-btype="${b.type}"
            ${disabled ? 'disabled' : ''}
            title="${builtThisTurn ? '建造 II 同一次行动不可重复建造相同类型建筑' : stripEmojisPlain(b.desc)}"
          >
            <div class="bld-card-shape">${this._renderHexFootprintSVG(b.type, 0)}</div>
            <div class="bld-card-name">${b.name.replace(/^[0-9]格/, '')}</div>
            <div class="bld-card-meta">
              <span>${b.size}格</span>
              <span class="bld-cost-tag">${cost}${svgIcon('ark_currency', 'inline-ico ico-gold', 9)}</span>
            </div>
            ${builtThisTurn ? `<span class="bld-built-ribbon">本回合已建</span>` : ''}
            ${lockedLvl2 ? `<span class="bld-lock-badge">${svgIcon('lock', 'ico-rose', 10)} II</span>` : ''}
          </button>
        `;
      }).join('');

      bodyHTML = `
        ${lowStrWarnHTML}
        <div class="bld-cards-grid">${cardsHTML}</div>
        <div class="bld-menu-hint">
          ${svgIcon('build', 'ico-gold', 12)}
          <span>轻点或直接<strong>按住拖到地图</strong>放置蓝图（落位后菜单自动收起，可在地图上拖动微调并确认）${upgraded ? ` · 建造 II 剩余强度 ${remStr}` : ''}</span>
        </div>
      `;
    }

    // 3. ANIMALS 抽屉 (双动物聚焦切换 + 围栏按钮组与 2.5D 地图双向同步)
    else if (act.id === 'animals') {
      const maxAni = totalStr >= 5 ? 2 : totalStr >= 2 ? 1 : 0;
      const canAutoReachTwo = (baseStr + player.xTokens) >= 2;
      const selList = act.selectedPlays || [];
      const fIdx = selList.length > 0 ? Math.max(0, Math.min(act.focusedPlayIndex || 0, selList.length - 1)) : 0;
      act.focusedPlayIndex = fIdx;
      const totalSelectedCost = selList.reduce((sum, p) => {
        const c = p.fromDisplayIndex !== null && p.fromDisplayIndex !== undefined
          ? state.display[p.fromDisplayIndex]
          : player.hand.find(x => x.id === p.cardId);
        return sum + (c ? this.engine.getAnimalCost(player, c, p.fromDisplayIndex ?? null) : 0);
      }, 0);
      const hintBannerHTML = act.selectHint
        ? `<div class="ani-select-hint" style="margin-top:6px;display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:6px;background:rgba(127,29,29,0.45);border:1px solid rgba(252,165,165,0.58);color:#fecaca;font-size:11.5px;font-weight:700;">
             ${svgIcon('warn', 'ico-rose', 12)}
             <span>${formatGameText(act.selectHint, 'dark', 11)}</span>
           </div>`
        : '';

      const stagedRowsHTML = selList.length > 0
        ? `<div class="staged-ani-list">
            ${selList.map((p, pIdx) => {
              const c = (p.fromDisplayIndex !== null && p.fromDisplayIndex !== undefined)
                ? state.display[p.fromDisplayIndex]
                : player.hand.find(x => x.id === p.cardId);
              if (!c) return '';
              const cost = this.engine.getAnimalCost(player, c, p.fromDisplayIndex ?? null);
              const otherPlays = selList.filter((_, i) => i !== pIdx);
              const availEncs = this._getAvailableEnclosuresAfterPlays(player, c, p.fromDisplayIndex ?? null, otherPlays);
              const encBtnsHTML = availEncs.map(enc => {
                const lbl = this._describeEnclosureChoiceLabel(player, c, enc);
                const isAct = enc.id === p.enclosureId;
                return `
                  <button type="button" class="btn-enc-choice ${isAct ? 'is-active' : ''}" data-play-idx="${pIdx}" data-enc-id="${enc.id}" title="点击将「${c.name}」安置于 ${lbl.main}">
                    <strong>${isAct ? `${svgIcon('check', 'inline-ico ico-gold', 10)} ` : ''}${lbl.main}</strong>
                    ${lbl.meta ? `<small>${lbl.meta}</small>` : ''}
                  </button>
                `;
              }).join('');
              return `
                <div class="staged-ani-card-row ${pIdx === fIdx ? 'is-focused' : ''}" data-play-idx="${pIdx}">
                  <div class="staged-ani-head">
                    <span class="staged-ani-name">${svgIcon('animals', 'ico-gold', 12)} <strong>${c.name}</strong></span>
                    <span class="staged-ani-cost">-${cost}${svgIcon('ark_currency', 'inline-ico ico-gold', 10)}</span>
                    ${p.fromDisplayIndex !== null && p.fromDisplayIndex !== undefined ? `<span class="staged-ani-src">收藏夹#${p.fromDisplayIndex + 1}</span>` : ''}
                    ${selList.length > 1 ? `<span class="staged-focus-tag">${pIdx === fIdx ? '当前地图聚焦' : '点击切焦点'}</span>` : ''}
                    <div class="staged-ani-tools">
                      <button type="button" class="btn-staged-inspect" data-play-idx="${pIdx}" title="查看「${c.name}」完整卡面">详情</button>
                      <button type="button" class="ani-pill-remove" data-remove-card-id="${p.cardId}" title="取消选择「${c.name}」">×</button>
                    </div>
                  </div>
                  <div class="ani-enc-pill-group">
                    <span class="enc-group-label">入驻围栏（点击按钮或地图高亮围栏切换）：</span>
                    ${encBtnsHTML || '<span class="enc-empty-warn">暂无可用围栏</span>'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>`
        : '';

      const topGuideHTML = maxAni === 0
        ? (canAutoReachTwo
            ? `<span class="title-with-ico" style="color:var(--brass-bright);">${svgIcon('xtoken', 'ico-violet', 13)} 当前基础强度为 <strong>${baseStr}</strong>（需 ≥ 2）：直接点击右下<strong>绿色高亮手牌</strong>${upgraded ? '（或顶部展示区动物）' : ''}将自动补足 +X 增强并进入选围栏！</span>`
            : `<span class="title-with-ico" style="color:#fca5a5;">${svgIcon('warn', 'ico-rose', 13)} 动物卡当前基础强度不足 2 且 X 标记不足，请点击上方「移回 1 号位换取 +1 X」。</span>`)
        : `<div class="staged-guide-line">
             <span class="title-with-ico">${svgIcon('animals', 'ico-gold', 13)} 当前强度最多引进 <strong>${maxAni}</strong> 只动物（已选 <strong>${selList.length}/${maxAni}</strong>${selList.length > 0 ? ` · 共 ${totalSelectedCost}${svgIcon('ark_currency', 'inline-ico ico-gold', 10)}` : ''}）：点击右下<strong>绿色高亮手牌</strong>${upgraded ? '或顶部收藏夹动物' : ''}增删物种，点击下方围栏按钮或地图高亮围栏切换落位。</span>
           </div>`;

      bodyHTML = `
        <div class="drawer-options" style="justify-content:space-between;align-items:flex-start;">
          <div style="font-size:12px;flex:1;min-width:0;">
            ${topGuideHTML}
            ${stagedRowsHTML}
            ${hintBannerHTML}
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            ${selList.length > 0 ? `<button id="btn-clear-ani" class="brass-btn">重选</button>` : ''}
            <button id="btn-confirm-ani" class="brass-btn gold-cta" ${selList.length === 0 ? 'disabled' : ''}>
              ${svgIcon('animals', 'ico-ivory', 14)} 确认引进 (${selList.length} 只)
            </button>
          </div>
        </div>
      `;
    }

    // 4. ASSOCIATION 抽屉
    else if (act.id === 'association') {
      const dInfo = this._getDonationInfoSafe(state);
      const dCost = dInfo.cost;
      const donateDrawerDesc = dInfo.isOverflow
        ? `（${dCost} ${svgIcon('coin', 'inline-ico ico-gold', 11)} 溢出仅换 +1 保护）`
        : `（${dCost} ${svgIcon('coin', 'inline-ico ico-gold', 11)} 换 +1 保护与版图奖励）`;
      bodyHTML = `
        <div class="drawer-options" style="justify-content:space-between;">
          <span class="title-with-ico" style="font-size:12px;color:var(--emerald-bright);">
            ${svgIcon('worker', 'ico-emerald', 14)}
            <span>可用协会员工：<strong>${player.availableWorkers} / ${player.totalWorkers}</strong> · 请在上方【国际动物园协会版图】点击要执行的任务（强度 ≤ <strong>${totalStr}</strong>）</span>
          </span>
          ${upgraded ? `
            <span class="title-with-ico" style="font-size:11px;color:var(--brass-bright);">
              ${svgIcon('conservation', 'ico-emerald', 12)}
              <span>协会 II：任务完成后可弹出捐款选择${donateDrawerDesc}</span>
            </span>
          ` : ''}
        </div>
      `;
    }

    // 5. SPONSORS 抽屉
    else if (act.id === 'sponsors') {
      const safeStr = Math.max(0, totalStr);
      const breakCoins = upgraded ? safeStr * 2 : safeStr;
      bodyHTML = `
        ${lowStrWarnHTML}
        <div class="drawer-options">
          <button id="btn-sponsor-break" class="brass-btn gold-cta" ${lowStrBlocked ? 'disabled' : ''}>
            ${svgIcon('coffee', 'ico-ivory', 14)}
            <span>筹资推进休息：推进咖啡杯 ${safeStr} 格，立即获得 +${breakCoins} 金币</span>
          </button>
          <span style="font-size:11.5px;color:var(--text-cream);">
            或者：直接点击右下手牌${upgraded ? '（或顶部展示区）' : ''}中等级 ≤ <strong>${Math.max(0, upgraded ? totalStr + 1 : totalStr)}</strong> 的<strong>蓝色赞助商卡</strong>立即打出！
          </span>
        </div>
      `;
    }

    drawer.innerHTML = `${topBar}${bodyHTML}`;

    // 绑定抽屉事件
    const btnMinus = document.getElementById('btn-x-minus');
    const btnPlus = document.getElementById('btn-x-plus');
    if (btnMinus) {
      btnMinus.addEventListener('click', () => {
        if (act.xBoost > 0) {
          act.xBoost -= 1;
          if (act.id === 'animals') {
            const newStr = this.engine.getActionStrength(player, 'animals', act.xBoost);
            const newMax = newStr >= 5 ? 2 : newStr >= 2 ? 1 : 0;
            if ((act.selectedPlays || []).length > newMax) {
              act.selectedPlays = act.selectedPlays.slice(0, newMax);
              act.focusedPlayIndex = Math.max(0, Math.min(act.focusedPlayIndex || 0, Math.max(0, act.selectedPlays.length - 1)));
              this._refreshAnimalSelectionHighlights(player);
            }
          }
          this._updateMapBuildPreview();
          this.onStateUpdated(this.engine.state);
        }
      });
    }
    if (btnPlus) {
      btnPlus.addEventListener('click', () => {
        if (act.xBoost < player.xTokens) {
          act.xBoost += 1;
          this._updateMapBuildPreview();
          this.onStateUpdated(this.engine.state);
        }
      });
    }

    const btnDrawerSkipChain = document.getElementById('btn-drawer-skip-chain');
    if (btnDrawerSkipChain) {
      btnDrawerSkipChain.addEventListener('click', () => {
        if (this.engine.skipMultiplierChain) {
          this.activeAction = null;
          this.mapRenderer.setBuildPreview(null);
          this.mapRenderer.setSelectableEnclosures([]);
          this.engine.skipMultiplierChain();
        }
      });
    }

    const btnDrawerSkipBonus = document.getElementById('btn-drawer-skip-bonus');
    if (btnDrawerSkipBonus) {
      btnDrawerSkipBonus.addEventListener('click', () => {
        if (this.engine.skipBonusActionChain) {
          this.activeAction = null;
          this.mapRenderer.setBuildPreview(null);
          this.mapRenderer.setSelectableEnclosures([]);
          this.engine.skipBonusActionChain();
        }
      });
    }

    const btnTakeX = document.getElementById('btn-take-xtoken');
    if (btnTakeX) {
      btnTakeX.addEventListener('click', () => {
        const id = act.id;
        this.activeAction = null;
        this.mapRenderer.setBuildPreview(null);
        this.engine.executeGainXToken(id);
      });
    }

    document.getElementById('btn-cancel-act').addEventListener('click', () => {
      this.cancelActiveAction();
    });

    if (act.id === 'cards') {
      document.getElementById('btn-exec-draw').addEventListener('click', () => {
        const boost = act.xBoost;
        this.activeAction = null;
        this.engine.executeCardsAction({ xBoost: boost, mode: 'draw' });
      });
      const btnSnap = document.getElementById('btn-toggle-snap');
      if (btnSnap) {
        btnSnap.addEventListener('click', () => {
          act.mode = act.mode === 'snap' ? 'draw' : 'snap';
          this.onStateUpdated(this.engine.state);
        });
      }
    } else if (act.id === 'build') {
      const remStr = totalStr - (act.usedStrengthThisTurn || 0);
      drawer.querySelectorAll('.bld-card-tile:not(:disabled)').forEach(cardEl => {
        const btype = cardEl.dataset.btype;
        const startDragOrTap = (startX, startY, isTouch) => {
          let moved = false;
          const onMove = ev => {
            const pt = isTouch ? (ev.touches && ev.touches[0]) : ev;
            if (!pt) return;
            const dist = Math.hypot(pt.clientX - startX, pt.clientY - startY);
            if (!moved && dist > 8) {
              moved = true;
              this._isExternalDraggingBuild = true;
              act.buildingType = btype;
              act.shapeVariant = 0;
              act.rotation = 0;
              act.buildMenuOpen = false;
              drawer.classList.add('hidden');
              this._renderMapBuildPopover();
              this._updateMapBuildPreview();
            }
            if (moved) {
              if (isTouch) ev.preventDefault();
              if (this.mapRenderer.moveBlueprintToClientPoint) {
                this.mapRenderer.moveBlueprintToClientPoint(pt.clientX, pt.clientY);
              }
            }
          };
          const onEnd = () => {
            window.removeEventListener(isTouch ? 'touchmove' : 'mousemove', onMove);
            window.removeEventListener(isTouch ? 'touchend' : 'mouseup', onEnd);
            if (isTouch) window.removeEventListener('touchcancel', onEnd);
            this._isExternalDraggingBuild = false;

            if (moved) {
              if (this.mapRenderer.endExternalBlueprintDrag) {
                this.mapRenderer.endExternalBlueprintDrag();
              }
              // 若拖放未落在有效草坪上，自动为其吸附一处合法初始落位
              if (!act.stagedAnchorKey) {
                const init = this._findInitialBuildAnchor(player, btype, remStr);
                if (init) {
                  act.stagedAnchorKey = init.key;
                  act.rotation = init.rotation;
                }
              }
              act.buildMenuOpen = !act.stagedAnchorKey;
              this._updateMapBuildPreview();
              this._renderActionDrawer(this.engine.state, player);
              this._renderMapBuildPopover();
            } else {
              // 轻点卡片：自动寻找合法空位落下蓝图、收起建造菜单并弹出地图原位确认条
              act.buildingType = btype;
              act.shapeVariant = 0;
              const init = this._findInitialBuildAnchor(player, btype, remStr);
              act.rotation = init ? init.rotation : 0;
              act.stagedAnchorKey = init ? init.key : null;
              act.buildMenuOpen = !act.stagedAnchorKey;
              this._updateMapBuildPreview();
              this._renderActionDrawer(this.engine.state, player);
              this._renderMapBuildPopover();
            }
          };

          window.addEventListener(isTouch ? 'touchmove' : 'mousemove', onMove, isTouch ? { passive: false } : undefined);
          window.addEventListener(isTouch ? 'touchend' : 'mouseup', onEnd);
          if (isTouch) window.addEventListener('touchcancel', onEnd);
        };

        cardEl.addEventListener('mousedown', e => {
          if (e.button !== 0) return;
          e.preventDefault();
          startDragOrTap(e.clientX, e.clientY, false);
        });
        cardEl.addEventListener('touchstart', e => {
          if (e.touches.length !== 1) return;
          e.preventDefault();
          startDragOrTap(e.touches[0].clientX, e.touches[0].clientY, true);
        }, { passive: false });
      });
    } else if (act.id === 'animals') {
      drawer.querySelectorAll('.staged-ani-card-row').forEach(row => {
        row.addEventListener('click', e => {
          if (e.target.closest('button')) return;
          const pIdx = Number(row.dataset.playIdx);
          if (Number.isInteger(pIdx) && act.selectedPlays && act.selectedPlays[pIdx]) {
            act.focusedPlayIndex = pIdx;
            this._refreshAnimalSelectionHighlights(player);
            const enc = player.buildings.find(b => b.id === act.selectedPlays[pIdx].enclosureId);
            if (enc && this.mapRenderer.focusBuildingInView) {
              this.mapRenderer.focusBuildingInView(enc);
            }
            this.onStateUpdated(this.engine.state);
          }
        });
      });
      drawer.querySelectorAll('.btn-enc-choice').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const pIdx = Number(btn.dataset.playIdx);
          const encId = btn.dataset.encId;
          const play = act.selectedPlays && act.selectedPlays[pIdx];
          if (!play) return;
          act.focusedPlayIndex = pIdx;
          play.enclosureId = encId;
          act.selectHint = '';
          this._refreshAnimalSelectionHighlights(player);
          const enc = player.buildings.find(b => b.id === encId);
          if (enc && this.mapRenderer.focusBuildingInView) {
            this.mapRenderer.focusBuildingInView(enc);
          }
          this.onStateUpdated(this.engine.state);
        });
      });
      drawer.querySelectorAll('.btn-staged-inspect').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const pIdx = Number(btn.dataset.playIdx);
          const play = act.selectedPlays && act.selectedPlays[pIdx];
          if (!play) return;
          const c = (play.fromDisplayIndex !== null && play.fromDisplayIndex !== undefined)
            ? state.display[play.fromDisplayIndex]
            : player.hand.find(x => x.id === play.cardId);
          if (c) {
            this.openCardInspector(c, play.fromDisplayIndex ?? null);
          }
        });
      });
      drawer.querySelectorAll('.ani-pill-remove').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const cid = btn.dataset.removeCardId;
          const idx = (act.selectedPlays || []).findIndex(p => p.cardId === cid);
          if (idx >= 0) {
            act.selectedPlays.splice(idx, 1);
            act.focusedPlayIndex = Math.max(0, Math.min(act.focusedPlayIndex || 0, Math.max(0, act.selectedPlays.length - 1)));
            act.selectHint = '';
            this._refreshAnimalSelectionHighlights(player);
            this.onStateUpdated(this.engine.state);
          }
        });
      });
      const btnClr = document.getElementById('btn-clear-ani');
      if (btnClr) {
        btnClr.addEventListener('click', () => {
          act.selectedPlays = [];
          act.focusedPlayIndex = 0;
          act.selectHint = '';
          this.mapRenderer.setSelectableEnclosures([]);
          this.onStateUpdated(this.engine.state);
        });
      }
      document.getElementById('btn-confirm-ani').addEventListener('click', () => {
        const plays = [...(act.selectedPlays || [])];
        const boost = act.xBoost;
        const res = this.engine.executeAnimalsAction({ xBoost: boost, plays });
        if (res && res.ok) {
          this.activeAction = null;
          this.mapRenderer.setSelectableEnclosures([]);
          this.onStateUpdated(this.engine.state);
        } else {
          act.selectHint = stripEmojisPlain((res && res.reason) || '无法完成引进动物行动');
          this.onStateUpdated(this.engine.state);
        }
      });
    } else if (act.id === 'sponsors') {
      document.getElementById('btn-sponsor-break').addEventListener('click', () => {
        const boost = act.xBoost;
        this.activeAction = null;
        this.engine.executeSponsorsAction({ xBoost: boost, mode: 'break' });
      });
    }
  }

  // ==========================================================================
  // 国际动物园协会议事厅统一指挥面板 (参照建造面板：黑曜石鎏金美学 · 先选后确认 · 外点即收)
  // ==========================================================================
  _isSameAssocTask(a, b) {
    if (!a || !b) return false;
    return a.taskType === b.taskType &&
      (a.targetId || null) === (b.targetId || null) &&
      (a.fromHandCardId || null) === (b.fromHandCardId || null) &&
      (a.tierId || null) === (b.tierId || null);
  }

  _stageOrRunAssocTask(candidate) {
    const act = this.activeAction;
    if (!act || act.id !== 'association') return;
    if (this._isSameAssocTask(act.stagedTask, candidate)) {
      this._runAssocTask(candidate);
      return;
    }
    act.stagedTask = candidate;
    act.assocError = '';
    this.onStateUpdated(this.engine.state);
  }

  _renderAssociationBoard(state, player) {
    const view = document.getElementById('association-view');
    const pack = this.engine.getPack();
    const isWiz = pack.themeId === 'wizarding';
    const terms = pack.preset.terms;
    const partnerBgMap = isWiz ? WIZ_PARTNER_HUD_BG : PARTNER_HUD_BG;
    const act = (this.activeAction && this.activeAction.id === 'association' && !player.isAI) ? this.activeAction : null;
    const isAssocMode = Boolean(act);
    const upgraded = this.engine.isActionUpgraded(player, 'association');
    const baseStr = this.engine.getActionStrength(player, 'association', 0);
    const xBoost = isAssocMode ? act.xBoost : 0;
    const str = baseStr + xBoost;

    const cardsName = (pack.actionDefs.cards && pack.actionDefs.cards.name) || '卡牌';
    const cardsUp = this.engine.isActionUpgraded(player, 'cards');
    const reqMap = { rep2: 2, partner: 3, university: 4, project: 5 };
    const usedTimes = task => player.assocTasksUsedThisBreak.filter(t => t === task).length;
    const workersNeeded = task => (usedTimes(task) >= 1 ? 2 : 1);
    const canSend = task => {
      if (!isAssocMode) return false;
      if (str < (reqMap[task] || 99)) return false;
      if (usedTimes(task) >= 2) return false;
      if (task === 'rep2' && !cardsUp && player.reputation >= 9) return false;
      return player.availableWorkers >= workersNeeded(task);
    };

    // 若已预选任务因强度调低或员工不足失效，自动清空预选
    if (act && act.stagedTask) {
      if (!canSend(act.stagedTask.taskType)) {
        act.stagedTask = null;
      }
    }
    const staged = act ? act.stagedTask : null;

    // 1. 强度 2 · 声望学术交流
    const repNeedW = workersNeeded('rep2');
    const repSelected = Boolean(staged && staged.taskType === 'rep2');
    let repPreviewHTML = '';
    if (!cardsUp && player.reputation >= 9) {
      repPreviewHTML = `<span style="color:#fca5a5;">已卡在 9 点上限（需${cardsName} II）</span>`;
    } else if (!cardsUp && player.reputation === 8) {
      repPreviewHTML = `8 ${svgIcon('arrow_right', 'inline-ico ico-gold', 10)} <strong>9</strong>（未升${cardsName} II 封顶）`;
    } else if (cardsUp && player.reputation === 14) {
      repPreviewHTML = `14 ${svgIcon('arrow_right', 'inline-ico ico-gold', 10)} <strong>15</strong>（溢出 +1 ${terms.appeal}）`;
    } else if (cardsUp && player.reputation >= 15) {
      repPreviewHTML = `<strong>15</strong> 满级（转化为 +2 ${terms.appeal}）`;
    } else {
      repPreviewHTML = `${player.reputation} ${svgIcon('arrow_right', 'inline-ico ico-gold', 10)} <strong>${player.reputation + 2}</strong>`;
    }

    const repCardHTML = `
      <button
        type="button"
        id="btn-assoc-rep2"
        class="assoc-rep-card ${repSelected ? 'is-selected' : ''}"
        ${canSend('rep2') ? '' : 'disabled'}
      >
        <div class="assoc-rep-top">
          <span class="assoc-rep-emblem">${svgIcon('reputation', 'ico-gold', 22)}</span>
          <div class="assoc-rep-title">
            <strong>+2 ${terms.reputation}</strong>
            <small>${repPreviewHTML}</small>
          </div>
        </div>
        <div class="assoc-rep-desc">解锁更远${terms.folder}槽位；5 级升级行动卡、8 级获员工，未升${cardsName} II 上限 9，满 15 溢出转${terms.appeal}</div>
        <div class="assoc-worker-chip">
          ${svgIcon('worker', 'ico-gold', 11)}
          <span>消耗 ${repNeedW} 名员工${repNeedW > 1 ? '（本轮复用）' : ''}</span>
        </div>
      </button>
    `;

    // 2. 强度 3 · 五大洲合作园（竖形纹章盾牌锦旗卡片：原版每项同时仅 1 枚在场，休息补回）
    const partnerNeedW = workersNeeded('partner');
    const needUpgFor2ndPartner = player.partners.length === 2 && !Object.values(player.actionUpgrades).some(Boolean);
    const partnersHTML = Object.values(pack.continents).map(c => {
      const owned = player.partners.includes(c.id);
      const left = state.partnerPool[c.id] || 0;
      const allExhausted = this.engine.isAllianceExhaustedForAll ? this.engine.isAllianceExhaustedForAll('partner', c.id) : false;
      const isSnatched = !owned && left <= 0 && !allExhausted;
      const takenBy = isSnatched && state.partnerTakenThisBreak ? state.partnerTakenThisBreak[c.id] : null;
      const takenShort = takenBy ? this._shortPlayerName(takenBy.name).slice(0, 3) : '';
      const disabled = !canSend('partner') || owned || left <= 0 || player.partners.length >= 4 || needUpgFor2ndPartner;
      const selected = Boolean(staged && staged.taskType === 'partner' && staged.targetId === c.id);
      const tone = partnerBgMap[c.id] || { top: '#c9881d', mid: '#8c560d', bot: '#543205' };
      const label = `${c.name}${isWiz ? '' : '合作园'}`;
      const cardTip = owned
        ? `${label}（你已缔结生效）`
        : allExhausted
          ? `${label}（全场园长均已缔结）`
          : isSnatched
            ? `${label}：本轮唯一在场名额已被【${takenBy ? takenBy.name : '对手'}】抢先缔结！下次${terms.breakName}阶段自动补回 1 枚`
            : `${label}：本轮在场 1 枚（先到先得，${terms.breakName}补满），对应${terms.animalUnit}费用永久 -3`;
      return `
        <button
          type="button"
          class="assoc-token-btn assoc-vflag-card btn-assoc-partner ${owned ? 'is-achieved' : ''} ${isSnatched ? 'is-snatched' : ''} ${selected ? 'is-selected' : ''}"
          data-cid="${c.id}"
          data-label="${label}"
          ${disabled ? 'disabled' : ''}
          style="--flag-top:${tone.top};--flag-mid:${tone.mid};--flag-bot:${tone.bot};"
          title="${cardTip}"
        >
          <span class="assoc-mini-pennant shield-shape ${owned ? 'is-achieved' : 'is-locked'}">
            ${SHIELD_STITCH_SVG}
            ${tagIcon(c.id, '', 14)}
          </span>
          <strong class="assoc-vflag-name">${c.name.slice(0, 3)}</strong>
          <small class="assoc-vflag-sub">
            ${owned
              ? `<span class="assoc-achieved-tag">${svgIcon('check', 'inline-ico ico-emerald', 10)} 已签</span>`
              : allExhausted
                ? `<span class="assoc-exhaust-tag">全员已签</span>`
                : isSnatched
                  ? `<span class="assoc-snatched-tag">${svgIcon('coffee', 'inline-ico', 9)} ${takenShort ? `${takenShort}抢` : '待休息'}</span>`
                  : `<span class="assoc-open-tag">-3${svgIcon('ark_currency', 'inline-ico ico-gold', 9)} · 在场1</span>`}
          </small>
        </button>
      `;
    }).join('');

    // 3. 强度 4 · 合作大学（燕尾旗卡片：原版每所同时仅 1 枚在场，休息补回）
    const uniNeedW = workersNeeded('university');
    const unisHTML = pack.universities.map(u => {
      const owned = player.universities.includes(u.id);
      const left = state.uniPool[u.id] || 0;
      const allExhausted = this.engine.isAllianceExhaustedForAll ? this.engine.isAllianceExhaustedForAll('university', u.id) : false;
      const isSnatched = !owned && left <= 0 && !allExhausted;
      const takenBy = isSnatched && state.uniTakenThisBreak ? state.uniTakenThisBreak[u.id] : null;
      const disabled = !canSend('university') || owned || left <= 0 || player.universities.length >= 3;
      const selected = Boolean(staged && staged.taskType === 'university' && staged.targetId === u.id);
      const meta = UNI_HUD_META[u.id] || { top: '#2a62cf', mid: '#1a3f8f', bot: '#0e2457' };
      const statusTagHTML = owned
        ? `<small class="assoc-left-tag is-owned">已签约</small>`
        : allExhausted
          ? `<small class="assoc-left-tag">全员已签</small>`
          : isSnatched
            ? `<small class="assoc-left-tag is-snatched">${svgIcon('coffee', 'inline-ico', 9)} 本轮已抢</small>`
            : `<small class="assoc-left-tag is-open">在场 · 1</small>`;
      const perkHTML = owned
        ? `<span class="assoc-achieved-tag">${svgIcon('check', 'inline-ico ico-emerald', 10)} 已缔结生效</span>`
        : isSnatched
          ? `<span class="assoc-snatched-sub">已被【${takenBy ? this._shortPlayerName(takenBy.name) : '对手'}】抢签 · 下次${terms.breakName}补回</span> · ${formatGameText(u.desc, 'dark', 10)}`
          : formatGameText(u.desc, 'dark', 11);
      return `
        <button
          type="button"
          class="assoc-token-btn assoc-flag-card btn-assoc-uni ${owned ? 'is-achieved' : ''} ${isSnatched ? 'is-snatched' : ''} ${selected ? 'is-selected' : ''}"
          data-uid="${u.id}"
          data-label="${u.name}"
          ${disabled ? 'disabled' : ''}
          style="--flag-top:${meta.top};--flag-mid:${meta.mid};--flag-bot:${meta.bot};"
        >
          <span class="assoc-mini-pennant swallow-shape ${owned ? 'is-achieved' : 'is-locked'}">
            ${SWALLOW_STITCH_SVG}
            ${svgIcon(isWiz ? 'wand' : 'university', '', 13)}
          </span>
          <div class="assoc-flag-info">
            <div class="title-with-ico"><strong>${u.name}</strong> ${statusTagHTML}</div>
            <small class="assoc-flag-perk">${perkHTML}</small>
          </div>
        </button>
      `;
    }).join('');

    // 4. 强度 5 · 野生动物保护项目（黑曜翡翠浮雕牌匾 + 3 枚横向档位徽章）
    const projNeedW = workersNeeded('project');
    const maxPubSlots = this.engine.getMaxPublicProjects ? this.engine.getMaxPublicProjects() : (state.players.length === 4 ? 4 : 3);
    const activeNameSet = new Set(state.activeProjects.map(p => p.name));
    const handProjects = player.hand.filter(c => c.type === 'project' && !activeNameSet.has(c.name));
    const allProjects = [
      ...state.activeProjects.map((p, sIdx) => ({ ...p, _fromHand: false, _slotIdx: sIdx + 1 })),
      ...handProjects.map(p => ({ ...p, tierClaims: { t3: [], t2: [], t1: [] }, _fromHand: true }))
    ];

    const projectsHTML = allProjects.map(prj => {
      const myMetric = this.engine.evaluateProjectMetric(player, prj);
      const availTiers = this.engine.getAvailableProjectTiers(player, prj);
      const availIds = new Set(availTiers.map(t => t.id));
      const isReleasePrj = prj.checkMode === 'release_animal';
      const isBreedingPrj = prj.checkMode === 'breeding_program';
      const primaryTag = (isBreedingPrj && prj.tiers?.[0]?.tagReq)
        || prj.targetTag
        || (Array.isArray(prj.targetTags) ? prj.targetTags[0] : null);
      const prjKey = (primaryTag && (pack.continents[primaryTag] || pack.categories[primaryTag]))
        ? primaryTag
        : 'conservation';
      let stagedReleasePickerHTML = '';
      if (
        isReleasePrj &&
        isAssocMode &&
        staged &&
        staged.taskType === 'project' &&
        ((prj._fromHand && staged.fromHandCardId === prj.id) || (!prj._fromHand && staged.targetId === prj.id))
      ) {
        const cands = this.engine.getEligibleReleaseAnimals(player, prj, staged.tierId);
        if (cands.length > 0) {
          const pickedId = (staged.releaseAnimalId && cands.some(a => a.id === staged.releaseAnimalId))
            ? staged.releaseAnimalId
            : cands[0].id;
          staged.releaseAnimalId = pickedId;
          const pills = cands.map(ani => {
            const sz = this.engine.getAnimalReleaseSize(ani);
            const activeCls = ani.id === pickedId ? 'is-picked' : '';
            return `
              <button type="button" class="btn-release-cand ${activeCls}" data-rel-aid="${ani.id}" data-rel-aname="${ani.name}" data-rel-loss="${ani.appeal || 0}">
                <span>${ani.name}</span>
                <small>${svgIcon('hex', 'inline-ico ico-gold', 9)}${sz}</small>
                <span class="rel-loss">-${ani.appeal || 0}${terms.appeal}</span>
              </button>
            `;
          }).join('');
          stagedReleasePickerHTML = `
            <div class="release-picker-strip">
              <span class="release-picker-label">选择放归个体（腾空原围栏免费复用 · 倒扣基础${terms.appeal}）：</span>
              <div class="release-picker-pills">${pills}</div>
            </div>
          `;
        }
      }

      const tiersBtns = prj.tiers.map(t => {
        const claims = (prj.tierClaims && prj.tierClaims[t.id]) || [];
        const isNeutralBlocked = claims.includes('__neutral__');
        const claimChips = claims
          .filter(pid => pid !== '__neutral__')
          .map(pid => {
            const pl = this.engine.getPlayer(pid);
            return pl
              ? `<span class="tier-owner-dot" style="background:${pl.color}" title="${this._shortPlayerName(pl.name)} 已支持"></span>`
              : '';
          }).join('');
        const ok = !isNeutralBlocked && canSend('project') && availIds.has(t.id);
        const isSelected = Boolean(
          staged &&
          staged.taskType === 'project' &&
          staged.tierId === t.id &&
          ((prj._fromHand && staged.fromHandCardId === prj.id) || (!prj._fromHand && staged.targetId === prj.id))
        );
        const rwdRepTxt = t.rep ? ` +${t.rep}${svgIcon('reputation', 'inline-ico ico-sky', 10)}` : '';
        return `
          <button
            type="button"
            class="tier-action-btn btn-assoc-proj ${ok ? 'is-unlockable' : ''} ${isSelected ? 'is-selected' : ''} ${isNeutralBlocked ? 'is-neutral-blocked' : ''}"
            data-pid="${prj.id}"
            data-tid="${t.id}"
            data-hand="${prj._fromHand ? '1' : '0'}"
            data-release="${isReleasePrj ? '1' : '0'}"
            data-label="${prj.name} (${t.label} ➔ +${t.conservation}保护${t.rep ? ` +${t.rep}${terms.reputation}` : ''})"
            title="${isNeutralBlocked ? '2 人局官方中立封锁档位（不可支持）' : ''}"
            ${ok ? '' : 'disabled'}
          >
            <span class="tier-req-txt">${t.label}</span>
            <span class="tier-rwd-txt">${svgIcon('arrow_right', 'inline-ico ico-gold', 9)} ${svgIcon('conservation', 'inline-ico ico-emerald', 11)} +${t.conservation}${rwdRepTxt}</span>
            ${isNeutralBlocked ? `<span class="tier-neutral-lock">${svgIcon('lock', '', 9)} 2人局封锁</span>` : ''}
            ${claimChips ? `<span class="tier-owners">${claimChips}</span>` : ''}
          </button>
        `;
      }).join('');

      const fallbackPrjImg = isWiz
        ? resolveArtUrl('./assets/cards_wizarding/wprj_base_species.jpg')
        : './assets/cards/prj_base_species.jpg';
      const prjArtUrl = resolveArtUrl(prj.photoUrl || fallbackPrjImg);
      const hasLivingArt = isWiz && Boolean(prj.animSpriteUrl);
      const livingFrameCls = hasLivingArt ? ` has-living-art living-style-${prj.animStyle || 'gold'}` : '';
      const livingArtHTML = renderLivingArtOverlay(prj, isWiz);

      return `
        <div class="project-board-card ${prj._fromHand ? 'is-hand-proj' : ''} ${isReleasePrj ? 'is-release-proj' : ''} ${isBreedingPrj ? 'is-breeding-proj' : ''}">
          <div class="project-art-banner${livingFrameCls}" data-inspect-proj="${prj.id}" data-inspect-hand="${prj._fromHand ? '1' : '0'}" title="点击放大检视完整项目卡">
            <img class="project-art-img" src="${prjArtUrl}" alt="${prj.name}" loading="lazy" draggable="false" />
            ${livingArtHTML}
            <div class="project-art-scrim" aria-hidden="true"></div>
            <div class="project-art-top-bar">
              <div class="project-art-badges-left">
                ${isReleasePrj ? `<span class="proj-release-badge">野化放归</span>` : ''}
                ${isBreedingPrj ? `<span class="proj-breeding-badge">合作繁育</span>` : ''}
                <span class="proj-source-tag ${prj._fromHand ? 'is-hand' : 'is-table'}" title="${prj._fromHand ? `从手牌打出后置入公共区 1 号槽（满 ${maxPubSlots} 槽时最右侧旧项目移回游戏盒）` : `公共保护项目区第 ${prj._slotIdx}/${maxPubSlots} 槽`}">${prj._fromHand ? '手牌 · 入1号槽' : `公共 #${prj._slotIdx}/${maxPubSlots}`}</span>
              </div>
              <span class="proj-metric-tag ${availIds.size > 0 ? 'is-ready' : ''}">${isReleasePrj ? `可放归 ${myMetric} 只` : isBreedingPrj ? `已结盟 ${player.partners.length} 园` : `当前 ${myMetric}`}</span>
            </div>
          </div>
          <div class="project-plaque-body">
            <strong class="title-with-ico project-plaque-title">${svgIcon(prjKey, 'ico-emerald', 14)} ${prj.name}</strong>
            <p class="project-plaque-desc">${formatGameText(prj.desc, 'dark', 11)}</p>
            <div class="project-tiers-row">${tiersBtns}</div>
            ${stagedReleasePickerHTML}
          </div>
        </div>
      `;
    }).join('');

    // 协会 II 基金会捐款 5 格单占归属轨道 + 溢出提示
    const dInfo = this._getDonationInfoSafe(state);
    const dCost = dInfo.cost;
    const canAffordDonate = player.coins >= dCost;
    const ladderStepsHTML = this._renderDonationLadderHTML(dInfo);

    const donateHintText = !upgraded
      ? (dInfo.isOverflow
          ? `升级【${terms.association} II】后可溢出捐款 12 金币换 +1 保护（5 格已满，不再解锁版图）`
          : `升级【${terms.association} II】后，每次行动后可捐款 +1 保护并解锁版图奖励`)
      : canAffordDonate
        ? (dInfo.isOverflow
            ? `协会 II 溢出捐款就绪：5 格已满，行动后可捐 -${dCost} 仅获 +1 保护（不解锁版图）`
            : `协会 II 已就绪：执行任务后弹出捐款与版图奖励选择（-${dCost} ➔ +1 保护 + 解锁版图）`)
        : `当前捐款需 ${dCost}${dInfo.isOverflow ? '（溢出 · 仅+1保护）' : ''}（持有 ${player.coins}，金币满足时行动后自动弹出）`;

    const donateStripHTML = `
      <div class="assoc-donate-strip ${upgraded ? 'is-unlocked' : ''} ${dInfo.isOverflow ? 'is-overflow' : ''}">
        <div class="donate-ladder-wrap">
          <span class="title-with-ico donate-title">${svgIcon('conservation', 'ico-emerald', 13)} ${isWiz ? '魔法部保护基金捐款轨' : '基金会捐款阶梯'}</span>
          <div class="donate-ladder">${ladderStepsHTML}</div>
        </div>
        <span class="donate-locked-hint ${upgraded && canAffordDonate ? 'is-ready' : ''}">${donateHintText}</span>
      </div>
    `;

    // 保护轨 5 / 8 点公共抢占奖励板块看板
    const btPool = state.conservationBonusTiles;
    const renderBonusTileGroup = (pts, list) => {
      const chips = (list || []).map(tile => {
        const label = tile.name || tile.title || tile.id;
        const owner = tile.claimedBy ? this.engine.getPlayer(tile.claimedBy) : null;
        if (tile.claimedBy) {
          const ownerShort = owner ? this._shortPlayerName(owner.name).slice(0, 3) : '已抢';
          const ownerFull = owner ? owner.name : '对手';
          return `
            <span class="assoc-bt-chip is-claimed" title="${stripEmojisPlain(tile.desc || label)} · 已被 ${ownerFull} 抢走">
              ${owner ? `<span class="bt-owner-dot" style="background:${owner.color}"></span>` : ''}
              <span class="bt-chip-name">${label}</span>
              <small>${ownerShort}</small>
            </span>
          `;
        }
        return `
          <span class="assoc-bt-chip is-open" title="保护轨 ${pts} 点公共抢占板块（先到先得，拿走即移除）：${stripEmojisPlain(tile.desc || label)}">
            ${svgIcon(this._getBonusTileIconKey(tile), 'ico-emerald', 10)}
            <span class="bt-chip-name">${label}</span>
          </span>
        `;
      }).join('');
      return `
        <div class="assoc-bt-group">
          <span class="assoc-bt-pts">${svgIcon('conservation', 'ico-emerald', 10)} ${pts} 保护点</span>
          <div class="assoc-bt-chips">${chips}</div>
        </div>
      `;
    };
    const bonusTilesStripHTML = (btPool && ((btPool.c5 && btPool.c5.length) || (btPool.c8 && btPool.c8.length)))
      ? `
        <div class="assoc-bonus-tiles-strip">
          <span class="assoc-bt-heading">${svgIcon('trophy', 'ico-gold', 12)} 保护轨限量抢占板块</span>
          <div class="assoc-bt-groups">
            ${renderBonusTileGroup(5, btPool.c5)}
            ${renderBonusTileGroup(8, btPool.c8)}
          </div>
        </div>
      `
      : '';

    // 底部吸底黄金确认栏
    let confirmBarHTML = '';
    if (isAssocMode) {
      const errHTML = act.assocError
        ? `<span class="assoc-error-pill">${svgIcon('warn', 'ico-rose', 13)} ${formatGameText(act.assocError, 'dark', 11)}</span>`
        : '';
      const stagedInfoHTML = staged
        ? `<span class="assoc-staged-summary">
             ${svgIcon('check', 'ico-emerald', 13)}
             <span>已预选：<strong>${staged.label}</strong></span>
             <small>· 消耗 ${staged.needWorkers} 名员工</small>
           </span>`
        : `<span class="assoc-idle-hint">${svgIcon('bolt', 'ico-gold', 12)} 点击上方亮起任务卡片预选，再点右侧「确认派遣执行」（再次点击同一卡片可快捷执行）</span>`;

      confirmBarHTML = `
        <div class="assoc-confirm-bar">
          <div class="assoc-confirm-left">${errHTML || stagedInfoHTML}</div>
          <div class="assoc-confirm-right">
            <button type="button" id="btn-assoc-cancel-bottom" class="brass-btn">取消</button>
            <button type="button" id="btn-assoc-confirm" class="brass-btn gold-cta assoc-confirm-cta" ${staged ? '' : 'disabled'}>
              ${svgIcon('association', 'ico-ivory', 14)} <span>确认派遣执行</span>
            </button>
          </div>
        </div>
      `;
    } else {
      confirmBarHTML = `
        <div class="assoc-confirm-bar is-browse">
          <span class="assoc-idle-hint">${svgIcon('association', 'ico-gold', 13)} 当前为议事厅预览模式 · 点击左下角【${terms.association}】行动卡即可派遣员工（点击外部空白处随时收回）</span>
          <button type="button" id="btn-assoc-cancel-bottom" class="brass-btn">${svgIcon('map', 'ico-gold', 13)} 返回沙盘</button>
        </div>
      `;
    }

    view.innerHTML = `
      <div class="assoc-cmd-header">
        <div class="assoc-cmd-left">
          <span class="assoc-chamber-crest">${svgIcon('association', 'ico-gold', 18)}</span>
          <div class="assoc-chamber-titles">
            <h3>${isWiz ? '英国魔法部 · 神奇动物管理司' : '国际动物园协会议事厅'}</h3>
            <span class="assoc-worker-pill ${player.availableWorkers === 0 ? 'is-empty' : ''}">
              ${svgIcon('worker', player.availableWorkers > 0 ? 'ico-emerald' : 'ico-rose', 12)}
              <span>可用员工 <strong>${player.availableWorkers} / ${player.totalWorkers}</strong></span>
            </span>
          </div>
        </div>

        <div class="assoc-cmd-controls">
          ${isAssocMode ? `
            <span class="brass-pill assoc-str-badge">
              ${svgIcon('bolt', 'ico-gold', 11)}
              <span>强度 <strong>${str}</strong>${xBoost > 0 ? ` (${baseStr}+${xBoost})` : ''}</span>
            </span>
            <div class="xboost-ctrl">
              ${svgIcon('xtoken', 'ico-violet', 12)}
              <span>X 增强</span>
              <button type="button" id="btn-assoc-x-minus" class="mini-btn" ${xBoost <= 0 ? 'disabled' : ''}>−</button>
              <strong>${xBoost}</strong>
              <button type="button" id="btn-assoc-x-plus" class="mini-btn" ${xBoost >= player.xTokens ? 'disabled' : ''}>+</button>
            </div>
            <button type="button" id="btn-assoc-take-x" class="brass-btn assoc-x-btn" title="放弃协会任务，将协会卡移回 1 号槽位换取 +1 X 增强标记">
              ${svgIcon('xtoken', 'ico-violet', 13)} <span>换取 +1 X</span>
            </button>
          ` : ''}
          <button type="button" id="btn-close-assoc-overlay" class="assoc-close-x" title="关闭议事厅 (Esc)" aria-label="关闭议事厅">
            ${svgIcon('close', '', 14)}
          </button>
        </div>
      </div>

      ${donateStripHTML}
      ${bonusTilesStripHTML}

      <div class="assoc-scroll-body">
        <div class="assoc-top-grid">
          <div class="assoc-box assoc-tier-box ${canSend('rep2') ? 'is-ready' : ''}">
            <h4>
              <span class="title-with-ico"><span class="assoc-str-tag">2</span> ${isWiz ? '声望嘉奖' : '声望学术交流'}</span>
              <span class="assoc-sub-count">${svgIcon('worker', 'ico-gold', 10)} ${repNeedW}</span>
            </h4>
            ${repCardHTML}
          </div>

          <div class="assoc-box assoc-tier-box ${canSend('partner') ? 'is-ready' : ''}">
            <h4>
              <span class="title-with-ico"><span class="assoc-str-tag">3</span> ${isWiz ? '五大魔法学院' : '五大洲合作园'}</span>
              <span class="assoc-sub-count">各 1 在场·休补 · 已签 ${player.partners.length}/4 · ${svgIcon('worker', 'ico-gold', 10)} ${partnerNeedW}</span>
            </h4>
            ${needUpgFor2ndPartner ? `<div class="assoc-upg-lock-tip">${svgIcon('lock', 'ico-rose', 11)} 第 3 座合作园需先升级至少 1 张行动卡</div>` : ''}
            <div class="partner-vflags-row">${partnersHTML}</div>
          </div>

          <div class="assoc-box assoc-tier-box ${canSend('university') ? 'is-ready' : ''}">
            <h4>
              <span class="title-with-ico"><span class="assoc-str-tag">4</span> 缔结${terms.universities}</span>
              <span class="assoc-sub-count">各 1 在场·休补 · 已签 ${player.universities.length}/3 · ${svgIcon('worker', 'ico-gold', 10)} ${uniNeedW}</span>
            </h4>
            <div class="uni-badges-stack">${unisHTML}</div>
          </div>
        </div>

        <div class="assoc-box assoc-projects-section ${canSend('project') ? 'is-ready' : ''}">
          <h4>
            <span class="title-with-ico"><span class="assoc-str-tag is-emerald">5</span> 支持${isWiz ? '神奇动物保育计划' : '野生动物保护项目'}</span>
            <span class="assoc-sub-count">赢得高额${terms.conservation}并解锁版图永久奖励 · ${svgIcon('worker', 'ico-gold', 10)} ${projNeedW}</span>
          </h4>
          <div class="projects-gallery">${projectsHTML}</div>
        </div>
      </div>

      ${confirmBarHTML}
    `;

    // 绑定议事厅全部事件
    const closeHandler = () => this.closeAssociationPanel({ cancelAction: true });
    const closeAssocBtn = document.getElementById('btn-close-assoc-overlay');
    if (closeAssocBtn) closeAssocBtn.addEventListener('click', closeHandler);
    const cancelBottomBtn = document.getElementById('btn-assoc-cancel-bottom');
    if (cancelBottomBtn) cancelBottomBtn.addEventListener('click', closeHandler);

    if (isAssocMode) {
      const btnXM = document.getElementById('btn-assoc-x-minus');
      if (btnXM) {
        btnXM.addEventListener('click', () => {
          if (act.xBoost > 0) {
            act.xBoost -= 1;
            const nextStr = baseStr + act.xBoost;
            if (act.stagedTask && nextStr < (reqMap[act.stagedTask.taskType] || 99)) {
              act.stagedTask = null;
            }
            act.assocError = '';
            this.onStateUpdated(this.engine.state);
          }
        });
      }
      const btnXP = document.getElementById('btn-assoc-x-plus');
      if (btnXP) {
        btnXP.addEventListener('click', () => {
          if (act.xBoost < player.xTokens) {
            act.xBoost += 1;
            act.assocError = '';
            this.onStateUpdated(this.engine.state);
          }
        });
      }
      const btnTakeX = document.getElementById('btn-assoc-take-x');
      if (btnTakeX) {
        btnTakeX.addEventListener('click', () => {
          this.activeAction = null;
          this.stageMode = 'zoo';
          this._syncStageVisibility();
          this.engine.executeGainXToken('association');
        });
      }
      const btnConfirm = document.getElementById('btn-assoc-confirm');
      if (btnConfirm) {
        btnConfirm.addEventListener('click', () => {
          if (act.stagedTask) {
            this._runAssocTask(act.stagedTask);
          }
        });
      }

      const repBtn = document.getElementById('btn-assoc-rep2');
      if (repBtn) {
        repBtn.addEventListener('click', () => this._stageOrRunAssocTask({
          taskType: 'rep2',
          label: `${isWiz ? '魔法部声望嘉奖' : '声望学术交流'} (+2 ${terms.reputation})`,
          reqStr: 2,
          needWorkers: repNeedW
        }));
      }
      view.querySelectorAll('.btn-assoc-partner').forEach(btn => {
        btn.addEventListener('click', () => this._stageOrRunAssocTask({
          taskType: 'partner',
          targetId: btn.dataset.cid,
          label: btn.dataset.label || '合作园',
          reqStr: 3,
          needWorkers: partnerNeedW
        }));
      });
      view.querySelectorAll('.btn-assoc-uni').forEach(btn => {
        btn.addEventListener('click', () => this._stageOrRunAssocTask({
          taskType: 'university',
          targetId: btn.dataset.uid,
          label: btn.dataset.label || '合作大学',
          reqStr: 4,
          needWorkers: uniNeedW
        }));
      });
      view.querySelectorAll('.btn-assoc-proj').forEach(btn => {
        btn.addEventListener('click', () => {
          const fromHand = btn.dataset.hand === '1';
          const isRel = btn.dataset.release === '1';
          let releaseAnimalId = null;
          let labelTxt = btn.dataset.label || '保护项目';
          if (isRel) {
            const prjObj = fromHand
              ? player.hand.find(c => c.id === btn.dataset.pid)
              : state.activeProjects.find(p => p.id === btn.dataset.pid);
            const cands = prjObj ? this.engine.getEligibleReleaseAnimals(player, prjObj, btn.dataset.tid) : [];
            if (cands.length > 0) {
              const prevId = act.stagedTask && act.stagedTask.releaseAnimalId;
              const picked = (prevId && cands.find(a => a.id === prevId)) || cands[0];
              releaseAnimalId = picked.id;
              labelTxt = `${btn.dataset.label} · 放归【${picked.name}】(-${picked.appeal || 0}${terms.appeal})`;
            }
          }
          this._stageOrRunAssocTask({
            taskType: 'project',
            targetId: fromHand ? null : btn.dataset.pid,
            fromHandCardId: fromHand ? btn.dataset.pid : null,
            tierId: btn.dataset.tid,
            releaseAnimalId,
            baseLabel: btn.dataset.label || '保护项目',
            label: labelTxt,
            reqStr: 5,
            needWorkers: projNeedW
          });
        });
      });
      view.querySelectorAll('.btn-release-cand').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!act.stagedTask || act.stagedTask.taskType !== 'project') return;
          act.stagedTask.releaseAnimalId = btn.dataset.relAid;
          const baseLbl = act.stagedTask.baseLabel || '放归项目';
          act.stagedTask.label = `${baseLbl} · 放归【${btn.dataset.relAname}】(-${btn.dataset.relLoss}${terms.appeal})`;
          act.assocError = '';
          this.onStateUpdated(this.engine.state);
        });
      });
    }

    // 点击项目卡图横幅放大检视完整卡牌（行动模式与预览模式均可用）
    view.querySelectorAll('.project-art-banner').forEach(banner => {
      banner.addEventListener('click', () => {
        const pid = banner.dataset.inspectProj;
        const fromHand = banner.dataset.inspectHand === '1';
        const prj = allProjects.find(p => p.id === pid && Boolean(p._fromHand) === fromHand);
        if (prj) {
          this.openCardInspector(prj, null);
        }
      });
    });
  }

  _runAssocTask(params) {
    if (!this.activeAction || this.activeAction.id !== 'association') return;
    const act = this.activeAction;
    const xBoost = act.xBoost;
    const res = this.engine.executeAssociationAction({
      xBoost,
      taskType: params.taskType,
      targetId: params.targetId ?? null,
      fromHandCardId: params.fromHandCardId ?? null,
      tierId: params.tierId ?? null,
      releaseAnimalId: params.releaseAnimalId ?? null
    });
    if (res && res.ok) {
      this.activeAction = null;
      this.stageMode = 'zoo';
      this._syncStageVisibility();
      this.onStateUpdated(this.engine.state);
    } else {
      act.assocError = stripEmojisPlain((res && res.reason) || '无法执行该协会派遣任务');
      this.onStateUpdated(this.engine.state);
    }
  }

  // ==========================================================================
  // 弹出式园长态势、生态档案与编年日志弹窗
  // ==========================================================================
  _setChronicleOpen(open) {
    const sb = document.getElementById('right-sidebar');
    const toggleBtn = document.getElementById('btn-toggle-drawer');
    if (sb) sb.classList.toggle('hidden', !open);
    if (toggleBtn) toggleBtn.classList.toggle('active', open);
    if (open && this.engine.state) {
      this._renderRightSidebar(this.engine.state, this.engine.getActivePlayer());
    }
  }

  _renderChronicleLogs(state) {
    const logBox = document.getElementById('game-log');
    if (!logBox) return;
    const allLogs = Array.isArray(state.logs) ? state.logs : [];
    const cat = this.logCategoryFilter || 'all';
    const filterPlayer = this.logPlayerFilter
      ? state.players.find(p => p.id === this.logPlayerFilter) || null
      : null;

    const filtered = allLogs.filter(item => {
      if (cat !== 'all' && (item.category || '') !== cat) return false;
      if (filterPlayer) {
        const text = String(item.text || '');
        const shortName = this._shortPlayerName(filterPlayer.name);
        if (!text.includes(filterPlayer.name) && !(shortName && text.includes(shortName))) {
          return false;
        }
      }
      return true;
    });

    const countPill = document.getElementById('log-count-pill');
    if (countPill) {
      countPill.textContent = filtered.length === allLogs.length
        ? `共 ${allLogs.length} 条`
        : `${filtered.length} / ${allLogs.length} 条`;
    }

    if (filtered.length === 0) {
      logBox.innerHTML = `<div class="log-empty-state">当前筛选条件下暂无日志记录</div>`;
      return;
    }

    logBox.innerHTML = filtered.slice(0, 120).map(item => `
      <div class="log-entry ${item.category || ''}">
        <span class="log-round-badge">R${item.round}</span>
        <span class="log-entry-text">${formatGameText(item.text, 'dark', 11)}</span>
      </div>
    `).join('');
  }

  _renderRightSidebar(state, activePlayer) {
    const metaPill = document.getElementById('chronicle-meta-pill');
    if (metaPill) {
      metaPill.textContent = `第 ${state.round} 轮 · ${state.players.length} 人局`;
    }

    if (this.logPlayerFilter && !state.players.some(p => p.id === this.logPlayerFilter)) {
      this.logPlayerFilter = null;
    }

    const viewed = this.engine.getPlayer(this.viewingPlayerId) || activePlayer;
    const roster = document.getElementById('players-roster');
    roster.innerHTML = state.players.map(p => {
      const isTurn = p.id === activePlayer.id;
      const isViewing = p.id === viewed.id;
      const inc = this.engine.calculateBreakIncome(p).totalCoins;
      const cross = getCrossoverAppeal(p.conservation);
      return `
        <div class="player-card ${isTurn ? 'active-turn' : ''} ${isViewing ? 'is-viewing' : ''}" data-pid="${p.id}" style="border-left-color:${p.color}">
          <div class="p-head">
            <span class="title-with-ico">${this._renderAvatar(p.avatar, p.color, 'roster', p.name)} ${p.name} ${p.isAI ? svgIcon('ai', 'ico-sky', 12) : ''} ${isViewing ? '<span class="p-viewing-chip">查看中</span>' : ''}</span>
            <span class="title-with-ico" style="font-size:11px;color:var(--brass-bright);">${svgIcon('coin', 'ico-gold', 12)} ${p.coins} <small style="color:var(--emerald-bright)">(+${inc})</small></span>
          </div>
          <div class="p-stats">
            <span class="stat-pill" title="当前魅力值">${svgIcon('appeal', 'ico-gold', 11)} ${p.appeal}</span>
            <span class="stat-pill" title="保护点数 (交汇线 ${cross})">${svgIcon('conservation', 'ico-emerald', 11)} ${p.conservation}</span>
            <span class="stat-pill" title="声望等级">${svgIcon('reputation', 'ico-sky', 11)} ${p.reputation}</span>
            <span class="stat-pill" title="协会可用员工/总员工">${svgIcon('worker', 'ico-gold', 11)} ${p.availableWorkers}/${p.totalWorkers}</span>
            <span class="stat-pill" title="X增强标记">${svgIcon('xtoken', 'ico-violet', 11)} ${p.xTokens}</span>
            <span class="stat-pill" title="合作动物园与大学">${svgIcon('globe', 'ico-gold', 11)}${p.partners.length} ${svgIcon('university', 'ico-sky', 11)}${p.universities.length}</span>
          </div>
        </div>
      `;
    }).join('');

    roster.querySelectorAll('.player-card').forEach(el => {
      el.addEventListener('click', () => {
        this.stageMode = 'zoo';
        this.viewingPlayerId = el.dataset.pid;
        this._syncStageVisibility();
        this.onStateUpdated(this.engine.state);
      });
    });

    document.getElementById('active-zoo-owner').textContent = viewed.name;

    const pack = this.engine.getPack();
    const counts = this.engine.getAllTagCounts(viewed);
    const chips = [];
    Object.entries(pack.continents).forEach(([k, info]) => {
      if (counts[k] > 0) {
        chips.push(`<span class="eco-tag-chip" style="background:${info.color}">${tagIcon(k, '', 11)} ${info.short} ×${counts[k]}</span>`);
      }
    });
    Object.entries(pack.categories).forEach(([k, info]) => {
      if (counts[k] > 0) {
        chips.push(`<span class="eco-tag-chip" style="background:${info.color}">${tagIcon(k, '', 11)} ${info.name.slice(0, 2)} ×${counts[k]}</span>`);
      }
    });
    const tagCountersEl = document.getElementById('tag-counters');
    tagCountersEl.innerHTML = chips.length
      ? chips.join('')
      : `<span style="font-size:11px;color:var(--text-muted)">暂无物种与科研标识，建造围栏或签约合作园来积累生态标识。</span>`;

    // 已解锁版图左侧「紫色每轮休息持续奖励」常驻状态条
    const recUnlocked = (viewed.unlockedBonuses || [])
      .map(id => CONSERVATION_UNLOCK_BONUSES.find(b => b.id === id && b.timing === 'recurring'))
      .filter(Boolean);
    let recStripEl = document.getElementById('board-recurring-strip');
    if (recUnlocked.length > 0) {
      if (!recStripEl && tagCountersEl && tagCountersEl.parentNode) {
        recStripEl = document.createElement('div');
        recStripEl.id = 'board-recurring-strip';
        recStripEl.className = 'board-recurring-strip';
        tagCountersEl.parentNode.insertBefore(recStripEl, tagCountersEl.nextSibling);
      }
      if (recStripEl) {
        recStripEl.classList.remove('hidden');
        recStripEl.innerHTML = `
          <span class="rec-strip-label">${svgIcon('coffee', '', 10)} 每轮紫槽:</span>
          ${recUnlocked.map(b => `<span class="board-rec-pill" title="${stripEmojisPlain(b.desc)}">${b.shortLabel || b.name}</span>`).join('')}
        `;
      }
    } else if (recStripEl) {
      recStripEl.classList.add('hidden');
      recStripEl.innerHTML = '';
    }

    // 终局计分卡实时预测（支持开局 2 张待舍弃双卡预览与锁定后单卡展示）
    const fCards = (viewed.finalCards && viewed.finalCards.length)
      ? viewed.finalCards
      : (viewed.finalCard ? [viewed.finalCard] : []);
    const finalBox = document.getElementById('final-card-box');
    if (finalBox) {
      if (fCards.length > 1) {
        const dualPack = this.engine.getPack();
        const cardsRows = fCards.map(fc => {
          const evalRes = fc.evaluate(viewed, {
            countTag: (a, b) => (typeof a === 'string' ? this.engine.countTag(viewed, a) : this.engine.countTag(a, b)),
            engine: this.engine,
            pack: dualPack
          });
          return `
            <div class="final-dual-item">
              <div class="final-dual-head">
                <span class="title-with-ico">${svgIcon('trophy', 'ico-gold', 11)} <strong>${fc.name}</strong></span>
                <span class="title-with-ico final-dual-pts">预计 +${evalRes.conservation} ${svgIcon('conservation', 'ico-emerald', 11)}</span>
              </div>
              <div class="final-dual-desc">${formatGameText(fc.desc, 'dark', 10)}</div>
              ${evalRes.detail ? `<div class="final-dual-detail">${formatGameText(evalRes.detail, 'dark', 10)}</div>` : ''}
            </div>
          `;
        }).join('');
        const multiFinalLabel = state.finalCardDiscardTriggered
          ? '终局计分卡（坚韧双目标 · 终局全部结算）'
          : '终局计分卡（2 选 1 · 任一玩家达 10 保护点时舍弃 1 张）';
        finalBox.innerHTML = `
          <div class="final-dual-banner ${state.finalCardDiscardTriggered ? 'is-resistance-dual' : ''}">
            ${svgIcon('trophy', 'ico-gold', 12)}
            <span>${multiFinalLabel}</span>
          </div>
          <div class="final-dual-list">${cardsRows}</div>
        `;
      } else if (fCards.length === 1) {
        const fc = fCards[0];
        const evalRes = fc.evaluate(viewed, {
          countTag: (a, b) => (typeof a === 'string' ? this.engine.countTag(viewed, a) : this.engine.countTag(a, b)),
          engine: this.engine,
          pack: this.engine.getPack()
        });
        finalBox.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;color:var(--brass-bright);margin-bottom:2px;">
            <span class="title-with-ico">${svgIcon('trophy', 'ico-gold', 12)} 终局卡：${fc.name}</span>
            <span class="title-with-ico" style="color:var(--emerald-bright)">预计 +${evalRes.conservation} ${svgIcon('conservation', 'ico-emerald', 12)}</span>
          </div>
          <div style="color:var(--text-cream);font-size:10.5px;">${formatGameText(fc.desc, 'dark', 11)}</div>
        `;
      } else {
        finalBox.innerHTML = '';
      }
    }

    // 园长筛选胶囊（仅在多人局显示）
    const pFilterHost = document.getElementById('log-player-filters');
    if (pFilterHost) {
      if (state.players.length > 1) {
        pFilterHost.innerHTML = state.players.map(p => {
          const isAct = this.logPlayerFilter === p.id;
          return `
            <button type="button" class="log-player-chip ${isAct ? 'active' : ''}" data-pid="${p.id}" title="仅看 ${p.name} 相关日志">
              <span class="log-player-av" style="border-color:${p.color}"><img src="${resolveArtUrl(p.avatar)}" alt="${p.name}" /></span>
              <span>${this._shortPlayerName(p.name)}</span>
            </button>
          `;
        }).join('');
        pFilterHost.querySelectorAll('.log-player-chip').forEach(btn => {
          btn.addEventListener('click', () => {
            const pid = btn.dataset.pid;
            this.logPlayerFilter = (this.logPlayerFilter === pid) ? null : pid;
            pFilterHost.querySelectorAll('.log-player-chip').forEach(el => {
              el.classList.toggle('active', el.dataset.pid === this.logPlayerFilter);
            });
            this._renderChronicleLogs(this.engine.state);
          });
        });
      } else {
        pFilterHost.innerHTML = '';
      }
    }

    // 编年日志（支持类别/园长双维度筛选）
    this._renderChronicleLogs(state);
  }

  // ==========================================================================
  // 底部行动卡滑轨 (Slots 1..5) 与玩家扇形手牌渲染
  // ==========================================================================
  _renderBottomDock(state, activePlayer) {
    const humanFallback = state.players.find(p => !p.isAI) || activePlayer;
    const dockPlayer = activePlayer.isAI ? humanFallback : activePlayer;

    document.getElementById('xtoken-pill').innerHTML = `${svgIcon('xtoken', 'ico-violet', 12)}<span>${dockPlayer.xTokens}</span>`;
    document.getElementById('hand-title').innerHTML =
      `<span class="title-with-ico">${this._renderAvatar(dockPlayer.avatar, dockPlayer.color, 'pill', dockPlayer.name)} ${svgIcon('cards', 'ico-gold', 13)} ${this._shortPlayerName(dockPlayer.name)}手牌 <strong>${dockPlayer.hand.length}</strong> 张 <small style="color:var(--text-muted);font-weight:500;">(上限 ${dockPlayer.handLimit})</small></span>`;

    const pack = this.engine.getPack();
    const chain = state.multiplierChain;
    const isMyChain = Boolean(chain && chain.playerId === dockPlayer.id && !activePlayer.isAI);
    const bChain = state.bonusActionChain;
    const isMyBonusChain = Boolean(!isMyChain && bChain && bChain.playerId === dockPlayer.id && !activePlayer.isAI);

    // 双重行动 (×2) / 催眠借用 / 果敢额外行动顶部引导条
    const chainBanner = document.getElementById('mult-chain-banner');
    if (chainBanner) {
      chainBanner.classList.remove('is-hypnosis-chain', 'is-extra-chain');
      if (isMyChain) {
        const cDef = pack.actionDefs[chain.actionId] || { name: chain.actionId };
        chainBanner.innerHTML = `
          <span class="mult-chain-text">
            ${svgIcon('multiplier', 'ico-gold', 13)}
            <span>双重行动 (×2) 进行中：请以锁定强度 <strong>${chain.lockedStrength}</strong> 执行第 2 次【${cDef.name}】</span>
          </span>
          <button type="button" id="btn-skip-mult-chain" class="brass-btn mult-skip-btn">跳过第 2 次并结束回合</button>
        `;
        chainBanner.classList.remove('hidden');
        const skipBtn = document.getElementById('btn-skip-mult-chain');
        if (skipBtn) {
          skipBtn.addEventListener('click', () => {
            if (this.engine.skipMultiplierChain) {
              this.activeAction = null;
              this.mapRenderer.setBuildPreview(null);
              this.mapRenderer.setSelectableEnclosures([]);
              this.engine.skipMultiplierChain();
            }
          });
        }
      } else if (isMyBonusChain && bChain.kind === 'hypnosis') {
        const cDef = pack.actionDefs[bChain.actionId] || { name: bChain.actionId };
        chainBanner.classList.add('is-hypnosis-chain');
        chainBanner.innerHTML = `
          <span class="mult-chain-text">
            ${svgIcon('hypnosis', 'ico-violet', 14)}
            <span>催眠生效中：请以基础强度 <strong>${bChain.lockedStrength}</strong> 免费借用执行【${cDef.name}】（完成后将该对手行动卡滑回 1 号位）</span>
          </span>
          <button type="button" id="btn-skip-bonus-chain" class="brass-btn mult-skip-btn">跳过催眠行动</button>
        `;
        chainBanner.classList.remove('hidden');
        const skipBonusBtn = document.getElementById('btn-skip-bonus-chain');
        if (skipBonusBtn) {
          skipBonusBtn.addEventListener('click', () => {
            if (this.engine.skipBonusActionChain) {
              this.activeAction = null;
              this.mapRenderer.setBuildPreview(null);
              this.mapRenderer.setSelectableEnclosures([]);
              this.engine.skipBonusActionChain();
            }
          });
        }
      } else if (isMyBonusChain && bChain.kind === 'extra_action') {
        chainBanner.classList.add('is-extra-chain');
        chainBanner.innerHTML = `
          <span class="mult-chain-text">
            ${svgIcon('bolt', 'ico-emerald', 14)}
            <span>果敢额外行动：请选择执行 <strong>1 次</strong>免费额外行动</span>
          </span>
          <button type="button" id="btn-skip-bonus-chain" class="brass-btn mult-skip-btn">跳过额外行动</button>
        `;
        chainBanner.classList.remove('hidden');
        const skipBonusBtn = document.getElementById('btn-skip-bonus-chain');
        if (skipBonusBtn) {
          skipBonusBtn.addEventListener('click', () => {
            if (this.engine.skipBonusActionChain) {
              this.activeAction = null;
              this.mapRenderer.setBuildPreview(null);
              this.mapRenderer.setSelectableEnclosures([]);
              this.engine.skipBonusActionChain();
            }
          });
        }
      } else {
        chainBanner.classList.add('hidden');
        chainBanner.innerHTML = '';
      }
    }

    const rail = document.getElementById('action-rail');
    rail.innerHTML = dockPlayer.actionOrder.map((actId, idx) => {
      const slot = idx + 1;
      const def = pack.actionDefs[actId] || { name: actId, lvl1Desc: '', lvl2Desc: '' };
      const upg = this.engine.isActionUpgraded(dockPlayer, actId);
      const tok = (dockPlayer.actionTokens && dockPlayer.actionTokens[actId]) || {};
      const effStr = this.engine.getActionStrength(dockPlayer, actId, 0);
      const isChainLockedThis = isMyChain && chain.actionId === actId;
      const isHypnosisThis = isMyBonusChain && bChain.kind === 'hypnosis' && bChain.actionId === actId;
      const extraAllowed = isMyBonusChain && bChain.kind === 'extra_action'
        ? (!Array.isArray(bChain.allowedActions) || bChain.allowedActions.length === 0 || bChain.allowedActions.includes(actId))
        : false;
      const isChainDisabled = (isMyChain && chain.actionId !== actId)
        || (isMyBonusChain && bChain.kind === 'hypnosis' && bChain.actionId !== actId)
        || (isMyBonusChain && bChain.kind === 'extra_action' && !extraAllowed);
      const isSelected = this.activeAction && this.activeAction.id === actId && !activePlayer.isAI;
      const shortHint = this._getShortActionSlotPreview(actId, effStr, upg);

      const litPips = Math.max(0, Math.min(5, effStr));
      const pipsHTML = [1, 2, 3, 4, 5].map(n =>
        `<span class="pwr-pip ${n <= litPips ? 'lit' : ''}"></span>`
      ).join('');

      // 立体桌游 Buff / Debuff 标记徽章 (双重 ×2 / 缠绕 -2 / 毒液 / 催眠借用)
      const tokenBadges = [];
      if (isHypnosisThis) {
        tokenBadges.push(`<span class="act-token-badge is-hypnosis" title="催眠借用：以基础强度 ${bChain.lockedStrength} 免费借用执行该行动">${svgIcon('hypnosis', '', 11)} 催眠</span>`);
      }
      if (tok.multiplier || isChainLockedThis) {
        tokenBadges.push(`<span class="act-token-badge is-mult" title="双重行动 (×2)：下次执行该行动时以相同强度连续执行 2 次后再滑回 1 号位">${svgIcon('multiplier', '', 11)} ×2</span>`);
      }
      if (tok.constriction) {
        tokenBadges.push(`<span class="act-token-badge is-constrict" title="缠绕 (-2 强度)：下次执行该行动强度 -2；移回 1 号位换 X 或休息时清空">${svgIcon('constriction', '', 11)} -2</span>`);
      }
      if (tok.venom) {
        tokenBadges.push(`<span class="act-token-badge is-venom" title="本回合若未使用带毒液的行动卡将在回合末损失 2 金币；休息时清空">${svgIcon('venom', '', 11)} 毒</span>`);
      }

      const cornerText = (!isHypnosisThis && tok.constriction)
        ? (effStr <= 0 ? `≤0` : `${effStr}<small class="corner-sub">(-2)</small>`)
        : `${effStr}`;
      const cornerCls = (!isHypnosisThis && tok.constriction)
        ? (effStr <= 0 ? 'is-constricted-zero' : 'is-constricted')
        : ((isChainLockedThis || isHypnosisThis) ? 'is-chain-locked' : '');

      const tileClasses = [
        'action-card-tile',
        `slot-tier-${slot}`,
        upg ? 'upgraded' : '',
        isSelected ? 'selected' : '',
        (tok.multiplier || isChainLockedThis) ? 'has-mult-token' : '',
        tok.constriction ? 'has-constrict-token' : '',
        tok.venom ? 'has-venom-token' : '',
        isChainLockedThis ? 'is-chain-active' : '',
        isHypnosisThis ? 'is-chain-active is-hypnosis-active' : '',
        extraAllowed ? 'is-extra-active' : '',
        isChainDisabled ? 'is-chain-disabled' : ''
      ].filter(Boolean).join(' ');

      const tipParts = [stripEmojisPlain(upg ? def.lvl2Desc : def.lvl1Desc)];
      if (tok.multiplier) tipParts.push('【双重 ×2】下次执行连续发动 2 次');
      if (tok.constriction) tipParts.push(`【缠绕】有效强度 -2（当前 ${effStr}）`);
      if (tok.venom) tipParts.push('【毒液】本回合若未使用带毒液的行动卡将在回合末损失 2 金币；休息时清空');

      const artPath = upg ? def.lvl2Art : def.lvl1Art;
      const artUrl = artPath ? resolveArtUrl(artPath) : '';

      return `
        <div class="action-slot">
          <div class="${tileClasses}" data-act="${actId}" data-action-id="${actId}" data-slot="${slot}" title="${tipParts.join(' · ')}">
            <div class="act-art-hero">
              ${artUrl
                ? `<img class="act-art-img" src="${artUrl}" alt="${def.name}" loading="eager" draggable="false" />`
                : `<span class="act-icon">${svgIcon(actId, '', 30)}</span>`}
              <div class="act-art-scrim" aria-hidden="true"></div>
              <div class="act-head">
                <span class="slot-corner-badge ${cornerCls}">${cornerText}</span>
                <span class="act-lvl">${upg ? 'II' : 'I'}</span>
              </div>
              ${tokenBadges.length ? `<div class="act-token-bar">${tokenBadges.join('')}</div>` : ''}
              <span class="act-art-emblem" aria-hidden="true">${svgIcon(actId, '', 11)}</span>
            </div>
            <div class="act-plate">
              <div class="act-name">${def.name}</div>
              <div class="act-summary">${shortHint}</div>
              <div class="slot-power-pips" aria-label="强度 ${effStr}/5">${pipsHTML}</div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    rail.querySelectorAll('.action-card-tile').forEach(tile => {
      tile.addEventListener('click', () => {
        if (activePlayer.isAI) return;
        if (tile.classList.contains('is-chain-disabled')) return;
        this.selectActionCard(tile.dataset.act);
      });
    });

    // 渲染扇形手牌
    const handEl = document.getElementById('hand-container');
    handEl.innerHTML = dockPlayer.hand.map(card => {
      let playable = null;
      let reason = '';
      let discountedCost = card.cost;
      let selected = false;

      if (!activePlayer.isAI) {
        if (card.type === 'animal') {
          discountedCost = this.engine.getAnimalCost(dockPlayer, card, null);
          const chk = this.engine.canPlayAnimal(dockPlayer, card, null);
          const aniStr = this.engine.getActionStrength(dockPlayer, 'animals', dockPlayer.xTokens);
          playable = chk.ok && aniStr >= 2;
          if (this.activeAction && this.activeAction.id === 'animals') {
            selected = (this.activeAction.selectedPlays || []).some(p => p.cardId === card.id);
            if (!chk.ok) reason = chk.reason;
          }
        } else if (card.type === 'sponsor') {
          const spStr = this.engine.getActionStrength(
            dockPlayer,
            'sponsors',
            this.activeAction && this.activeAction.id === 'sponsors' ? this.activeAction.xBoost : dockPlayer.xTokens
          );
          const chk = this.engine.canPlaySponsor(dockPlayer, card, spStr, null);
          playable = chk.ok;
          if (this.activeAction && this.activeAction.id === 'sponsors' && !chk.ok) {
            reason = chk.reason;
          }
        } else if (card.type === 'project') {
          const tempPrj = { ...card, tierClaims: { t3: [], t2: [], t1: [] } };
          const tiers = this.engine.getAvailableProjectTiers(dockPlayer, tempPrj);
          const assocStr = this.engine.getActionStrength(dockPlayer, 'association', dockPlayer.xTokens);
          playable = tiers.length > 0 && assocStr >= 5 && dockPlayer.availableWorkers >= 1;
        }
      }

      return renderCardHTML(card, {
        pack,
        playable,
        reason,
        discountedCost,
        selected
      });
    }).join('');

    this._applyHandFanGeometry();

    handEl.querySelectorAll('.ark-card').forEach(el => {
      el.addEventListener('click', () => {
        const cid = el.dataset.cardId;
        this.handleHandCardClick(cid);
      });
    });
  }

  _getShortActionSlotPreview(actId, slot, upg) {
    const terms = this.engine.getPack().preset.terms;
    if (slot <= 0) return '缠绕：需+X/换X';
    if (actId === 'cards') {
      const clamped = Math.max(1, Math.min(5, slot));
      const t = upg ? CARDS_TABLE_L2[clamped] : CARDS_TABLE_L1[clamped];
      if (t.discardExisting) return '抽1弃1 · 休2';
      return `抽${t.draw}留${t.keep}${t.canSnap ? '/拿展' : ''}`;
    }
    if (actId === 'build') {
      return upg ? `总格≤${slot} 多建` : `建 ≤${slot} 格`;
    }
    if (actId === 'animals') {
      if (slot === 1) return '需 X 增强';
      return slot === 5 ? `出 2 只${upg ? '+' + terms.reputation : ''}` : `出 1 只${terms.animalUnit}`;
    }
    if (actId === 'association') {
      if (slot < 2) return '需强度 2+';
      if (slot === 2) return `+2 ${terms.reputation}`;
      if (slot === 3) return terms.partners;
      if (slot === 4) return terms.universities;
      return `${terms.conservation}计划`;
    }
    if (actId === 'sponsors') {
      return `≤${upg ? slot + 1 : slot}级 或 +${upg ? slot * 2 : slot}${terms.coin.slice(0, 1)}`;
    }
    return '';
  }

  // ==========================================================================
  // 地图点击、手牌点击与展示区点击处理
  // ==========================================================================
  handleHexClick(cell) {
    const state = this.engine.state;
    if (!state || state.gameOver) return;
    if (this.pendingFreeBuild) {
      const fbPlayer = this.engine.getPlayer(this.pendingFreeBuild.playerId);
      if (fbPlayer && !fbPlayer.isAI && this.stageMode === 'zoo' && this.viewingPlayerId === fbPlayer.id) {
        this.handleBuildStageChange(cell.key);
      }
      return;
    }
    const player = this.engine.getActivePlayer();
    if (player.isAI) return;

    if (!this.activeAction || this.activeAction.id !== 'build') return;
    // 建造模式下点击草坪格仅锁定落位蓝图，不直接扣款落子（需点击「确认建造」）
    this.handleBuildStageChange(cell.key);
  }

  confirmStagedBuild() {
    const state = this.engine.state;
    if (!state || state.gameOver) return;
    const player = this.engine.getActivePlayer();
    if (player.isAI || !this.activeAction || this.activeAction.id !== 'build') return;

    const act = this.activeAction;
    if (!act.stagedAnchorKey) return;

    const builtTypes = act.builtTypesThisTurn || [];
    if (builtTypes.includes(act.buildingType)) return;

    const totalStr = this.engine.getActionStrength(player, 'build', act.xBoost);
    const remStr = totalStr - (act.usedStrengthThisTurn || 0);
    const upgraded = this.engine.isActionUpgraded(player, 'build');

    const check = this.engine.validateBuild(player, act.buildingType, act.stagedAnchorKey, act.shapeVariant, act.rotation, remStr);
    if (!check.ok) return;

    if (!upgraded) {
      const boost = act.xBoost;
      const placement = {
        buildingType: act.buildingType,
        anchorKey: act.stagedAnchorKey,
        shapeVariant: act.shapeVariant,
        rotation: act.rotation
      };
      this.activeAction = null;
      this.mapRenderer.setBuildPreview(null);
      this.engine.executeBuildAction({ xBoost: boost, placements: [placement] });
    } else {
      const res = this.engine.placeBuilding(player, act.buildingType, act.stagedAnchorKey, act.shapeVariant, act.rotation);
      if (!res.ok) return;
      act.builtCountThisTurn += 1;
      act.usedStrengthThisTurn += check.cat.size;
      act.builtTypesThisTurn = [...builtTypes, act.buildingType];
      act.builtInfosThisTurn = [...(act.builtInfosThisTurn || []), check.cat];
      act.stagedAnchorKey = null;

      const newRem = totalStr - act.usedStrengthThisTurn;
      const nextEligible = this._getEligibleBuildTypes(player, newRem, act.builtTypesThisTurn);
      if (newRem < 1 || nextEligible.length === 0) {
        this._finishMultiBuildTurn();
      } else {
        act.buildingType = nextEligible[0].type;
        act.shapeVariant = 0;
        act.rotation = 0;
        act.buildMenuOpen = true;
        this._updateMapBuildPreview();
        this.onStateUpdated(this.engine.state);
      }
    }
  }

  _finishMultiBuildTurn() {
    if (!this.activeAction) return;
    const player = this.engine.getActivePlayer();
    const builtInfos = this.activeAction.builtInfosThisTurn || [];
    const beforeSnap = this.activeAction.beforeBuildSnap || this.engine._snapshotRes(player);
    player.xTokens -= this.activeAction.xBoost;
    this.engine.slideActionToSlot1(player, 'build');
    if (builtInfos.length > 0) {
      this.engine.recordMultiBuildSummary(player, builtInfos, beforeSnap);
    }
    this.activeAction = null;
    this.mapRenderer.setBuildPreview(null);
    this._renderMapBuildPopover();
    this.engine.finishTurn();
  }

  handleEnclosureClick(bld) {
    if (!this.activeAction || this.activeAction.id !== 'animals') return;
    const act = this.activeAction;
    const plays = act.selectedPlays || [];
    if (plays.length === 0) return;
    const player = this.engine.getActivePlayer();
    const fIdx = Math.max(0, Math.min(act.focusedPlayIndex || 0, plays.length - 1));
    act.focusedPlayIndex = fIdx;
    const focused = plays[fIdx];
    const otherPlays = plays.filter((_, i) => i !== fIdx);
    const focusedCard = (focused.fromDisplayIndex !== null && focused.fromDisplayIndex !== undefined)
      ? this.engine.state.display[focused.fromDisplayIndex]
      : player.hand.find(c => c.id === focused.cardId);
    if (!focusedCard) return;

    const available = this._getAvailableEnclosuresAfterPlays(player, focusedCard, focused.fromDisplayIndex ?? null, otherPlays);
    if (!available.some(e => e.id === bld.id)) {
      act.selectHint = `【${bld.name}】无法容纳【${focusedCard.name}】或已被本回合另一只动物占用`;
      this.onStateUpdated(this.engine.state);
      return;
    }

    focused.enclosureId = bld.id;
    act.selectHint = '';
    this._lastEligibleIds = available.map(e => e.id);
    this.mapRenderer.setSelectableEnclosures(this._lastEligibleIds, bld.id);
    this.onStateUpdated(this.engine.state);
  }

  handleBuildingInspect(bld, clickedAnimal = null, candidateAnimals = null) {
    if (this.pendingFreeBuild && this.stageMode === 'zoo' && this.viewingPlayerId === this.pendingFreeBuild.playerId) return;
    if (this.activeAction && (this.activeAction.id === 'build' || this.activeAction.id === 'animals')) return;
    const rawList = Array.isArray(candidateAnimals) && candidateAnimals.length > 0
      ? candidateAnimals
      : ((bld && bld.occupants) ? bld.occupants.map(a => ({ animal: a, bld })) : []);

    // 统一归一化去重列表 [{ animal, bld }]
    const seen = new Set();
    const normalized = [];
    for (const entry of rawList) {
      const animal = entry && entry.animal ? entry.animal : entry;
      const ownerBld = (entry && entry.bld) || bld;
      if (animal && animal.id && !seen.has(animal.id)) {
        seen.add(animal.id);
        normalized.push({ animal, bld: ownerBld });
      }
    }
    const target = clickedAnimal || (normalized[0] && normalized[0].animal);
    if (!target) return;
    if (!seen.has(target.id)) {
      normalized.unshift({ animal: target, bld });
    }

    this.openCardInspector(target, null, {
      inEnclosure: true,
      enclosureName: (bld && bld.name) || `${(bld && bld.size) || ''}格围栏`,
      candidateAnimals: normalized
    });
  }

  handleHandCardClick(cardId) {
    const state = this.engine.state;
    if (!state || state.gameOver) return;
    const player = this.engine.getActivePlayer();
    if (player.isAI) return;

    const card = player.hand.find(c => c.id === cardId);
    if (!card) return;

    if (this.activeAction && this.activeAction.id === 'animals' && card.type === 'animal') {
      this._toggleAnimalForPlay(player, card, null);
      return;
    }

    if (this.activeAction && this.activeAction.id === 'sponsors' && card.type === 'sponsor') {
      const str = this.engine.getActionStrength(player, 'sponsors', this.activeAction.xBoost);
      const chk = this.engine.canPlaySponsor(player, card, str, null);
      if (chk.ok) {
        const boost = this.activeAction.xBoost;
        this.activeAction = null;
        this.engine.executeSponsorsAction({ xBoost: boost, mode: 'play', cardId: card.id });
        return;
      }
    }

    this.openCardInspector(card, null);
  }

  handleDisplayCardClick(slotIndex) {
    const state = this.engine.state;
    if (!state || state.gameOver) return;
    const player = this.engine.getActivePlayer();
    const card = state.display[slotIndex];
    if (!card) return;

    if (!player.isAI && this.activeAction) {
      if (this.activeAction.id === 'cards' && this.activeAction.mode === 'snap') {
        const boost = this.activeAction.xBoost;
        this.activeAction = null;
        this.engine.executeCardsAction({ xBoost: boost, mode: 'snap', snapIndex: slotIndex });
        return;
      }
      if (this.activeAction.id === 'animals' && card.type === 'animal' && this.engine.isActionUpgraded(player, 'animals')) {
        this._toggleAnimalForPlay(player, card, slotIndex);
        return;
      }
      if (this.activeAction.id === 'sponsors' && card.type === 'sponsor' && this.engine.isActionUpgraded(player, 'sponsors')) {
        const str = this.engine.getActionStrength(player, 'sponsors', this.activeAction.xBoost);
        const chk = this.engine.canPlaySponsor(player, card, str, slotIndex);
        if (chk.ok) {
          const boost = this.activeAction.xBoost;
          this.activeAction = null;
          this.engine.executeSponsorsAction({ xBoost: boost, mode: 'play', cardId: card.id, fromDisplayIndex: slotIndex });
          return;
        }
      }
    }

    this.openCardInspector(card, slotIndex);
  }

  _getAvailableEnclosuresAfterPlays(player, card, fromDisplayIndex = null, priorPlays = []) {
    const chk = this.engine.canPlayAnimal(player, card, fromDisplayIndex);
    if (!chk.ok) return [];

    const simUsedSingleIds = new Set();
    const simMultiUsed = new Map();
    const state = this.engine.state;
    for (const p of priorPlays) {
      const bld = player.buildings.find(b => b.id === p.enclosureId);
      if (!bld) continue;
      const pCard = (p.fromDisplayIndex !== null && p.fromDisplayIndex !== undefined)
        ? state.display[p.fromDisplayIndex]
        : player.hand.find(c => c.id === p.cardId);
      if (!pCard) continue;
      if (bld.type.startsWith('enc_')) {
        const isFlockCohab = Boolean(
          pCard.flock &&
          pCard.category === 'herbivore' &&
          bld.occupants.length > 0 &&
          bld.occupants.some(o => o.category === 'herbivore')
        );
        if (!isFlockCohab) {
          simUsedSingleIds.add(bld.id);
        }
      } else if (bld.type === 'petting_zoo') {
        simMultiUsed.set(bld.id, (simMultiUsed.get(bld.id) || 0) + 1);
      } else if (bld.type === 'aviary') {
        simMultiUsed.set(bld.id, (simMultiUsed.get(bld.id) || 0) + (pCard.aviarySlots || 1));
      } else if (bld.type === 'reptile_house') {
        simMultiUsed.set(bld.id, (simMultiUsed.get(bld.id) || 0) + (pCard.reptileSlots || 1));
      } else if (bld.type === 'aquarium_small' || bld.type === 'aquarium_dome') {
        simMultiUsed.set(bld.id, (simMultiUsed.get(bld.id) || 0) + (pCard.seaSlots || 1));
      }
    }

    return chk.enclosures.filter(e => {
      if (e.type.startsWith('enc_')) {
        if (card.flock && card.category === 'herbivore' && e.occupants.length > 0 && e.occupants.some(o => o.category === 'herbivore')) {
          return true;
        }
        return e.occupants.length === 0 && !simUsedSingleIds.has(e.id);
      }
      if (e.type === 'petting_zoo') {
        return (3 - e.occupants.length - (simMultiUsed.get(e.id) || 0)) >= 1;
      }
      if (e.type === 'aviary') {
        return ((e.capacity || 5) - (e.usedSlots || 0) - (simMultiUsed.get(e.id) || 0)) >= (card.aviarySlots || 1);
      }
      if (e.type === 'reptile_house') {
        return ((e.capacity || 5) - (e.usedSlots || 0) - (simMultiUsed.get(e.id) || 0)) >= (card.reptileSlots || 1);
      }
      if (e.type === 'aquarium_small' || e.type === 'aquarium_dome') {
        const cap = e.capacity || (e.type === 'aquarium_dome' ? 5 : 2);
        return (cap - (e.usedSlots || 0) - (simMultiUsed.get(e.id) || 0)) >= (card.seaSlots || 1);
      }
      return false;
    });
  }

  _describeEnclosureChoiceLabel(player, card, enc) {
    if (!enc) return { main: '围栏', meta: '' };
    const map = this.engine.getMap ? this.engine.getMap(player) : null;
    const metaParts = [];
    let main = enc.name || '生态围栏';

    if (enc.type === 'petting_zoo') {
      main = enc.name || '爱宠动物园';
      metaParts.push(`${(enc.occupants || []).length}/3`);
    } else if (['aviary', 'reptile_house', 'aquarium_small', 'aquarium_dome'].includes(enc.type)) {
      const cap = enc.capacity || (enc.type === 'aquarium_small' ? 2 : 5);
      const free = Math.max(0, cap - (enc.usedSlots || 0));
      metaParts.push(`余${free}/${cap}舱`);
    } else if (enc.type && enc.type.startsWith('enc_')) {
      main = enc.name || `${enc.size}格围栏`;
      metaParts.push(`${enc.size}格`);
      if (card && card.flock && card.category === 'herbivore' && enc.occupants && enc.occupants.length > 0) {
        metaParts.push('合住·0占地');
      }
      if (map && map.passiveId === 'observation_tower' && enc.touchesTower) {
        metaParts.push('瞭望塔+2魅');
      }
      if (map && map.passiveId === 'outdoor_areas' && enc.touchesOutdoor) {
        metaParts.push('户外扩+2格');
      }
    }

    if ((enc.waterAdj || 0) > 0) metaParts.push(`水${enc.waterAdj}`);
    if ((enc.rockAdj || 0) > 0) metaParts.push(`岩${enc.rockAdj}`);

    return { main, meta: metaParts.join(' · ') };
  }

  _refreshAnimalSelectionHighlights(player) {
    const act = this.activeAction;
    if (!act || act.id !== 'animals' || !act.selectedPlays || act.selectedPlays.length === 0) {
      this._lastEligibleIds = [];
      this.mapRenderer.setSelectableEnclosures([]);
      return;
    }
    const fIdx = Math.max(0, Math.min(act.focusedPlayIndex || 0, act.selectedPlays.length - 1));
    act.focusedPlayIndex = fIdx;
    const focused = act.selectedPlays[fIdx];
    const otherPlays = act.selectedPlays.filter((_, i) => i !== fIdx);
    const focusedCard = (focused.fromDisplayIndex !== null && focused.fromDisplayIndex !== undefined)
      ? this.engine.state.display[focused.fromDisplayIndex]
      : player.hand.find(c => c.id === focused.cardId);
    if (!focusedCard) {
      this._lastEligibleIds = [];
      this.mapRenderer.setSelectableEnclosures([]);
      return;
    }
    const avail = this._getAvailableEnclosuresAfterPlays(player, focusedCard, focused.fromDisplayIndex ?? null, otherPlays);
    if (avail.length > 0 && !avail.some(e => e.id === focused.enclosureId)) {
      focused.enclosureId = avail[0].id;
    }
    this._lastEligibleIds = avail.map(e => e.id);
    this.mapRenderer.setSelectableEnclosures(this._lastEligibleIds, focused.enclosureId);
  }

  _toggleAnimalForPlay(player, card, fromDisplayIndex = null) {
    const act = this.activeAction;
    if (!act || act.id !== 'animals') return;

    const existingIdx = act.selectedPlays.findIndex(p => p.cardId === card.id);
    if (existingIdx >= 0) {
      act.selectedPlays.splice(existingIdx, 1);
      act.focusedPlayIndex = Math.max(0, Math.min(act.focusedPlayIndex || 0, Math.max(0, act.selectedPlays.length - 1)));
      act.selectHint = '';
      this._refreshAnimalSelectionHighlights(player);
      this.onStateUpdated(this.engine.state);
      return;
    }

    const baseStr = this.engine.getActionStrength(player, 'animals', 0);
    let str = baseStr + (act.xBoost || 0);
    if (str < 2) {
      const needBoost = this.engine.getMinXBoostForStrength
        ? this.engine.getMinXBoostForStrength(player, 'animals', 2)
        : Math.max(0, 2 - baseStr);
      if (player.xTokens >= needBoost) {
        act.xBoost = needBoost;
        str = baseStr + act.xBoost;
      } else {
        act.selectHint = `动物行动基础强度 ${baseStr}，需至少 ${needBoost} 枚 X 标记增强至强度 2+（当前 ${player.xTokens}）`;
        this.onStateUpdated(this.engine.state);
        return;
      }
    }

    const maxAni = str >= 5 ? 2 : str >= 2 ? 1 : 0;
    if (maxAni === 0) return;

    const chk = this.engine.canPlayAnimal(player, card, fromDisplayIndex);
    if (!chk.ok) {
      act.selectHint = `无法引进「${card.name}」：${stripEmojisPlain(chk.reason)}`;
      this.onStateUpdated(this.engine.state);
      return;
    }

    // 达到本回合可选上限时，模拟替换最早选中的 1 只动物后再做联合资源与围栏校验
    const basePlays = act.selectedPlays.length >= maxAni
      ? act.selectedPlays.slice(1)
      : [...act.selectedPlays];

    // 联合金币校验：已选动物总费用 + 新动物费用 <= player.coins
    const state = this.engine.state;
    let usedCoins = 0;
    for (const p of basePlays) {
      const prevCard = (p.fromDisplayIndex !== null && p.fromDisplayIndex !== undefined)
        ? state.display[p.fromDisplayIndex]
        : player.hand.find(c => c.id === p.cardId);
      if (prevCard) {
        usedCoins += this.engine.getAnimalCost(player, prevCard, p.fromDisplayIndex ?? null);
      }
    }
    if (usedCoins + chk.cost > player.coins) {
      act.selectHint = `金币不足，无法同时引进「${card.name}」（共需 ${usedCoins + chk.cost}，当前 ${player.coins}）`;
      this.onStateUpdated(this.engine.state);
      return;
    }

    // 联合围栏与多舱位场馆容量校验（绝不强行复用已占满的单格围栏）
    const availableEnclosures = this._getAvailableEnclosuresAfterPlays(player, card, fromDisplayIndex, basePlays);
    if (availableEnclosures.length === 0) {
      act.selectHint = `空围栏不足，无法同时引进「${card.name}」`;
      this.onStateUpdated(this.engine.state);
      return;
    }

    const chosenEnc = availableEnclosures[0];
    act.selectedPlays = [
      ...basePlays,
      {
        cardId: card.id,
        enclosureId: chosenEnc.id,
        fromDisplayIndex
      }
    ];
    act.focusedPlayIndex = act.selectedPlays.length - 1;
    act.selectHint = '';

    this._lastEligibleIds = availableEnclosures.map(e => e.id);
    this.mapRenderer.setSelectableEnclosures(this._lastEligibleIds, chosenEnc.id);
    if (this.mapRenderer.focusBuildingInView) {
      this.mapRenderer.focusBuildingInView(chosenEnc);
    }
    this.onStateUpdated(this.engine.state);
  }

  stageAnimalForIntroduction(card, fromDisplayIndex = null) {
    const state = this.engine.state;
    if (!state || state.gameOver || !card) return false;
    const player = this.engine.getActivePlayer();
    if (!player || player.isAI || state.pendingQueue.length > 0 || this._summaryBlockingTurn) return false;

    const useChk = this.engine.canUseActionCardNow
      ? this.engine.canUseActionCardNow(player, 'animals')
      : { ok: true };
    if (!useChk.ok) return false;

    const baseStr = this.engine.getActionStrength(player, 'animals', 0);
    const needBoost = this.engine.getMinXBoostForStrength
      ? this.engine.getMinXBoostForStrength(player, 'animals', 2)
      : Math.max(0, 2 - baseStr);

    if (!this.activeAction || this.activeAction.id !== 'animals') {
      this.selectActionCard('animals');
    }
    if (!this.activeAction || this.activeAction.id !== 'animals') return false;

    this.stageMode = 'zoo';
    this.viewingPlayerId = player.id;
    this.mapRenderer.setViewingPlayer(player.id);
    this._syncStageVisibility();

    const act = this.activeAction;
    act.xBoost = Math.min(player.xTokens, Math.max(act.xBoost || 0, needBoost));

    const existingIdx = (act.selectedPlays || []).findIndex(p => p.cardId === card.id);
    if (existingIdx >= 0) {
      act.focusedPlayIndex = existingIdx;
      act.selectHint = '';
      this._refreshAnimalSelectionHighlights(player);
    } else {
      this._toggleAnimalForPlay(player, card, fromDisplayIndex);
    }

    const staged = (act.selectedPlays || []).find(p => p.cardId === card.id);
    const bld = staged ? player.buildings.find(b => b.id === staged.enclosureId) : null;
    if (bld && this.mapRenderer.focusBuildingInView) {
      this.mapRenderer.focusBuildingInView(bld);
    }
    this.onStateUpdated(this.engine.state);
    return true;
  }

  // ==========================================================================
  // 卡牌高清放大检视与一键快捷打出
  // ==========================================================================
  openCardInspector(card, displaySlotIndex = null, options = {}) {
    const modal = document.getElementById('inspect-modal');
    const content = document.getElementById('inspect-content');
    const actions = document.getElementById('inspect-actions');
    const player = this.engine.getActivePlayer();

    const inEnclosure = Boolean(options.inEnclosure);
    const candidates = Array.isArray(options.candidateAnimals) ? options.candidateAnimals : [];
    const discountedCost = card.type === 'animal' && !inEnclosure
      ? this.engine.getAnimalCost(player, card, displaySlotIndex)
      : card.cost;

    const switcherHTML = candidates.length > 1
      ? `<div class="inspect-animal-switcher">
           <span class="switcher-label">${svgIcon('animals', 'ico-gold', 12)} 同区物种 (${candidates.length})</span>
           <div class="switcher-pills">
             ${candidates.map((entry, i) => {
               const ani = entry.animal || entry;
               const active = ani.id === card.id;
               return `
                 <button type="button" class="switcher-animal-pill ${active ? 'active' : ''}" data-cand-idx="${i}" title="${ani.name}">
                   <span class="switcher-thumb"><img src="${resolveArtUrl(ani.photoUrl)}" alt="${ani.name}" /></span>
                   <span>${ani.name}</span>
                 </button>
               `;
             }).join('')}
           </div>
         </div>`
      : '';

    const pack = this.engine.getPack();
    content.innerHTML = `${switcherHTML}${renderCardHTML(card, { pack, discountedCost })}`;

    if (candidates.length > 1) {
      content.querySelectorAll('.switcher-animal-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          const picked = candidates[Number(btn.dataset.candIdx)];
          if (!picked) return;
          const nextAni = picked.animal || picked;
          const nextBld = picked.bld;
          this.openCardInspector(nextAni, null, {
            inEnclosure: true,
            enclosureName: (nextBld && nextBld.name) || options.enclosureName || '生态围栏',
            candidateAnimals: candidates
          });
        });
      });
    }

    let quickBtnHTML = '';
    const terms = pack.preset.terms;
    const isStagedAnimal = Boolean(
      !inEnclosure &&
      card.type === 'animal' &&
      this.activeAction &&
      this.activeAction.id === 'animals' &&
      (this.activeAction.selectedPlays || []).some(p => p.cardId === card.id)
    );

    if (inEnclosure) {
      quickBtnHTML = `<span class="brass-pill" style="margin-right:auto;">${svgIcon('animals', 'ico-emerald', 13)} 已入驻园区 · ${options.enclosureName || '生态围栏'}</span>`;
    } else if (!player.isAI && this.engine.state.pendingQueue.length === 0 && !this._summaryBlockingTurn) {
      if (card.type === 'animal') {
        if (isStagedAnimal) {
          quickBtnHTML = `
            <span class="brass-pill" style="margin-right:auto;">${svgIcon('check', 'ico-emerald', 12)} 已在引进队列</span>
            <button id="btn-back-stage-ani" class="brass-btn gold-cta">${svgIcon('animals', 'ico-ivory', 14)} 返回园区选围栏 / 确认</button>
          `;
        } else {
          const useChk = this.engine.canUseActionCardNow
            ? this.engine.canUseActionCardNow(player, 'animals')
            : { ok: true };
          const chk = this.engine.canPlayAnimal(player, card, displaySlotIndex);
          const baseStr = this.engine.getActionStrength(player, 'animals', 0);
          const needBoost = this.engine.getMinXBoostForStrength
            ? this.engine.getMinXBoostForStrength(player, 'animals', 2)
            : Math.max(0, 2 - baseStr);
          const curBoost = (this.activeAction && this.activeAction.id === 'animals') ? (this.activeAction.xBoost || 0) : 0;
          const extraBoostNeeded = Math.max(0, needBoost - curBoost);
          if (!useChk.ok) {
            quickBtnHTML = `<span style="font-size:12px;color:#fca5a5;align-self:center;">${formatGameText(useChk.reason, 'dark', 11)}</span>`;
          } else if (!chk.ok) {
            quickBtnHTML = `<span style="font-size:12px;color:#fca5a5;align-self:center;">${formatGameText(chk.reason, 'dark', 11)}</span>`;
          } else if (player.xTokens < needBoost) {
            quickBtnHTML = `<span style="font-size:12px;color:#fca5a5;align-self:center;">动物行动基础强度 ${baseStr}，需至少 ${needBoost} 枚 X 标记增强至强度 2+（当前 ${player.xTokens}）</span>`;
          } else {
            quickBtnHTML = `<button id="btn-stage-animal" class="brass-btn gold-cta">${svgIcon('animals', 'ico-ivory', 14)} 选围栏引进 (-${chk.cost} ${terms.coin}${extraBoostNeeded > 0 ? ` · 自动 +${extraBoostNeeded} X` : ''} · ${chk.enclosures.length} 处可选)</button>`;
          }
        }
      } else if (card.type === 'sponsor' && (displaySlotIndex === null || this.engine.isActionUpgraded(player, 'sponsors'))) {
        const useChk = this.engine.canUseActionCardNow
          ? this.engine.canUseActionCardNow(player, 'sponsors')
          : { ok: true };
        const baseStr = this.engine.getActionStrength(player, 'sponsors', 0);
        const upg = this.engine.isActionUpgraded(player, 'sponsors');
        const effLimit = upg ? baseStr + 1 : baseStr;
        const needBoost = Math.max(0, card.level - effLimit);
        const chk = this.engine.canPlaySponsor(player, card, baseStr + needBoost, displaySlotIndex);
        if (!useChk.ok) {
          quickBtnHTML = `<span style="font-size:12px;color:#fca5a5;align-self:center;">${formatGameText(useChk.reason, 'dark', 11)}</span>`;
        } else if (chk.ok && player.xTokens >= needBoost) {
          quickBtnHTML = `<button id="btn-quick-play" class="brass-btn gold-cta">${svgIcon('sponsors', 'ico-ivory', 14)} 立即打出赞助商${displaySlotIndex !== null ? ` (收藏夹#${displaySlotIndex + 1})` : ''}${needBoost ? ` (-${needBoost} X)` : ''}</button>`;
        } else {
          quickBtnHTML = `<span style="font-size:12px;color:#fca5a5;align-self:center;">${formatGameText(chk.reason || '赞助商强度不足', 'dark', 11)}</span>`;
        }
      } else if (displaySlotIndex === null && card.type === 'project') {
        quickBtnHTML = `<button id="btn-quick-assoc" class="brass-btn gold-cta">${svgIcon('association', 'ico-ivory', 14)} 前往协会版图查看支持条件</button>`;
      }
    }

    actions.innerHTML = `
      ${quickBtnHTML}
      <button id="btn-close-inspect" class="brass-btn">关闭</button>
    `;

    modal.classList.remove('hidden');

    document.getElementById('btn-close-inspect').addEventListener('click', () => {
      modal.classList.add('hidden');
    });

    const backStageBtn = document.getElementById('btn-back-stage-ani');
    if (backStageBtn) {
      backStageBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
        if (this.activeAction && this.activeAction.id === 'animals') {
          const idx = (this.activeAction.selectedPlays || []).findIndex(p => p.cardId === card.id);
          if (idx >= 0) {
            this.activeAction.focusedPlayIndex = idx;
          }
          this.stageMode = 'zoo';
          this.viewingPlayerId = player.id;
          this.mapRenderer.setViewingPlayer(player.id);
          this._syncStageVisibility();
          this._refreshAnimalSelectionHighlights(player);
          const staged = idx >= 0 ? this.activeAction.selectedPlays[idx] : null;
          const bld = staged ? player.buildings.find(b => b.id === staged.enclosureId) : null;
          if (bld && this.mapRenderer.focusBuildingInView) {
            this.mapRenderer.focusBuildingInView(bld);
          }
          this.onStateUpdated(this.engine.state);
        }
      });
    }

    const stageAniBtn = document.getElementById('btn-stage-animal');
    if (stageAniBtn) {
      stageAniBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
        this.stageAnimalForIntroduction(card, displaySlotIndex);
      });
    }

    const qPlay = document.getElementById('btn-quick-play');
    if (qPlay) {
      qPlay.addEventListener('click', () => {
        modal.classList.add('hidden');
        this.activeAction = null;
        if (card.type === 'sponsor') {
          const baseStr = this.engine.getActionStrength(player, 'sponsors', 0);
          const upg = this.engine.isActionUpgraded(player, 'sponsors');
          const boost = Math.max(0, card.level - (upg ? baseStr + 1 : baseStr));
          this.engine.executeSponsorsAction({
            xBoost: boost,
            mode: 'play',
            cardId: card.id,
            fromDisplayIndex: displaySlotIndex
          });
        }
      });
    }

    const qAssoc = document.getElementById('btn-quick-assoc');
    if (qAssoc) {
      qAssoc.addEventListener('click', () => {
        modal.classList.add('hidden');
        this.selectActionCard('association');
      });
    }
  }

  // ==========================================================================
  // 人类玩家待决交互弹窗 (起手6选4 / 升级行动卡 / 里程碑 / 抽牌留牌 / 机敏)
  // ==========================================================================
  _renderDecisionModal(state, batchInfo = null) {
    const modal = document.getElementById('decision-modal');
    if (!state.pendingQueue || state.pendingQueue.length === 0) {
      modal.classList.add('hidden');
      this.activeDecisionId = null;
      return;
    }

    const item = state.pendingQueue[0];
    // 原生 2.5D 沙盘免费建造绝不弹出 #decision-modal，交由 #free-build-banner + 沙盘蓝图原位处理
    if (!item || item.type === 'free_map_build') {
      modal.classList.add('hidden');
      this.activeDecisionId = null;
      return;
    }

    const player = this.engine.getPlayer(item.playerId);
    if (!player) {
      modal.classList.add('hidden');
      this.activeDecisionId = null;
      return;
    }
    modal.classList.remove('hidden');

    const cardBox = modal.querySelector('.decision-card');
    const isSameDecision = this.activeDecisionId === item.id;
    const savedModalScroll = isSameDecision && cardBox ? cardBox.scrollTop : 0;

    if (!isSameDecision) {
      this.activeDecisionId = item.id;
      this.decisionSelection = new Set();
    }

    // 连续待决队列元信息条 (#decision-meta-bar) + 一句话白话来源说明 (#decision-context-note)
    const batch = batchInfo || this._syncDecisionBatch(state);
    const srcMeta = this._getDecisionSourceMeta(item, state.pendingQueue);
    const metaBar = document.getElementById('decision-meta-bar');
    const contextNoteEl = document.getElementById('decision-context-note');
    if (metaBar) {
      const showQueueStep = batch.total > 1 || state.pendingQueue.length > 1;
      const showBar = srcMeta.alwaysShowBadge || showQueueStep;
      if (showBar) {
        const nextItem = state.pendingQueue.length > 1 ? state.pendingQueue[1] : null;
        const nextShort = nextItem ? this._getDecisionSourceMeta(nextItem, state.pendingQueue).shortLabel : '';
        metaBar.innerHTML = `
          <span class="decision-source-pill is-${srcMeta.tone}">${svgIcon(srcMeta.icon, '', 11)} ${srcMeta.badge}</span>
          ${showQueueStep ? `
            <span class="decision-step-pill">
              <span>连续结算 · 第 <strong>${batch.step} / ${batch.total}</strong> 步</span>
              ${nextShort ? `<span class="decision-next-hint">下一步：${nextShort}</span>` : ''}
            </span>
          ` : ''}
        `;
        metaBar.classList.remove('hidden');
      } else {
        metaBar.classList.add('hidden');
        metaBar.innerHTML = '';
      }
    }
    if (contextNoteEl) {
      if (srcMeta.contextNote) {
        contextNoteEl.innerHTML = formatGameText(srcMeta.contextNote, 'dark', 11);
        contextNoteEl.classList.remove('hidden');
      } else {
        contextNoteEl.classList.add('hidden');
        contextNoteEl.innerHTML = '';
      }
    }

    document.getElementById('decision-title').innerHTML = formatGameText(item.title || '请选择', 'dark', 16);
    const body = document.getElementById('decision-body');
    const footer = document.getElementById('decision-footer');
    body.innerHTML = '';
    footer.innerHTML = '';
    footer.classList.remove('hidden');
    if (cardBox) {
      cardBox.classList.toggle('is-upgrade-modal', item.type === 'upgrade_action');
    }

    // 类型A：选牌类 (对 exactNeed 做 Math.min 安全钳制，杜绝牌库/手牌不足导致按钮永久灰掉)
    if (['initial_draft', 'pick_drawn_cards', 'discard_to_limit', 'pouch_cards', 'sunbathing_cards'].includes(item.type)) {
      const cards = item.type === 'pick_drawn_cards' ? (item.candidates || []) : (player.hand || []);
      const rawExact = item.keepCount || item.discardCount || null;
      const exactNeed = rawExact !== null ? Math.min(rawExact, cards.length) : null;
      const maxOptional = item.maxCount !== null && item.maxCount !== undefined ? Math.min(item.maxCount, cards.length) : null;

      // 清理已不在候选列表中的旧选中项
      const validIds = new Set(cards.map(c => c.id));
      for (const id of [...this.decisionSelection]) {
        if (!validIds.has(id)) this.decisionSelection.delete(id);
      }

      const newCardIdSet = (item.type === 'discard_to_limit' && Array.isArray(item.newCardIds) && item.newCardIds.length > 0)
        ? new Set(item.newCardIds)
        : null;

      if (cards.length === 0) {
        body.innerHTML = `<p style="font-size:12.5px;color:var(--text-cream);">当前没有可选卡牌，点击下方按钮即可继续回合。</p>`;
      } else {
        const pack = this.engine.getPack();
        const newHintHTML = newCardIdSet
          ? `<p class="decision-subtitle">${svgIcon('cards', 'inline-ico ico-gold', 12)} 提示：带「本轮新抓」角标为刚抓到的卡牌，你可任意勾选弃置旧手牌或新抓卡牌</p>`
          : '';
        body.innerHTML = `
          ${newHintHTML}
          <div class="decision-cards-grid">
            ${cards.map(c => {
              const cardHTML = renderCardHTML(c, {
                pack,
                selected: this.decisionSelection.has(c.id),
                discountedCost: c.type === 'animal' ? this.engine.getAnimalCost(player, c, null) : c.cost
              });
              if (newCardIdSet) {
                return `<div class="decision-card-cell">${newCardIdSet.has(c.id) ? '<span class="decision-new-pill">本轮新抓</span>' : ''}${cardHTML}</div>`;
              }
              return cardHTML;
            }).join('')}
          </div>
        `;

        body.querySelectorAll('.ark-card').forEach(el => {
          el.addEventListener('click', () => {
            const cid = el.dataset.cardId;
            if (this.decisionSelection.has(cid)) {
              this.decisionSelection.delete(cid);
            } else {
              const cap = exactNeed || maxOptional || 99;
              if (cap === 1) {
                this.decisionSelection.clear();
              } else if (this.decisionSelection.size >= cap) {
                const oldest = this.decisionSelection.values().next().value;
                if (oldest !== undefined) this.decisionSelection.delete(oldest);
              }
              this.decisionSelection.add(cid);
            }
            this._renderDecisionModal(this.engine.state);
          });
        });
      }

      const canSubmit = cards.length === 0
        ? true
        : exactNeed !== null
          ? this.decisionSelection.size === exactNeed
          : (maxOptional === null || this.decisionSelection.size <= maxOptional);

      footer.innerHTML = `
        ${maxOptional !== null && cards.length > 0 ? `<button id="btn-dec-skip" class="brass-btn">跳过不发动</button>` : ''}
        <button id="btn-dec-ok" class="brass-btn gold-cta" ${canSubmit ? '' : 'disabled'}>
          ${svgIcon('check', 'ico-ivory', 14)} ${cards.length === 0 ? '确认并继续' : `确认选择 (${this.decisionSelection.size}${exactNeed !== null ? `/${exactNeed}` : ''})`}
        </button>
      `;

      const skipBtn = document.getElementById('btn-dec-skip');
      if (skipBtn) {
        skipBtn.addEventListener('click', () => {
          this.engine.resolvePendingDecision(item.id, { selectedIds: [] });
        });
      }
      document.getElementById('btn-dec-ok').addEventListener('click', () => {
        this.engine.resolvePendingDecision(item.id, { selectedIds: [...this.decisionSelection] });
      });
    }

    // 类型B：升级行动卡 (上下列表 + 升级前后左右陈列 + 独立新卡图 + 每行内联选中/确认交互)
    else if (item.type === 'upgrade_action') {
      const canUpg = this.engine.canUpgradeMore(player);
      const maxUpg = this.engine.getMaxUpgrades();
      const unupgraded = canUpg ? Object.keys(player.actionUpgrades).filter(k => !player.actionUpgrades[k]) : [];
      if (unupgraded.length === 0) {
        body.innerHTML = `
          <div class="decision-choice-list">
            <button id="btn-upg-comp" class="assoc-token-btn" style="flex:1;min-width:240px;border-color:var(--brass-gold);">
              <div class="title-with-ico" style="font-size:14px;color:var(--brass-bright);margin-bottom:4px;">
                ${svgIcon('coin', 'ico-gold', 15)} 已达行动卡升级上限 (${player.upgradeCount}/${maxUpg})，领取 +4 金币补偿
              </div>
              <div style="font-size:11.5px;color:var(--text-cream);font-weight:500;">当前规则最多可升级 ${maxUpg} 张行动卡，点击立即领取 +4 金币并继续对局。</div>
            </button>
          </div>
        `;
        document.getElementById('btn-upg-comp').addEventListener('click', () => {
          this.engine.resolvePendingDecision(item.id, { actionId: null });
        });
      } else {
        const pack = this.engine.getPack();
        const orderedUnupgraded = player.actionOrder.filter(k => !player.actionUpgrades[k]);
        const alreadyUpgraded = player.actionOrder.filter(k => player.actionUpgrades[k]);

        const curSel = [...this.decisionSelection][0] || null;
        if (curSel && !orderedUnupgraded.includes(curSel)) {
          this.decisionSelection.clear();
        }
        const selectedActId = [...this.decisionSelection][0] || null;

        const upgradedChipsHTML = alreadyUpgraded.length > 0
          ? alreadyUpgraded.map(aid => {
              const ad = pack.actionDefs[aid] || { name: aid };
              return `<span class="upg-done-chip">${svgIcon('check', 'ico-emerald', 10)} ${ad.name} II</span>`;
            }).join('')
          : `<span class="upg-none-chip">尚未升级任何行动卡</span>`;

        const rowsHTML = orderedUnupgraded.map(actId => {
          const d = pack.actionDefs[actId] || { name: actId, lvl1Desc: '', lvl2Desc: '' };
          const slot = player.actionOrder.indexOf(actId) + 1;
          const effStr = this.engine.getActionStrength(player, actId, 0);
          const tok = (player.actionTokens && player.actionTokens[actId]) || {};
          const isSelected = selectedActId === actId;

          const tokPills = [];
          if (tok.multiplier) tokPills.push(`<span class="upg-tok-pill is-mult">${svgIcon('multiplier', '', 9)} ×2</span>`);
          if (tok.constriction) tokPills.push(`<span class="upg-tok-pill is-constrict">${svgIcon('constriction', '', 9)} -2</span>`);
          if (tok.venom) tokPills.push(`<span class="upg-tok-pill is-venom">${svgIcon('venom', '', 9)} 毒</span>`);

          const l1ArtHTML = d.lvl1Art
            ? `<img src="${resolveArtUrl(d.lvl1Art)}" alt="${d.name} I" loading="eager" />`
            : '';
          const l2ArtHTML = d.lvl2Art
            ? `<img src="${resolveArtUrl(d.lvl2Art)}" alt="${d.name} II" loading="eager" />`
            : '';
          const badgesHTML = Array.isArray(d.upgradeBadges) && d.upgradeBadges.length
            ? `<div class="upg-delta-chips">${d.upgradeBadges.map(b => `<span class="upg-delta-chip">${svgIcon('check', '', 9)} ${b}</span>`).join('')}</div>`
            : '';

          const actionRailHTML = isSelected
            ? `
              <button type="button" class="brass-btn gold-cta btn-upg-row-confirm" data-confirm-act="${actId}">
                ${svgIcon('check', 'ico-ivory', 14)} <span>确认升级</span>
              </button>
              <button type="button" class="btn-upg-row-cancel" data-cancel-act="${actId}">取消重选</button>
            `
            : `
              <button type="button" class="brass-btn btn-upg-row-select" data-select-act="${actId}">
                <span>选择此卡</span>
              </button>
            `;

          return `
            <div class="upg-row ${isSelected ? 'is-selected' : ''}" data-upg-row="${actId}" role="button" tabindex="0" aria-pressed="${isSelected ? 'true' : 'false'}">
              <div class="upg-half is-lvl1">
                <div class="upg-half-head">
                  <span class="upg-lvl-badge is-l1">I 级 · 当前</span>
                  <span class="upg-card-title">${svgIcon(actId, 'ico-sky', 14)} <strong>${d.name} I</strong></span>
                  <span class="upg-slot-pill">当前 #${slot} 槽 (强度 ${effStr})</span>
                  ${tokPills.join('')}
                </div>
                <div class="upg-half-body">
                  <div class="upg-art-box is-l1">
                    ${l1ArtHTML}
                    <span class="upg-roman-watermark" aria-hidden="true">I</span>
                  </div>
                  <div class="upg-desc-box">
                    <p class="upg-desc-txt">${formatGameText(d.lvl1Desc, 'dark', 11)}</p>
                  </div>
                </div>
              </div>

              <div class="upg-bridge" aria-hidden="true">
                <div class="upg-bridge-medallion">
                  ${svgIcon('upgrade', '', 13)}
                  <span>I → II</span>
                </div>
              </div>

              <div class="upg-half is-lvl2">
                <div class="upg-half-head">
                  <span class="upg-lvl-badge is-l2">${svgIcon('upgrade', '', 10)} II 级 · 升级后</span>
                  <span class="upg-card-title">${svgIcon(actId, 'ico-gold', 14)} <strong>${d.name} II</strong></span>
                </div>
                <div class="upg-half-body">
                  <div class="upg-art-box is-l2">
                    ${l2ArtHTML}
                    <span class="upg-roman-watermark" aria-hidden="true">II</span>
                  </div>
                  <div class="upg-desc-box">
                    ${badgesHTML}
                    <p class="upg-desc-txt is-l2">${formatGameText(d.lvl2Desc, 'dark', 11)}</p>
                  </div>
                </div>
              </div>

              <div class="upg-row-actions">
                ${actionRailHTML}
              </div>
            </div>
          `;
        }).join('');

        body.innerHTML = `
          <div class="upg-status-bar">
            <div class="upg-status-left">
              <span class="upg-quota-pill">第 ${player.upgradeCount + 1} / ${maxUpg} 张升级 · 原版 5 选 4</span>
              <span class="upg-done-group"><span class="upg-done-label">已升 II 级：</span>${upgradedChipsHTML}</span>
            </div>
            <span class="upg-hint-txt">点击行选中对比 · 在该行右侧直接确认</span>
          </div>
          <div class="upg-rows-list">${rowsHTML}</div>
        `;

        const selectRow = actId => {
          if (!actId || this.decisionSelection.has(actId)) return;
          this.decisionSelection.clear();
          this.decisionSelection.add(actId);
          this._renderDecisionModal(this.engine.state);
        };

        body.querySelectorAll('.upg-row').forEach(row => {
          const aid = row.dataset.upgRow;
          row.addEventListener('click', e => {
            if (e.target.closest('.btn-upg-row-confirm, .btn-upg-row-cancel, .btn-upg-row-select')) return;
            selectRow(aid);
          });
          row.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              selectRow(aid);
            }
          });
        });

        body.querySelectorAll('.btn-upg-row-select').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            selectRow(btn.dataset.selectAct);
          });
        });

        body.querySelectorAll('.btn-upg-row-cancel').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            this.decisionSelection.clear();
            this._renderDecisionModal(this.engine.state);
          });
        });

        body.querySelectorAll('.btn-upg-row-confirm').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            this.engine.resolvePendingDecision(item.id, { actionId: btn.dataset.confirmAct });
          });
        });
      }
    }

    // 类型C：保护轨里程碑选择（2 点二选一 / 5 & 8 点公共抢占限量板块 + 保底 +5 金币）
    else if (item.type === 'milestone_choice') {
      const canUpg = this.engine.canUpgradeMore(player);
      const maxUpg = this.engine.getMaxUpgrades();
      const workersFull = player.totalWorkers >= 4;
      const msMatch = String(item.title || '').match(/(2|5|8)\s*点/);
      const msKey = item.milestoneKey || (msMatch ? `c${msMatch[1]}` : null);
      const msThreshold = item.milestone || (msKey === 'c8' ? 8 : msKey === 'c5' ? 5 : msKey === 'c2' ? 2 : (msMatch ? Number(msMatch[1]) : (player.conservation >= 8 ? 8 : player.conservation >= 5 ? 5 : 2)));
      const publicTiles = (msKey === 'c5' || msKey === 'c8')
        ? (Array.isArray(item.tiles) ? item.tiles : (state.conservationBonusTiles && state.conservationBonusTiles[msKey]) || null)
        : null;

      if (publicTiles && publicTiles.length > 0) {
        const tilesHTML = publicTiles.map(tile => {
          const isClaimed = Boolean(tile.claimedBy);
          const owner = isClaimed ? this.engine.getPlayer(tile.claimedBy) : null;
          const ownerShort = owner ? this._shortPlayerName(owner.name) : '对手';
          const titleTxt = tile.name || tile.title || tile.id;
          const descTxt = formatGameText(tile.desc || '', 'dark', 11);
          const icoKey = this._getBonusTileIconKey(tile);
          if (isClaimed) {
            return `
              <button type="button" class="assoc-token-btn milestone-opt-card is-claimed-tile" disabled>
                <div class="ms-card-top">
                  <span class="ms-cat-pill is-claimed">已被抢走</span>
                  <span class="ms-quota-tag ms-claimed-owner">
                    ${owner ? `<span class="bt-owner-dot" style="background:${owner.color}"></span>` : ''}
                    <span>已被 ${ownerShort} 抢走</span>
                  </span>
                </div>
                <div class="ms-card-hero">
                  <span class="ms-ico-medallion is-claimed">${svgIcon(icoKey, '', 18)}</span>
                  <strong class="ms-card-title is-struck">${titleTxt}</strong>
                </div>
                <p class="ms-card-desc">${descTxt}</p>
                <div class="ms-card-cta is-disabled">
                  <span>${svgIcon('lock', '', 10)} 已被对手领走</span>
                </div>
              </button>
            `;
          }
          return `
            <button type="button" class="assoc-token-btn milestone-opt-card is-perm btn-ms-pick" data-opt="${tile.id}">
              <div class="ms-card-top">
                <span class="ms-cat-pill is-perm">抢占 · 拿走即移除</span>
                <span class="ms-quota-tag">限量 1 枚</span>
              </div>
              <div class="ms-card-hero">
                <span class="ms-ico-medallion is-perm">${svgIcon(icoKey, 'ico-gold', 18)}</span>
                <strong class="ms-card-title">${titleTxt}</strong>
              </div>
              <p class="ms-card-desc">${descTxt}</p>
              <div class="ms-card-cta">
                <span>点击立即抢占</span>
                ${svgIcon('arrow_right', 'ico-gold', 10)}
              </div>
            </button>
          `;
        }).join('');

        const coinsFallbackHTML = `
          <button type="button" class="assoc-token-btn milestone-opt-card is-instant btn-ms-pick" data-opt="coins5">
            <div class="ms-card-top">
              <span class="ms-cat-pill is-instant">保底 · 不限量</span>
              <span class="ms-quota-tag">始终可用</span>
            </div>
            <div class="ms-card-hero">
              <span class="ms-ico-medallion is-instant">${svgIcon('coin', 'ico-gold', 18)}</span>
              <strong class="ms-card-title">领取 +5 金币赞助</strong>
            </div>
            <p class="ms-card-desc">不抢占公共板块，直接领取 +5 枚金币保底奖励（任何时候均可选）</p>
            <div class="ms-card-cta">
              <span>点击立即领取</span>
              ${svgIcon('arrow_right', 'ico-gold', 10)}
            </div>
          </button>
        `;

        body.innerHTML = `
          <div class="unlock-progress-bar milestone-progress-bar">
            <span class="title-with-ico">
              ${svgIcon('conservation', 'ico-emerald', 13)}
              <span>当前保护点数 <strong>${player.conservation}</strong></span>
              <span class="ms-threshold-pill">${msThreshold} 点里程碑</span>
            </span>
            <span class="unlock-progress-hint">公共板块先到先得（拿走即全员移除），亦可改领 +5 金币</span>
          </div>
          <div class="milestone-choice-grid">
            ${tilesHTML}
            ${coinsFallbackHTML}
          </div>
        `;
      } else {
        const labels = {
          upgrade: !canUpg
            ? { icon: 'coin', tone: 'ico-gold', cat: '即时收益', catTone: 'is-instant', quota: `已满 ${player.upgradeCount}/${maxUpg}`, title: `升级已达上限：改领 +4 金币`, sub: `原版全局最多升级 ${maxUpg} 张行动卡，点击立即领取 +4 金币补偿` }
            : { icon: 'upgrade', tone: 'ico-gold', cat: '永久强化', catTone: 'is-perm', quota: `配额 ${player.upgradeCount}/${maxUpg}`, title: '升级 1 张行动卡 (I → II)', sub: `翻转任意 1 张行动卡解锁强力 II 级能力，永久提升后续行动效率` },
          worker: workersFull
            ? { icon: 'coin', tone: 'ico-gold', cat: '即时收益', catTone: 'is-instant', quota: '已满 4/4', title: '员工已满 4 名：改领 +4 金币', sub: '协会员工已达上限 4 名，点击立即领取 +4 金币补偿' }
            : { icon: 'worker', tone: 'ico-emerald', cat: '永久人力', catTone: 'is-worker', quota: `当前 ${player.totalWorkers}/4`, title: '招募 1 名新协会员工', sub: '永久增加 1 名立即可用的协会员工，拓展单轮协会执行次数' },
          coins5:         { icon: 'coin',       tone: 'ico-gold',   cat: '即时收益', catTone: 'is-instant', quota: '立即可用', title: '领取 +5 金币赞助',          sub: '立即补充 5 枚金币，缓解建造与引进动物资金压力' },
          coins5_x:       { icon: 'xtoken',     tone: 'ico-violet', cat: '即时收益', catTone: 'is-instant', quota: '立即可用', title: '领取 +5 金币与 +1 X 标记',  sub: '立即获得 5 金币与 1 枚 X 增强标记，灵活拉升关键行动强度' },
          rep2_draw1:     { icon: 'reputation', tone: 'ico-sky',    cat: '即时收益', catTone: 'is-instant', quota: '立即可用', title: '获得 +2 声望并抽 1 张牌',   sub: '立即提升 2 级国际声望并从牌库抽 1 张牌，扩大收藏夹触及范围' },
          appeal3_coins3: { icon: 'appeal',     tone: 'ico-gold',   cat: '即时收益', catTone: 'is-instant', quota: '立即可用', title: '获得 +3 魅力与 +3 金币',    sub: '立即提升 3 点魅力值并补充 3 枚金币，提高咖啡休息门票收入' }
        };
        const opts = (item.options || []).filter(opt => labels[opt]);
        const isTwoCol = msKey === 'c2' || opts.length === 2;
        body.innerHTML = `
          <div class="unlock-progress-bar milestone-progress-bar">
            <span class="title-with-ico">
              ${svgIcon('conservation', 'ico-emerald', 13)}
              <span>当前保护点数 <strong>${player.conservation}</strong></span>
              <span class="ms-threshold-pill">${msThreshold} 点里程碑</span>
            </span>
            <span class="unlock-progress-hint">点击任意 1 项立即领取（${isTwoCol ? '二选一' : '三选一'}）</span>
          </div>
          <div class="milestone-choice-grid ${isTwoCol ? 'is-two-col' : ''}">
            ${opts.map(opt => {
              const info = labels[opt];
              return `
                <button type="button" class="assoc-token-btn milestone-opt-card ${info.catTone} btn-ms-pick" data-opt="${opt}">
                  <div class="ms-card-top">
                    <span class="ms-cat-pill ${info.catTone}">${info.cat}</span>
                    <span class="ms-quota-tag">${info.quota}</span>
                  </div>
                  <div class="ms-card-hero">
                    <span class="ms-ico-medallion ${info.catTone}">${svgIcon(info.icon, info.tone, 18)}</span>
                    <strong class="ms-card-title">${info.title}</strong>
                  </div>
                  <p class="ms-card-desc">${info.sub}</p>
                  <div class="ms-card-cta">
                    <span>点击立即领取</span>
                    ${svgIcon('arrow_right', 'ico-gold', 10)}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        `;
      }

      body.querySelectorAll('.btn-ms-pick').forEach(btn => {
        btn.addEventListener('click', () => {
          this.engine.resolvePendingDecision(item.id, { choice: btn.dataset.opt });
        });
      });
    }

    // 类型D：支持保护项目解锁版图左侧 7 槽位奖励（紫色每轮休息持续奖励 4 格 + 黄色一次性即时奖励 3 格）
    else if (item.type === 'conservation_unlock') {
      const availOpts = (item.options || []).filter(b => !player.unlockedBonuses.includes(b.id));
      if (availOpts.length === 0) {
        body.innerHTML = `<p style="font-size:12.5px;color:var(--text-cream);">版图保护奖励已全部解锁，点击下方按钮领取 +4 金币补偿并继续。</p>`;
      } else {
        const recurringOpts = availOpts.filter(b => b.timing === 'recurring');
        const instantOpts = availOpts.filter(b => b.timing !== 'recurring');
        const renderBonusCard = b => {
          const isRec = b.timing === 'recurring';
          return `
            <button type="button" class="assoc-token-btn unlock-slot-card ${isRec ? 'is-recurring' : 'is-instant'} btn-unl-pick" data-bid="${b.id}">
              <div class="unlock-slot-head">
                <span class="unlock-timing-pill ${isRec ? 'is-recurring' : 'is-instant'}">
                  ${svgIcon(isRec ? 'coffee' : 'bolt', '', 10)}
                  <span>${isRec ? '每轮休息' : '即时一次'}</span>
                </span>
              </div>
              <div class="title-with-ico unlock-slot-title">
                ${formatGameText(b.icon, 'dark', 15)} <span>${formatGameText(b.name, 'dark', 13)}</span>
              </div>
              <small class="unlock-slot-desc">${formatGameText(b.desc, 'dark', 11)}</small>
            </button>
          `;
        };
        body.innerHTML = `
          <div class="unlock-progress-bar">
            <span>已解锁版图左侧槽位 <strong>${player.unlockedBonuses.length} / 7</strong></span>
            <span class="unlock-progress-hint">紫色槽位在解锁当下与今后每次咖啡休息都会自动触发；黄色槽位仅即时生效一次</span>
          </div>
          ${recurringOpts.length > 0 ? `
            <div class="unlock-tier-section is-recurring">
              <div class="unlock-tier-head">${svgIcon('coffee', '', 12)} <span>紫色收入槽 · 每轮休息持续奖励（解锁即得 + 每次休息重复）</span></div>
              <div class="unlock-cards-grid">${recurringOpts.map(renderBonusCard).join('')}</div>
            </div>
          ` : ''}
          ${instantOpts.length > 0 ? `
            <div class="unlock-tier-section is-instant">
              <div class="unlock-tier-head">${svgIcon('bolt', '', 12)} <span>黄色爆发槽 · 一次性即时奖励（仅本次立即生效）</span></div>
              <div class="unlock-cards-grid">${instantOpts.map(renderBonusCard).join('')}</div>
            </div>
          ` : ''}
        `;
        body.querySelectorAll('.btn-unl-pick').forEach(btn => {
          btn.addEventListener('click', () => {
            this.engine.resolvePendingDecision(item.id, { bonusId: btn.dataset.bid });
          });
        });
      }
    }

    // 类型D2：协会 II 捐款多步弹出选择（5 格单占归属 + 溢出 12 金币不解锁版图左侧奖励）
    else if (item.type === 'assoc_donation') {
      const dInfo = this._getDonationInfoSafe(state);
      const isOverflow = item.isOverflow !== undefined ? Boolean(item.isOverflow) : Boolean(dInfo.isOverflow);
      const unlocksBoardBonus = item.unlocksBoardBonus !== undefined ? Boolean(item.unlocksBoardBonus) : Boolean(dInfo.unlocksBoardBonus);
      const dCost = item.cost || dInfo.cost;
      const availOpts = unlocksBoardBonus
        ? (item.options || []).filter(b => !player.unlockedBonuses.includes(b.id))
        : [];
      const validIds = new Set(availOpts.map(b => b.id));
      let curSel = [...this.decisionSelection][0] || null;
      if (curSel && !validIds.has(curSel)) {
        this.decisionSelection.clear();
        curSel = null;
      }

      const ladderHTML = this._renderDonationLadderHTML(dInfo);

      const recurringOpts = availOpts.filter(b => b.timing === 'recurring');
      const instantOpts = availOpts.filter(b => b.timing !== 'recurring');
      const renderDonateBonusCard = b => {
        const isRec = b.timing === 'recurring';
        const isSel = curSel === b.id;
        return `
          <button type="button" class="assoc-token-btn unlock-slot-card ${isRec ? 'is-recurring' : 'is-instant'} ${isSel ? 'is-selected' : ''} btn-donate-bonus-pick" data-bid="${b.id}">
            <div class="unlock-slot-head">
              <span class="unlock-timing-pill ${isRec ? 'is-recurring' : 'is-instant'}">
                ${svgIcon(isRec ? 'coffee' : 'bolt', '', 10)}
                <span>${isRec ? '每轮休息' : '即时一次'}</span>
              </span>
              ${isSel ? `<span class="unlock-picked-badge">${svgIcon('check', '', 10)} 已选</span>` : ''}
            </div>
            <div class="title-with-ico unlock-slot-title">
              ${formatGameText(b.icon, 'dark', 15)} <span>${formatGameText(b.name, 'dark', 13)}</span>
            </div>
            <small class="unlock-slot-desc">${formatGameText(b.desc, 'dark', 11)}</small>
          </button>
        `;
      };

      const bonusSectionHTML = (isOverflow || !unlocksBoardBonus)
        ? `<div class="donate-overflow-notice">
             ${svgIcon('warn', 'ico-gold', 16)}
             <span>捐赠区 5 个单占方块位已全部占满：本次 <strong>${dCost} 金币</strong>溢出捐款仅获得 <strong>+1 保护点</strong>，不再解锁版图左侧奖励。</span>
           </div>`
        : availOpts.length > 0
          ? `
            <div class="unlock-progress-bar">
              <span>已解锁版图左侧槽位 <strong>${player.unlockedBonuses.length} / 7</strong></span>
              <span class="unlock-progress-hint">若选择捐款，请先点选下方 1 项「紫色每轮休息」或「黄色一次性即时」奖励</span>
            </div>
            ${recurringOpts.length > 0 ? `
              <div class="unlock-tier-section is-recurring">
                <div class="unlock-tier-head">${svgIcon('coffee', '', 12)} <span>紫色收入槽 · 每轮休息持续奖励（解锁即得 + 每次休息重复）</span></div>
                <div class="unlock-cards-grid">${recurringOpts.map(renderDonateBonusCard).join('')}</div>
              </div>
            ` : ''}
            ${instantOpts.length > 0 ? `
              <div class="unlock-tier-section is-instant">
                <div class="unlock-tier-head">${svgIcon('bolt', '', 12)} <span>黄色爆发槽 · 一次性即时奖励（仅本次立即生效）</span></div>
                <div class="unlock-cards-grid">${instantOpts.map(renderDonateBonusCard).join('')}</div>
              </div>
            ` : ''}
          `
          : `<div class="donate-modal-note">${svgIcon('check', 'ico-emerald', 13)} 版图左侧 7 个奖励槽位已全部解锁；本次捐款仍可花费 <strong>${dCost} 金币</strong> 换取 <strong>+1 保护点</strong>。</div>`;

      body.innerHTML = `
        <div class="donate-modal-banner">
          <div class="donate-modal-top">
            <span class="title-with-ico donate-title">${svgIcon('conservation', 'ico-emerald', 13)} 基金会捐款阶梯</span>
            <div class="donate-ladder">${ladderHTML}</div>
          </div>
          <div class="donate-modal-pills">
            <span class="donate-meta-pill is-wallet">${svgIcon('coin', 'ico-gold', 11)} 当前持有 <strong>${player.coins}</strong></span>
            <span class="donate-meta-pill is-cost">${svgIcon('coin', 'ico-gold', 11)} 本次捐款 <strong>-${dCost}</strong></span>
            <span class="donate-meta-pill is-reward">${svgIcon('conservation', 'ico-emerald', 11)} 立即 <strong>+1 保护点</strong>${unlocksBoardBonus && availOpts.length > 0 ? ' · 并解锁 1 项版图奖励' : (isOverflow || !unlocksBoardBonus ? ' · 溢出不解锁版图' : '')}</span>
          </div>
        </div>
        ${bonusSectionHTML}
      `;

      body.querySelectorAll('.btn-donate-bonus-pick').forEach(btn => {
        btn.addEventListener('click', () => {
          const bid = btn.dataset.bid;
          if (this.decisionSelection.has(bid)) {
            this.decisionSelection.delete(bid);
          } else {
            this.decisionSelection.clear();
            this.decisionSelection.add(bid);
          }
          this._renderDecisionModal(this.engine.state);
        });
      });

      const needsPickBonus = unlocksBoardBonus && availOpts.length > 0;
      const confirmLabel = needsPickBonus
        ? (curSel ? `确认捐款 -${dCost}（+1 保护 + 解锁所选）` : `请先选择 1 项每轮或即时奖励`)
        : `确认捐款 -${dCost}（+1 保护点）`;

      footer.innerHTML = `
        <button type="button" id="btn-donate-skip" class="brass-btn">暂不捐款，跳过</button>
        <button type="button" id="btn-donate-confirm" class="brass-btn gold-cta" ${needsPickBonus && !curSel ? 'disabled' : ''}>
          ${svgIcon('conservation', 'ico-ivory', 14)} <span>${confirmLabel}</span>
        </button>
      `;
      document.getElementById('btn-donate-skip').addEventListener('click', () => {
        this.engine.resolvePendingDecision(item.id, { donate: false });
      });
      document.getElementById('btn-donate-confirm').addEventListener('click', () => {
        const picked = needsPickBonus ? ([...this.decisionSelection][0] || null) : null;
        this.engine.resolvePendingDecision(item.id, { donate: true, bonusId: picked });
      });
    }

    // 类型E：机敏滑移任意行动卡到 1 号槽位
    else if (item.type === 'clever_slide') {
      body.innerHTML = `
        <p style="font-size:12.5px;color:var(--text-cream);margin-bottom:8px;">
          提示：把槽位靠右、暂时不用的行动卡滑到 <strong>1 号位</strong>，会把位于它左侧的其它核心行动卡集体往右推 <strong>+1 强度</strong>！
        </p>
        <div class="decision-choice-list">
          ${player.actionOrder.map((actId, idx) => {
            const d = this.engine.getPack().actionDefs[actId] || { name: actId };
            const isUpg = this.engine.isActionUpgraded(player, actId);
            const artUrl = (isUpg ? d.lvl2Art : d.lvl1Art) ? resolveArtUrl(isUpg ? d.lvl2Art : d.lvl1Art) : '';
            return `
              <button class="assoc-token-btn btn-clv-pick btn-act-art-choice" data-act="${actId}" ${idx === 0 ? 'disabled' : ''}>
                ${artUrl ? `<span class="decision-act-thumb ${isUpg ? 'is-l2' : 'is-l1'}"><img src="${artUrl}" alt="${d.name}" draggable="false" /><span class="decision-act-lvl">${isUpg ? 'II' : 'I'}</span></span>` : ''}
                <div class="decision-act-meta">
                  <div class="title-with-ico">槽位 ${idx + 1}：${svgIcon(actId, 'ico-gold', 14)} <strong>${d.name}</strong></div>
                  <small style="color:var(--text-muted)">${idx === 0 ? '已在 1 号位' : '点击滑移至 1 号槽位'}</small>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      `;
      footer.innerHTML = `<button id="btn-clv-skip" class="brass-btn">保持现状跳过</button>`;
      body.querySelectorAll('.btn-clv-pick').forEach(btn => {
        btn.addEventListener('click', () => {
          this.engine.resolvePendingDecision(item.id, { actionId: btn.dataset.act });
        });
      });
      document.getElementById('btn-clv-skip').addEventListener('click', () => {
        this.engine.resolvePendingDecision(item.id, { actionId: null });
      });
    }

    // 类型F：终局计分卡 2 选 1 自主舍弃（首次 10 保护点里程碑或终局前兜底）
    else if (item.type === 'discard_final_card') {
      const opts = Array.isArray(item.options) ? item.options : [];
      const selectedId = [...this.decisionSelection][0] || null;
      const validIds = new Set(opts.map(o => o.id));
      if (selectedId && !validIds.has(selectedId)) {
        this.decisionSelection.clear();
      }
      const curSel = [...this.decisionSelection][0] || null;

      body.innerHTML = `
        <div class="final-discard-notice">
          ${svgIcon('warn', 'ico-gold', 14)}
          <span>点击选中你要<strong>【舍弃】</strong>的那 1 张（未选中的另 1 张将保留至终局计分）</span>
        </div>
        <div class="final-discard-grid">
          ${opts.map(opt => {
            const isPickedDiscard = curSel === opt.id;
            const isKeptOther = Boolean(curSel && curSel !== opt.id);
            const titleText = opt.cardTitle || opt.name || opt.id;
            return `
              <button type="button" class="final-discard-card ${isPickedDiscard ? 'is-discard-selected' : ''} ${isKeptOther ? 'is-kept-preview' : ''}" data-opt-id="${opt.id}">
                <div class="fdc-head">
                  <span class="title-with-ico fdc-title">${svgIcon('trophy', 'ico-gold', 16)} <strong>${titleText}</strong></span>
                  <span class="fdc-score-pill">当前预计 +${opt.projectedConservation ?? 0} ${svgIcon('conservation', 'inline-ico ico-emerald', 11)}</span>
                </div>
                <p class="fdc-desc">${formatGameText(opt.desc || '', 'dark', 11)}</p>
                ${opt.projectedDetail ? `<div class="fdc-detail">${formatGameText(opt.projectedDetail, 'dark', 11)}</div>` : ''}
                <div class="fdc-status-row">
                  ${isPickedDiscard
                    ? `<span class="fdc-stamp is-discard">${svgIcon('close', '', 11)} 将舍弃此卡</span>`
                    : isKeptOther
                      ? `<span class="fdc-stamp is-keep">${svgIcon('check', '', 11)} 将保留至终局</span>`
                      : `<span class="fdc-stamp is-idle">点击选中以舍弃</span>`}
                </div>
              </button>
            `;
          }).join('')}
        </div>
      `;

      body.querySelectorAll('.final-discard-card').forEach(btn => {
        btn.addEventListener('click', () => {
          const oid = btn.dataset.optId;
          if (this.decisionSelection.has(oid)) {
            this.decisionSelection.delete(oid);
          } else {
            this.decisionSelection.clear();
            this.decisionSelection.add(oid);
          }
          this._renderDecisionModal(this.engine.state);
        });
      });

      footer.innerHTML = `
        <button id="btn-dec-discard-final" class="brass-btn gold-cta" ${curSel ? '' : 'disabled'}>
          ${svgIcon('check', 'ico-ivory', 14)} <span>确认舍弃所选终局卡</span>
        </button>
      `;
      document.getElementById('btn-dec-discard-final').addEventListener('click', () => {
        const picked = [...this.decisionSelection][0];
        if (picked) {
          this.engine.resolvePendingDecision(item.id, { optionId: picked });
        }
      });
    }

    // 类型G：动物技能任选行动卡放置【双重 (×2)】标记
    else if (item.type === 'place_multiplier_token') {
      const opts = Array.isArray(item.options) ? item.options : [];
      const curSel = [...this.decisionSelection][0] || null;
      const pack = this.engine.getPack();
      body.innerHTML = `
        <p style="font-size:12.5px;color:var(--text-cream);margin-bottom:8px;">
          选择 1 张无标记的行动卡放置 <strong>${svgIcon('multiplier', 'inline-ico ico-gold', 12)} 双重 (×2)</strong> 标记：下次执行该行动时将以相同强度连续发动 2 次！
        </p>
        <div class="decision-choice-list">
          ${opts.map(opt => {
            const isSel = curSel === opt.id;
            const d = pack.actionDefs[opt.id] || { name: opt.name };
            const isUpg = this.engine.isActionUpgraded(player, opt.id);
            const artUrl = (isUpg ? d.lvl2Art : d.lvl1Art) ? resolveArtUrl(isUpg ? d.lvl2Art : d.lvl1Art) : '';
            return `
              <button type="button" class="assoc-token-btn btn-mult-pick btn-act-art-choice ${isSel ? 'is-selected' : ''}" data-opt-id="${opt.id}" style="flex:1;min-width:155px;">
                ${artUrl ? `<span class="decision-act-thumb ${isUpg ? 'is-l2' : 'is-l1'}"><img src="${artUrl}" alt="${d.name}" draggable="false" /><span class="decision-act-lvl">${isUpg ? 'II' : 'I'}</span></span>` : ''}
                <div class="decision-act-meta">
                  <div class="title-with-ico" style="font-size:13.5px;color:var(--brass-bright);margin-bottom:1px;">
                    ${svgIcon(opt.id, 'ico-gold', 15)} <strong>${opt.name}</strong>
                  </div>
                  <small style="color:var(--text-muted)">${opt.desc || '放置 ×2 双重标记'}</small>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      `;
      body.querySelectorAll('.btn-mult-pick').forEach(btn => {
        btn.addEventListener('click', () => {
          const oid = btn.dataset.optId;
          if (this.decisionSelection.has(oid)) {
            this.decisionSelection.delete(oid);
          } else {
            this.decisionSelection.clear();
            this.decisionSelection.add(oid);
          }
          this._renderDecisionModal(this.engine.state);
        });
      });
      footer.innerHTML = `
        <button id="btn-dec-mult-ok" class="brass-btn gold-cta" ${curSel ? '' : 'disabled'}>
          ${svgIcon('multiplier', 'ico-ivory', 14)} <span>确认放置 ×2 标记</span>
        </button>
      `;
      document.getElementById('btn-dec-mult-ok').addEventListener('click', () => {
        const picked = [...this.decisionSelection][0];
        if (picked) {
          this.engine.resolvePendingDecision(item.id, { optionId: picked });
        }
      });
    }

    // 类型H：通用选牌池弹窗 (snapping / scavenging / assertion / shark_attack / mark / digging 弃手牌 / Cards II 混合抓牌 / 科学实验室 / 救助站 / 好莱坞等)
    else if (item.type === 'pick_pool_cards') {
      const cards = Array.isArray(item.candidates) ? item.candidates : [];
      const minNeed = item.minPickCount !== undefined
        ? Math.min(Math.max(0, item.minPickCount), cards.length)
        : Math.min(Math.max(1, item.pickCount || 1), cards.length);
      const maxCap = item.maxPickCount !== undefined
        ? Math.min(Math.max(minNeed, item.maxPickCount), cards.length)
        : minNeed;
      const validIds = new Set(cards.map(c => c.id));
      for (const id of [...this.decisionSelection]) {
        if (!validIds.has(id)) this.decisionSelection.delete(id);
      }
      while (this.decisionSelection.size > maxCap) {
        const oldest = this.decisionSelection.values().next().value;
        if (oldest === undefined) break;
        this.decisionSelection.delete(oldest);
      }

      const activeTurnPlayer = this.engine.getActivePlayer();
      const isOffTurnActor = Boolean(activeTurnPlayer && activeTurnPlayer.id !== player.id);
      const actorBannerHTML = isOffTurnActor
        ? `<div class="decision-actor-banner">${this._renderAvatar(player.avatar, player.color, 'pill', player.name)}<span>【${player.name} 请抉择】</span></div>`
        : '';
      const subHTML = item.subtitle
        ? `<p class="decision-subtitle">${formatGameText(item.subtitle, 'dark', 12)}</p>`
        : '';

      if (cards.length === 0) {
        body.innerHTML = `${actorBannerHTML}${subHTML}<p style="font-size:12.5px;color:var(--text-cream);">当前没有可选卡牌，点击下方按钮即可继续。</p>`;
      } else {
        const pack = this.engine.getPack();
        body.innerHTML = `
          ${actorBannerHTML}
          ${subHTML}
          <div class="decision-cards-grid">
            ${cards.map(c => renderCardHTML(c, {
              pack,
              selected: this.decisionSelection.has(c.id),
              discountedCost: c.type === 'animal' ? this.engine.getAnimalCost(player, c, null) : c.cost
            })).join('')}
          </div>
        `;

        body.querySelectorAll('.ark-card').forEach(el => {
          el.addEventListener('click', () => {
            const cid = el.dataset.cardId;
            if (this.decisionSelection.has(cid)) {
              this.decisionSelection.delete(cid);
            } else if (maxCap > 0) {
              if (maxCap === 1) {
                this.decisionSelection.clear();
              } else if (this.decisionSelection.size >= maxCap) {
                const oldest = this.decisionSelection.values().next().value;
                if (oldest !== undefined) this.decisionSelection.delete(oldest);
              }
              this.decisionSelection.add(cid);
            }
            this._renderDecisionModal(this.engine.state);
          });
        });
      }

      const selSize = this.decisionSelection.size;
      const canSubmit = cards.length === 0 || (selSize >= minNeed && selSize <= maxCap);
      const ctaText = item.ctaLabel || '确认选择';
      const skipText = item.skipLabel || '跳过';
      let okLabel;
      if (cards.length === 0) {
        okLabel = '确认并继续';
      } else if (item.subKind === 'cards_l2_display_pick') {
        const totalDraw = item.totalDrawCount || maxCap;
        const deckRest = Math.max(0, totalDraw - selSize);
        okLabel = selSize === 0
          ? `全部从牌库抽 (${totalDraw} 张)`
          : `拿取所选 ${selSize} 张展示卡${deckRest > 0 ? ` + 牌库抽 ${deckRest} 张` : ''}`;
      } else if (minNeed === maxCap) {
        okLabel = `${ctaText} (${selSize}/${maxCap})`;
      } else {
        okLabel = `${ctaText} (${selSize}/${minNeed}~${maxCap})`;
      }

      footer.innerHTML = `
        ${item.allowSkip ? `<button id="btn-dec-pool-skip" type="button" class="brass-btn">${skipText}</button>` : ''}
        <button id="btn-dec-pool-ok" type="button" class="brass-btn gold-cta" ${canSubmit ? '' : 'disabled'}>
          ${svgIcon('check', 'ico-ivory', 14)} <span>${okLabel}</span>
        </button>
      `;

      const skipBtn = document.getElementById('btn-dec-pool-skip');
      if (skipBtn) {
        skipBtn.addEventListener('click', () => {
          this.engine.resolvePendingDecision(item.id, { selectedCardIds: [], skipped: true });
        });
      }
      document.getElementById('btn-dec-pool-ok').addEventListener('click', () => {
        this.engine.resolvePendingDecision(item.id, { selectedCardIds: [...this.decisionSelection], skipped: false });
      });
    }

    // 类型I：通用选项弹窗 (pilfer_target / pilfer_victim_choice / hypnosis_pick / resistance_pick / digging_step / posturing_pick / boost_pick / symbiosis_pick 等)
    else if (item.type === 'generic_option_pick') {
      const opts = Array.isArray(item.options) ? item.options : [];
      const drawnFinals = (item.subKind === 'resistance_pick' && Array.isArray(item.drawnFinalCards) && item.drawnFinalCards.length > 0)
        ? item.drawnFinalCards
        : null;
      const validIds = new Set(drawnFinals ? drawnFinals.map(fc => fc.id) : opts.map(o => o.id));
      for (const id of [...this.decisionSelection]) {
        if (!validIds.has(id)) this.decisionSelection.delete(id);
      }
      const curSel = [...this.decisionSelection][0] || null;

      const activeTurnPlayer = this.engine.getActivePlayer();
      const isOffTurnActor = Boolean(activeTurnPlayer && activeTurnPlayer.id !== player.id);
      const actorBannerHTML = isOffTurnActor
        ? `<div class="decision-actor-banner">${this._renderAvatar(player.avatar, player.color, 'pill', player.name)}<span>【${player.name} 请抉择】</span></div>`
        : '';
      const subHTML = item.subtitle
        ? `<p class="decision-subtitle">${formatGameText(item.subtitle, 'dark', 12)}</p>`
        : '';

      if (drawnFinals) {
        const pack = this.engine.getPack();
        const finalDeckPool = (pack && pack.finalCards) || [];
        body.innerHTML = `
          ${actorBannerHTML}
          ${subHTML}
          <div class="final-discard-grid">
            ${drawnFinals.map(rawFc => {
              const fc = finalDeckPool.find(x => x.id === rawFc.id) || rawFc;
              const isSel = curSel === fc.id;
              const evalRes = typeof fc.evaluate === 'function'
                ? fc.evaluate(player, {
                    countTag: (a, b) => (typeof a === 'string' ? this.engine.countTag(player, a) : this.engine.countTag(a, b)),
                    engine: this.engine,
                    pack
                  })
                : { conservation: 0, detail: '' };
              return `
                <button type="button" class="final-discard-card btn-resistance-card ${isSel ? 'is-kept-preview' : ''}" data-opt-id="${fc.id}">
                  <div class="fdc-head">
                    <span class="title-with-ico fdc-title">${svgIcon('trophy', 'ico-gold', 16)} <strong>${fc.name}</strong></span>
                    <span class="fdc-score-pill">当前预计 +${evalRes.conservation ?? 0} ${svgIcon('conservation', 'inline-ico ico-emerald', 11)}</span>
                  </div>
                  <p class="fdc-desc">${formatGameText(fc.desc || '', 'dark', 11)}</p>
                  ${evalRes.detail ? `<div class="fdc-detail">${formatGameText(evalRes.detail, 'dark', 11)}</div>` : ''}
                  <div class="fdc-status-row">
                    ${isSel
                      ? `<span class="fdc-stamp is-keep">${svgIcon('check', '', 11)} 将追加保留此终局卡</span>`
                      : `<span class="fdc-stamp is-idle">点击选中以追加保留</span>`}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        `;

        body.querySelectorAll('.btn-resistance-card').forEach(btn => {
          btn.addEventListener('click', () => {
            const oid = btn.dataset.optId;
            if (this.decisionSelection.has(oid)) {
              this.decisionSelection.delete(oid);
            } else {
              this.decisionSelection.clear();
              this.decisionSelection.add(oid);
            }
            this._renderDecisionModal(this.engine.state);
          });
        });
      } else if (opts.length === 0) {
        body.innerHTML = `${actorBannerHTML}${subHTML}<p style="font-size:12.5px;color:var(--text-cream);">当前无可选项目，点击下方按钮继续。</p>`;
      } else {
        body.innerHTML = `
          ${actorBannerHTML}
          ${subHTML}
          <div class="decision-choice-list">
            ${opts.map(opt => {
              const isSel = curSel === opt.id;
              const icoKey = (opt.icon && (ICONS[opt.icon] || ICON_ALIASES[opt.icon])) ? opt.icon : 'bolt';
              return `
                <button type="button" class="assoc-token-btn btn-generic-opt ${isSel ? 'is-selected' : ''}" data-opt-id="${opt.id}">
                  <div class="title-with-ico generic-opt-head">
                    ${svgIcon(icoKey, 'ico-gold', 15)} <strong>${formatGameText(opt.name || opt.id, 'dark', 12)}</strong>
                  </div>
                  ${opt.desc ? `<small class="generic-opt-desc">${formatGameText(opt.desc, 'dark', 11)}</small>` : ''}
                </button>
              `;
            }).join('')}
          </div>
        `;

        body.querySelectorAll('.btn-generic-opt').forEach(btn => {
          btn.addEventListener('click', () => {
            const oid = btn.dataset.optId;
            if (this.decisionSelection.has(oid)) {
              this.decisionSelection.delete(oid);
            } else {
              this.decisionSelection.clear();
              this.decisionSelection.add(oid);
            }
            this._renderDecisionModal(this.engine.state);
          });
        });
      }

      const itemCount = drawnFinals ? drawnFinals.length : opts.length;
      const canSubmit = itemCount === 0 || Boolean(curSel);
      const ctaText = drawnFinals ? '追加所选终局计分卡' : (item.ctaLabel || '确认选择');
      const skipText = item.skipLabel || '跳过';
      footer.innerHTML = `
        ${item.allowSkip ? `<button id="btn-dec-gen-skip" type="button" class="brass-btn">${skipText}</button>` : ''}
        <button id="btn-dec-gen-ok" type="button" class="brass-btn gold-cta" ${canSubmit ? '' : 'disabled'}>
          ${svgIcon('check', 'ico-ivory', 14)} <span>${itemCount === 0 ? '确认并继续' : ctaText}</span>
        </button>
      `;

      const skipBtn = document.getElementById('btn-dec-gen-skip');
      if (skipBtn) {
        skipBtn.addEventListener('click', () => {
          this.engine.resolvePendingDecision(item.id, { optionId: null, skipped: true });
        });
      }
      document.getElementById('btn-dec-gen-ok').addEventListener('click', () => {
        const picked = [...this.decisionSelection][0] || null;
        if (picked || itemCount === 0) {
          this.engine.resolvePendingDecision(item.id, { optionId: picked, skipped: false });
        }
      });
    } else {
      body.innerHTML = `<p style="font-size:12.5px;color:var(--text-cream);">点击下方按钮确认并继续当前对局。</p>`;
    }

    // 全局防死锁安全网：数学上保证 #decision-modal 内永远存在至少 1 个可点击的可用按钮
    if (!modal.querySelector('button:not(:disabled)')) {
      const fbBtn = document.createElement('button');
      fbBtn.id = 'btn-dec-fallback';
      fbBtn.type = 'button';
      fbBtn.className = 'brass-btn gold-cta';
      fbBtn.innerHTML = `${svgIcon('check', 'ico-ivory', 14)} 确认并继续`;
      fbBtn.addEventListener('click', () => {
        this.engine.resolvePendingDecision(item.id, {});
      });
      footer.appendChild(fbBtn);
    }

    footer.classList.toggle('hidden', footer.innerHTML.trim() === '');
    if (isSameDecision && cardBox) {
      cardBox.scrollTop = savedModalScroll;
    }
  }

  // ==========================================================================
  // 终局胜利结算展示
  // ==========================================================================
  _showVictoryModal(standings) {
    const winner = standings[0];
    const isWiz = this.engine.getPack().themeId === 'wizarding';
    const winnerConsWorth = 114 - winner.crossoverAppeal;
    document.getElementById('victory-headline').innerHTML =
      `<span class="title-with-ico" style="justify-content:center;gap:10px;flex-wrap:wrap;">${this._renderAvatar(winner.avatar, winner.color, 'victory', winner.name)} <span>${winner.name} 荣获${isWiz ? '魔法部杰出神奇动物守护者桂冠！' : '年度最佳现代生态动物园！'}</span></span>`;
    document.getElementById('victory-sub').innerHTML =
      `最终魅力 <strong>${winner.appeal}</strong> + 保护折算 <strong>${winnerConsWorth}</strong> (${winner.finalConservation} ${svgIcon('conservation', 'inline-ico ico-emerald', 13)}) − 满轨基准 114 = 净胜分 <strong>${winner.netScore >= 0 ? '+' : ''}${winner.netScore} 分</strong><span style="opacity:0.82;">（等价：魅力 ${winner.appeal} − 交汇线 ${winner.crossoverAppeal}）</span>`;

    const rows = standings.map((s, idx) => {
      const consWorth = 114 - s.crossoverAppeal;
      const bonusTxt = s.bonusDetails && s.bonusDetails.length
        ? formatGameText(s.bonusDetails.join('；'), 'dark', 11)
        : '无额外终局加分';
      return `
      <tr>
        <td class="vic-col-player">
          <span class="vic-player-wrap">
            <span class="vic-rank-tag">#${idx + 1}</span>
            ${this._renderAvatar(s.avatar, s.color, 'roster', s.name)}
            <strong>${s.name}</strong>
          </span>
        </td>
        <td class="vic-col-num">
          <span class="vic-inline-stat">${svgIcon('appeal', 'ico-gold', 13)} <strong>${s.appeal}</strong></span>
        </td>
        <td class="vic-col-cons">
          <div class="vic-cons-cell">
            <span class="vic-inline-stat">${svgIcon('conservation', 'ico-emerald', 13)} <strong>${s.finalConservation}</strong></span>
            <small class="vic-sub-formula">${s.baseConservation} + 终局 ${s.bonusConservation}</small>
          </div>
        </td>
        <td class="vic-col-cross">
          <div class="vic-cons-cell">
            <strong>+${consWorth}</strong>
            <small class="vic-sub-formula">交汇线 ${s.crossoverAppeal}</small>
          </div>
        </td>
        <td class="vic-col-score" style="font-weight:900;color:${s.netScore >= 0 ? '#5ce0a0' : '#fca5a5'}">
          ${s.netScore >= 0 ? '+' : ''}${s.netScore} 分
        </td>
        <td class="vic-col-detail">${bonusTxt}</td>
      </tr>
    `;
    }).join('');

    document.getElementById('victory-table-wrap').innerHTML = `
      <table class="victory-table">
        <thead>
          <tr>
            <th>排名 / 园长</th>
            <th>最终魅力</th>
            <th>最终保护点</th>
            <th>保护折算 / 交汇线</th>
            <th>最终净胜分</th>
            <th>终局计分明细</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
    document.getElementById('victory-modal').classList.remove('hidden');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.arkNovaApp = new ArkNovaApp();
});
