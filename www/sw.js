const CACHE_NAME = "elapszero-biblioteca-v1-9";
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
      const cleanReq = new Request(url.origin + url.pathname);
      const otaHit = await otaCache.match(cleanReq);
      if (otaHit) return otaHit;
    } catch {}

    try {
      return await fetch(e.request);
    } catch {
      const fallback = await caches.match(e.request);
      if (fallback) return fallback;
      throw new Error("Offline y sin caché.");
    }
  })());
});
