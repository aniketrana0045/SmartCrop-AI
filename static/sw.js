/* SmartCrop AI — Offline-Ready Progressive Web App Service Worker */
const CACHE_NAME = "smartcrop-ai-pwa-v20261122h";

const PRECACHE_URLS = [
  "/",
  "/static/css/style.css?v=20261122h",
  "/static/js/translations.js?v=20261122h",
  "/static/js/knowledge_data.js?v=20261122h",
  "/static/js/app.js?v=20261122h",
  "/static/manifest.json",
  "/static/icons/icon-192.svg",
  "/api/knowledge",
  "/api/samples",
  "/static/samples/sample_apple_scab.jpg",
  "/static/samples/sample_corn_common_rust.jpg",
  "/static/samples/sample_grape_black_rot.jpg",
  "/static/samples/sample_pepper_healthy.jpg",
  "/static/samples/sample_potato_late_blight.jpg",
  "/static/samples/sample_tomato_early_blight.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => null)
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for static sample images & icons
  if (url.pathname.startsWith("/static/samples/") || url.pathname.startsWith("/static/icons/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return resp;
        });
      })
    );
    return;
  }

  // Network-first with offline cache fallback for HTML, CSS, JS, and /api/knowledge
  event.respondWith(
    fetch(request)
      .then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return resp;
      })
      .catch(() =>
        caches.match(request, { ignoreSearch: false }).then((cached) => {
          if (cached) return cached;
          if (request.mode === "navigate") {
            return caches.match("/");
          }
          return caches.match(request, { ignoreSearch: true });
        })
      )
  );
});
