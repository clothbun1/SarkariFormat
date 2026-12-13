const CACHE_NAME = 'sarkariformat-__BUILD_TIMESTAMP__';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
];

const STATIC_ASSET_EXTENSIONS = [
  '.js',
  '.mjs',
  '.css',
  '.png',
  '.svg',
  '.ico',
  '.woff2',
];

function isStaticAsset(pathname) {
  if (pathname === '/sw.js') return false;
  if (pathname.startsWith('/assets/')) return true;
  return STATIC_ASSET_EXTENSIONS.some((ext) => pathname.endsWith(ext));
}

function isScriptOrStyleAsset(pathname) {
  return (
    pathname.endsWith('.js') ||
    pathname.endsWith('.mjs') ||
    pathname.endsWith('.css')
  );
}

function isHtmlResponse(response) {
  if (!response) return false;
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  return contentType.includes('text/html');
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith('sarkariformat-') && key !== CACHE_NAME
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, copy);
            });
          }
          return response;
        })
        .catch(async () => {
          const cachedRoute = await caches.match(event.request);
          if (cachedRoute) return cachedRoute;
          return (
            (await caches.match('/index.html')) || (await caches.match('/'))
          );
        })
    );
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (
          cachedResponse &&
          !(isScriptOrStyleAsset(url.pathname) && isHtmlResponse(cachedResponse))
        ) {
          return cachedResponse;
        }

        return fetch(event.request).then((networkResponse) => {
          if (
            isScriptOrStyleAsset(url.pathname) &&
            isHtmlResponse(networkResponse)
          ) {
            return new Response('', {
              status: 404,
              statusText: 'Stale asset returned HTML fallback',
            });
          }

          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, copy);
            });
          }
          return networkResponse;
        });
      })
    );
  }
});
