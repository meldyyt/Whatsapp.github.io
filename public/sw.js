const CACHE_NAME = 'wa-web-pwa-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Only cache local requests and skip any proxy or outer WhatsApp requests
  if (url.origin === self.location.origin && !url.pathname.startsWith('/proxy-wa')) {
    event.respondWith(
      caches.match(event.request).then((response) => {
        return response || fetch(event.request).catch(() => {
          // Return generic response if completely offline
          return new Response('Offline mode. Please check your internet connection.', {
            headers: { 'Content-Type': 'text/plain' }
          });
        });
      })
    );
  } else {
    event.respondWith(
      fetch(event.request).catch((err) => {
        console.warn('Network error fetching remote resource:', err);
        return new Response('Internet Connection Lost', { status: 503, statusText: 'Offline' });
      })
    );
  }
});
