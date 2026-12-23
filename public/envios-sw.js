// Service Worker liviano exclusivo para la PWA de NEA Envíos (/envios).
// Permite la instalación nativa en Chrome Android sin interferir con el catálogo ni las APIs.

const CACHE_NAME = "nea-envios-shell-v1";
const PRECACHE_URLS = [
  "/envios-manifest.webmanifest",
  "/icons/envios-192.png",
  "/icons/envios-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("nea-envios-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Nunca cachear endpoints API ni rutas fuera de /envios o íconos PWA
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  // Estrategia network-first para la navegación a /envios (con respaldo si se pierde señal momentáneamente)
  if (
    request.mode === "navigate" &&
    (url.pathname === "/envios" || url.pathname.startsWith("/envios/"))
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Cache-first para los íconos y manifest de la PWA
  if (
    url.pathname.startsWith("/icons/envios-") ||
    url.pathname === "/envios-manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
  }
});
