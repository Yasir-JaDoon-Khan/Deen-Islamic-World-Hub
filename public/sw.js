/* Deen Islam World Hub Offline-Capable PWA Service Worker */
const CACHE_PREFIX = 'noor-pwa-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-v2`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-v2`;
const FONT_CACHE = `${CACHE_PREFIX}fonts-v1`;

/* Preserved separately by the app for user-saved offline Naat & Nasheed MP3s:
   'noor-offline-naat-v1' — never delete it during SW cleanup. */

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
];

function extractSameOriginAssetUrls(html) {
  const urls = new Set();
  const attrPattern = /(?:src|href)=["'](\/assets\/[^"'?#]+(?:\?[^"']*)?)["']/gi;
  let match;
  while ((match = attrPattern.exec(html)) !== null) {
    urls.add(match[1]);
  }
  return Array.from(urls);
}

async function precacheAppShell() {
  const shellCache = await caches.open(SHELL_CACHE);
  const runtimeCache = await caches.open(RUNTIME_CACHE);

  await Promise.allSettled(
    APP_SHELL_URLS.map((url) =>
      shellCache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
    )
  );

  // Also parse the live HTML shell to precache Vite's hashed JS/CSS bundles immediately
  // (bundles include all curated duas, tasbih presets, Quran surahs, and reflections).
  try {
    const res = await fetch(new Request('/index.html', { cache: 'reload' }));
    if (res && res.ok && res.type === 'basic') {
      const html = await res.clone().text();
      await shellCache.put('/index.html', res.clone());
      await shellCache.put('/', res.clone());
      const assetUrls = extractSameOriginAssetUrls(html);
      await Promise.allSettled(
        assetUrls.map((assetUrl) =>
          runtimeCache.add(new Request(assetUrl, { cache: 'force-cache' })).catch(() => undefined)
        )
      );
    }
  } catch {
    // Offline during install — rely on whatever shell assets succeeded
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheAppShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  const allowed = new Set([SHELL_CACHE, RUNTIME_CACHE, FONT_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && !allowed.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return;

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  // Warm cache with same-origin assets that loaded before SW claimed the page
  if (event.data.type === 'WARM_ASSETS' && Array.isArray(event.data.urls)) {
    const safeUrls = event.data.urls.filter((item) => {
      if (typeof item !== 'string') return false;
      try {
        const parsed = new URL(item, self.location.origin);
        return (
          parsed.origin === self.location.origin &&
          !parsed.pathname.startsWith('/api/') &&
          (parsed.pathname.startsWith('/assets/') ||
            /\.(js|mjs|css|json|png|jpg|jpeg|webp|svg|ico|woff2?|ttf)$/i.test(parsed.pathname))
        );
      } catch {
        return false;
      }
    });

    if (safeUrls.length > 0) {
      event.waitUntil(
        caches.open(RUNTIME_CACHE).then((cache) =>
          Promise.allSettled(
            safeUrls.map(async (url) => {
              const existing = await cache.match(url);
              if (!existing) {
                await cache.add(url).catch(() => undefined);
              }
            })
          )
        )
      );
    }
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Never intercept API calls, streaming AI endpoints, TTS, or audio proxy streams
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) {
    return;
  }

  // Google Fonts: cache-first for fast offline Arabic/display typography
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(cacheFirst(request, FONT_CACHE));
    return;
  }

  // Only manage same-origin app shell & bundled content (JS includes duas, tasbih, Quranic reflections)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Navigation requests (HTML): network-first with cached app shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  // Same-origin static assets (JS, CSS, SVG, PNG, ICO, JSON, fonts)
  if (
    url.pathname.startsWith('/assets/') ||
    /\.(js|mjs|css|json|png|jpg|jpeg|webp|svg|ico|woff2?|ttf)$/i.test(url.pathname)
  ) {
    event.respondWith(staleWhileRevalidate(request, RUNTIME_CACHE));
  }
});

async function networkFirstNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') {
      cache.put('/', response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    const cached =
      (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match('/')) ||
      (await cache.match('/index.html'));
    if (cached) return cached;
    return new Response(
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Deen Islam World Hub — Offline</title><style>body{font-family:system-ui,sans-serif;background:#F6F7F5;color:#17211E;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}button{background:#0F5149;color:#fff;border:0;border-radius:10px;padding:12px 20px;font-weight:600;cursor:pointer;margin-top:16px}</style></head><body><main><h1>Deen Islam World Hub is offline</h1><p>Reconnect briefly once to cache the app shell for full offline reading, duas, and tasbih.</p><button onclick="location.reload()">Try again</button></main></body></html>',
      { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === 'opaque')) {
      cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok && response.type === 'basic') {
        cache.put(request, response.clone()).catch(() => undefined);
      }
      return response;
    })
    .catch(() => undefined);

  if (cached) {
    networkPromise.catch(() => undefined);
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) return networkResponse;
  return new Response('', { status: 504, statusText: 'Offline' });
}

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Deen Islam World Hub — Daily Reminder',
    body: 'Take a quiet moment for remembrance and prayer.',
    url: '/',
    tag: 'noor-reminder',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    event.notification.data && typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.focus();
            if ('navigate' in client && targetUrl !== '/') {
              return client.navigate(targetUrl);
            }
            return client;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
