const CACHE_NAME = "elapszero-biblioteca-v2-0";
const OTA_CACHE = "elapszero-ota-web-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith((async () => {
    try {
      const otaCache = await caches.open(OTA_CACHE);
      const pathNorm = url.pathname === "/" || url.pathname.endsWith("/")
        ? url.pathname + "index.html"
        : url.pathname;

      const hitExact = await otaCache.match(new Request(url.origin + url.pathname));
      if (hitExact) return hitExact;

      if (pathNorm !== url.pathname) {
        const hitIndex = await otaCache.match(new Request(url.origin + pathNorm));
        if (hitIndex) return hitIndex;
      }
    } catch {}

    try {
      return await fetch(e.request);
    } catch {
      const fallback = await caches.match(e.request);
      if (fallback) return fallback;
      const fallbackClean = await caches.match(new Request(url.origin + url.pathname));
      if (fallbackClean) return fallbackClean;
      throw new Error("Offline y sin caché.");
    }
  })());
});
