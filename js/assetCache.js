// ============================================================================
// 《方舟动物园》Ark Nova — 本地图库持久化缓存协调器与低并发空闲预载引擎
// 兼容老款 iPad Safari (无 requestIdleCallback 回退、双并发流式落盘零位图解码内存峰值)
// 与 GitHub Pages 仓库子路径部署 (统一基于 document.baseURI 规范化 URL)
// ============================================================================

import { THEME_PRESETS, buildActivePack } from './packs.js?v=3.4.7-4';
import { resolveArtUrl } from './artwork.js?v=3.4.7-4';
import { BASE_ISO_ASSET_URLS } from './mapRenderer.js?v=3.4.7-4';
import { APP_VERSION, ART_CACHE_NAME } from './version.js?v=3.4.7-4';

const IMAGE_EXT_RE = /\.(?:jpg|jpeg|png|webp|gif|svg|avif|ico)$/i;
const AVG_ASSET_BYTES_FALLBACK = 89500; // Safari 旧版不支持 storage.estimate 时的均值估算 (~87KB/张)

function scheduleIdleStep(cb) {
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    return window.requestIdleCallback(cb, { timeout: 260 });
  }
  return setTimeout(cb, 28);
}

function toAbsoluteNormalizedUrl(relOrAbsUrl) {
  if (!relOrAbsUrl || typeof relOrAbsUrl !== 'string') return '';
  try {
    const base = (typeof document !== 'undefined' && document.baseURI) || window.location.href;
    const u = new URL(relOrAbsUrl, base);
    u.searchParams.delete('rt');
    return u.toString();
  } catch (_) {
    return '';
  }
}

export class AssetCacheManager {
  constructor(onStatusChange = null) {
    this.onStatusChange = onStatusChange;
    this._cutoutMapCache = null;
    this._allUrlsCache = null;
    this._jobToken = 0;
    this._autoWarmPause = false;
    this.status = {
      supported: this.isSupported(),
      swReady: false,
      phase: this.isSupported() ? 'idle' : 'unsupported', // 'unsupported' | 'idle' | 'warming' | 'ready' | 'clearing'
      cachedCount: 0,
      totalCount: 0,
      targetDone: 0,
      targetTotal: 0,
      approxMB: '0.0'
    };
  }

  isSupported() {
    return Boolean(
      typeof window !== 'undefined' &&
      window.isSecureContext &&
      'caches' in window
    );
  }

  async init({ themeId = 'real_world', marineExpansion = true } = {}) {
    if (!this.isSupported()) {
      this._emit({ supported: false, phase: 'unsupported' });
      return;
    }

    if ('serviceWorker' in navigator) {
      try {
        const swVer = String(APP_VERSION || 'v3.4.4').replace(/^v/i, '');
        const reg = await navigator.serviceWorker.register(`./sw.js?v=${swVer}`, { scope: './' });
        if (reg) {
          this._emit({ swReady: true });
        }
      } catch (_) {
        // 即使特殊受限 WebView 禁用 SW，Cache Storage 预热与状态查询仍保持优雅降级
      }
    }

    await this.refreshStats();

    // 首屏渲染与沙盘贴图稳定后再启动静默低并发预热，绝不抢占首帧带宽与老 iPad 主线程
    const conn = typeof navigator !== 'undefined' ? (navigator.connection || navigator.mozConnection || navigator.webkitConnection) : null;
    const isSaveData = Boolean(conn && conn.saveData);
    if (!isSaveData && !this._autoWarmPause) {
      setTimeout(() => {
        if (!this._autoWarmPause && this.status.phase !== 'warming') {
          this.prewarm({ scope: 'active', themeId, marineExpansion, manual: false });
        }
      }, 1800);
    }
  }

  async _loadCutoutManifestMap() {
    if (this._cutoutMapCache) return this._cutoutMapCache;
    const map = new Map();
    try {
      const resp = await fetch('./assets/animals_cutout/manifest.json');
      if (resp && resp.ok) {
        const data = await resp.json();
        const animals = (data && data.animals) || {};
        for (const [id, meta] of Object.entries(animals)) {
          if (meta && meta.file) {
            map.set(id, meta.file);
          }
        }
      }
    } catch (_) {
      // 忽略网络离线时的清单读取异常
    }
    this._cutoutMapCache = map;
    return map;
  }

  async collectAssetUrls({ scope = 'all', themeId = 'real_world', marineExpansion = true } = {}) {
    if (scope === 'all' && this._allUrlsCache) {
      return this._allUrlsCache;
    }

    const cutoutMap = await this._loadCutoutManifestMap();
    const rawList = [];

    // 1. 共享核心 UI 与全套 2.5D 沙盘地形/地标/植被贴图（切地图零等待）
    rawList.push('./assets/ui_redesign_concept.jpg');
    for (const url of BASE_ISO_ASSET_URLS) {
      rawList.push(url);
    }
    for (const preset of Object.values(THEME_PRESETS)) {
      for (const seat of preset.defaultSeats || []) {
        if (seat && seat.avatar) rawList.push(seat.avatar);
      }
    }

    // 2. 主题卡图、活画序列帧与对应动物透明立绘
    const configs = scope === 'all'
      ? [
          { themeId: 'real_world', marineExpansion: true, playerCount: 4 },
          { themeId: 'wizarding', marineExpansion: false, playerCount: 4 }
        ]
      : [
          {
            themeId: themeId === 'wizarding' ? 'wizarding' : 'real_world',
            marineExpansion: themeId === 'wizarding' ? false : Boolean(marineExpansion),
            playerCount: 4
          }
        ];

    for (const cfg of configs) {
      const pack = buildActivePack(cfg);
      for (const ad of Object.values(pack.actionDefs || {})) {
        if (ad && ad.lvl1Art) rawList.push(resolveArtUrl(ad.lvl1Art));
        if (ad && ad.lvl2Art) rawList.push(resolveArtUrl(ad.lvl2Art));
      }
      const cards = [
        ...(pack.animals || []),
        ...(pack.sponsors || []),
        ...(pack.projects || []),
        ...(pack.baseProjects || []),
        ...(pack.finalCards || [])
      ];
      for (const card of cards) {
        if (card.photoUrl) rawList.push(resolveArtUrl(card.photoUrl));
        if (card.animSpriteUrl) rawList.push(resolveArtUrl(card.animSpriteUrl));
        if (card.id && cutoutMap.has(card.id)) {
          rawList.push(cutoutMap.get(card.id));
        }
      }
    }

    if (scope === 'all') {
      for (const fileUrl of cutoutMap.values()) {
        rawList.push(fileUrl);
      }
    }

    const deduped = [];
    const seen = new Set();
    for (const item of rawList) {
      const norm = toAbsoluteNormalizedUrl(item);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        deduped.push(norm);
      }
    }

    if (scope === 'all' && cutoutMap.size > 0) {
      this._allUrlsCache = deduped;
    }
    return deduped;
  }

  async refreshStats() {
    if (!this.isSupported()) return this.status;
    try {
      const [allUrls, cache] = await Promise.all([
        this.collectAssetUrls({ scope: 'all' }),
        caches.open(ART_CACHE_NAME)
      ]);
      const keys = await cache.keys();
      let cachedCount = 0;
      for (const req of keys) {
        try {
          const p = new URL(req.url).pathname;
          if (IMAGE_EXT_RE.test(p)) cachedCount++;
        } catch (_) {
          // ignore malformed entry
        }
      }

      let approxBytes = cachedCount * AVG_ASSET_BYTES_FALLBACK;
      if (cachedCount > 0 && navigator.storage && typeof navigator.storage.estimate === 'function') {
        try {
          const est = await navigator.storage.estimate();
          if (est && typeof est.usage === 'number' && est.usage > 120000) {
            approxBytes = est.usage;
          }
        } catch (_) {
          // fallback to average estimate
        }
      } else if (cachedCount === 0) {
        approxBytes = 0;
      }

      const totalCount = Math.max(allUrls.length, cachedCount);
      const approxMB = (approxBytes / (1024 * 1024)).toFixed(1);
      const nextPhase = this.status.phase === 'warming'
        ? 'warming'
        : (totalCount > 0 && cachedCount >= totalCount ? 'ready' : 'idle');

      this._emit({
        cachedCount,
        totalCount,
        approxMB,
        phase: nextPhase
      });
    } catch (_) {
      // ignore transient Cache Storage read error
    }
    return this.status;
  }

  async prewarm({ scope = 'active', themeId = 'real_world', marineExpansion = true, manual = false } = {}) {
    if (!this.isSupported()) return;
    if (manual) {
      this._autoWarmPause = false;
    }

    const myToken = ++this._jobToken;
    const [targetUrls, allUrls, cache] = await Promise.all([
      this.collectAssetUrls({ scope, themeId, marineExpansion }),
      this.collectAssetUrls({ scope: 'all' }),
      caches.open(ART_CACHE_NAME)
    ]);
    if (myToken !== this._jobToken) return;

    const existingReqs = await cache.keys();
    if (myToken !== this._jobToken) return;

    const existingSet = new Set(existingReqs.map(r => r.url));
    const todo = targetUrls.filter(u => !existingSet.has(u));
    const alreadyInTarget = targetUrls.length - todo.length;

    if (todo.length === 0) {
      await this.refreshStats();
      return;
    }

    this._emit({
      phase: 'warming',
      totalCount: Math.max(allUrls.length, targetUrls.length),
      targetTotal: targetUrls.length,
      targetDone: alreadyInTarget
    });

    const concurrency = manual ? 3 : 2;
    let cursor = 0;
    let doneInTarget = alreadyInTarget;
    let newlyStored = 0;

    const worker = async () => {
      while (cursor < todo.length && myToken === this._jobToken) {
        const url = todo[cursor++];
        try {
          const resp = await fetch(url);
          if (myToken !== this._jobToken) return;
          if (resp && resp.ok && resp.status === 200) {
            await cache.put(url, resp);
            newlyStored++;
          }
        } catch (_) {
          // 单张弱网超时跳过，不阻断队列
        }
        doneInTarget++;
        if (myToken === this._jobToken && (newlyStored % 6 === 0 || doneInTarget === targetUrls.length)) {
          const liveCached = Math.min(
            Math.max(allUrls.length, targetUrls.length),
            existingSet.size + newlyStored
          );
          this._emit({
            phase: 'warming',
            cachedCount: liveCached,
            targetDone: doneInTarget,
            targetTotal: targetUrls.length,
            approxMB: ((liveCached * AVG_ASSET_BYTES_FALLBACK) / (1024 * 1024)).toFixed(1)
          });
        }
        await new Promise(resolve => scheduleIdleStep(() => resolve()));
      }
    };

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    if (myToken !== this._jobToken) return;

    await this.refreshStats();
  }

  async clearArtCache() {
    if (!this.isSupported()) return;
    this._jobToken++;
    this._autoWarmPause = true;
    this._emit({ phase: 'clearing' });
    try {
      await caches.delete(ART_CACHE_NAME);
      await caches.open(ART_CACHE_NAME);
    } catch (_) {
      // ignore
    }
    await this.refreshStats();
    this._emit({
      phase: 'idle',
      cachedCount: 0,
      targetDone: 0,
      approxMB: '0.0'
    });
  }

  _emit(patch) {
    this.status = { ...this.status, ...patch };
    if (typeof this.onStatusChange === 'function') {
      this.onStatusChange(this.status);
    }
  }
}
