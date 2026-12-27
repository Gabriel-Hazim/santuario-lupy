/* Service Worker — LUTFIA · Santuario Fractal (Offline-First + Stale-While-Revalidate) */
const BASE_VERSION = 'v1.1.0';
const APP_HASH = '5aed39466b';
const MEDIA_HASH = '3dc4be3ffb';
const CACHE_NAME = `santuario-lupy-${BASE_VERSION}-${APP_HASH}-${MEDIA_HASH}`;

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/media-manifest.js',
  './js/storage.js',
  './js/data.js',
  './js/audio.js',
  './js/fractals.js',
  './js/card-export.js',
  './js/app.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-512.png',
  './assets/og-preview.png'
];

const MEDIA_ASSETS = [];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // CORE_ASSETS obligatorios: si alguno falla, aborta la instalacion para no activar un SW roto
      await Promise.all(CORE_ASSETS.map((url) => cache.add(url)));
      // MEDIA_ASSETS opcionales: tolerantes si falta alguna pista pesada temporalmente
      await Promise.all(MEDIA_ASSETS.map((url) => cache.add(url).catch(() => null)));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('santuario-lupy-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // No interceptar Range requests (streaming/seek de audio MP3/WAV en iOS/Chrome)
  if (req.headers.has('range')) return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Recursos externos (ej. Google Fonts): network-first con fallback a cache
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Navegacion HTML: network-first con fallback offline a ./index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((m) => m || caches.match('./index.html') || caches.match('./'))
        )
    );
    return;
  }

  // Assets locales del mismo origen: stale-while-revalidate real
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const networkPromise = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkPromise);
        return cached;
      }
      return networkPromise.then((res) => res || Response.error());
    })
  );
});
