/* سامانه مدیریت تجهیزات بصائر — PWA update-safe Service Worker */
const CACHE_NAME = 'equipment-v29';
const APP_SHELL = ['./', './index.html', './manifest.json'];
const OPTIONAL_ASSETS = [
  './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'
];

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Core shell is required; optional icons/CDN files must not block installation.
    for (const url of APP_SHELL) {
      try {
        const response = await fetch(new Request(url, {cache:'reload'}));
        if (response.ok) await cache.put(new Request(url), response);
      } catch (error) { /* offline install can still use the previous active worker */ }
    }
    await Promise.allSettled(OPTIONAL_ASSETS.map(async url => {
      try {
        const response = await fetch(new Request(url, {mode:url.startsWith('http')?'no-cors':'same-origin', cache:'reload'}));
        if (response.ok || response.type === 'opaque') await cache.put(url, response);
      } catch (error) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('equipment-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isLocal = url.origin === self.location.origin;
  const isQrLibrary = request.url === 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
  if (!isLocal && !isQrLibrary) return;
  // Never intercept authentication, database, or other API traffic.
  if (/\/(rest|auth|storage|functions)\/v1\//i.test(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request, {cache:'no-cache'});
        if (fresh && fresh.ok && isLocal) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', fresh.clone());
        }
        return fresh;
      } catch (error) {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    try {
      const fresh = await fetch(request, {cache:'no-cache'});
      if (fresh && (fresh.ok || fresh.type === 'opaque')) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, fresh.clone());
      }
      return fresh;
    } catch (error) {
      return (await caches.match(request, {ignoreSearch:true})) || Response.error();
    }
  })());
});
