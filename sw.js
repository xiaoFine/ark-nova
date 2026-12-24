// ============================================================================
// 《方舟动物园》Ark Nova — 分层持久化离线缓存 Service Worker
// 策略：
//   1. /assets/ 下全部图片/贴图/立绘/活画 -> Cache-First (本地持久化优先，命中 0 网络请求)
//   2. /assets/ 下 JSON 清单 (manifest.json) -> Network-First + 离线缓存回退
//   3. 页面骨架 HTML / JS / CSS -> Network-First + 离线缓存回退 (发版更新即刻生效，断网可玩)
//   4. 独立维护 ark-nova-art-v1 图库桶，升级代码版本绝不误清几十 MB 本地图库缓存
// ============================================================================

const SHELL_CACHE = 'ark-nova-shell-v3.4.7-3';
const ART_CACHE = 'ark-nova-art-v1';

const IMAGE_EXT_RE = /\.(?:jpg|jpeg|png|webp|gif|svg|avif|ico)$/i;
const SHELL_PRECACHE = ['./', './index.html', './manifest.webmanifest'];

function normalizeArtCacheKey(rawUrl) {
  const clean = new URL(rawUrl);
  // 剥离 img.onerror 瞬态重试参数 rt，避免同一张图产生重复缓存键或绕过缓存
  clean.searchParams.delete('rt');
  return clean.toString();
}

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(SHELL_CACHE).then(cache =>
      Promise.allSettled(
        SHELL_PRECACHE.map(rel => {
          const abs = new URL(rel, self.registration.scope).toString();
          return fetch(abs, { cache: 'no-cache' }).then(resp => {
            if (resp && resp.ok && resp.status === 200) {
              return cache.put(abs, resp);
            }
            return null;
          });
        })
      )
    )
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map(key => {
          if (key.startsWith('ark-nova-shell-') && key !== SHELL_CACHE) {
            return caches.delete(key);
          }
          if (key.startsWith('ark-nova-art-') && key !== ART_CACHE) {
            return caches.delete(key);
          }
          return null;
        })
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', event => {
  const data = event.data;
  if (data && data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return;
  }

  // 仅接管同源资源（外部 Google Fonts 等交由浏览器原生缓存处理，兼容 GitHub Pages 子路径）
  if (url.origin !== self.location.origin) return;

  const isAssetPath = url.pathname.includes('/assets/');
  const isImageAsset = isAssetPath && IMAGE_EXT_RE.test(url.pathname);

  // 1. 图片与美术贴图：严格 Cache-First（本地缓存优先，突破 GitHub Pages 10 分钟限制）
  if (isImageAsset) {
    const cacheKey = normalizeArtCacheKey(request.url);
    event.respondWith(
      (async () => {
        const cache = await caches.open(ART_CACHE);
        const cached = await cache.match(cacheKey);
        if (cached) {
          return cached;
        }
        const netResp = await fetch(request);
        if (netResp && netResp.ok && netResp.status === 200) {
          cache.put(cacheKey, netResp.clone()).catch(() => {});
        }
        return netResp;
      })()
    );
    return;
  }

  // 2. /assets/ 下的 JSON 锚点清单：Network-First，离线回退至 ART_CACHE
  if (isAssetPath && url.pathname.endsWith('.json')) {
    const cacheKey = url.origin + url.pathname;
    event.respondWith(
      (async () => {
        const cache = await caches.open(ART_CACHE);
        try {
          const netResp = await fetch(request);
          if (netResp && netResp.ok && netResp.status === 200) {
            cache.put(cacheKey, netResp.clone()).catch(() => {});
          }
          return netResp;
        } catch (err) {
          const cached = await cache.match(cacheKey);
          if (cached) return cached;
          throw err;
        }
      })()
    );
    return;
  }

  // 3. HTML / JS / CSS / 文档壳资源：Network-First（保证每次发版即刻生效，断网回退本地壳缓存）
  const isNavigate = request.mode === 'navigate';
  event.respondWith(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      try {
        const netResp = await fetch(request);
        if (netResp && netResp.ok && netResp.status === 200) {
          cache.put(request.url, netResp.clone()).catch(() => {});
          if (isNavigate) {
            const indexKey = new URL('./index.html', self.registration.scope).toString();
            cache.put(indexKey, netResp.clone()).catch(() => {});
          }
        }
        return netResp;
      } catch (err) {
        const exact = await cache.match(request.url);
        if (exact) return exact;
        const ignoreSearch = await cache.match(request.url, { ignoreSearch: true });
        if (ignoreSearch) return ignoreSearch;
        if (isNavigate) {
          const indexKey = new URL('./index.html', self.registration.scope).toString();
          const fallbackIndex = await cache.match(indexKey);
          if (fallbackIndex) return fallbackIndex;
        }
        throw err;
      }
    })()
  );
});
