/* Service Worker — SATAK PWA
 * Strategi:
 *  - /api/**            : JANGAN disentuh (data billing harus selalu live) → passthrough.
 *  - cross-origin       : JANGAN di-cache (tile peta OSM, dll) → passthrough.
 *  - navigasi (HTML)    : network-first → fallback cache app shell → offline.html.
 *  - aset statis hash   : stale-while-revalidate (JS/CSS/gambar/font).
 * Naikkan CACHE_VERSION setiap deploy agar cache lama dibersihkan.
 */
const CACHE_VERSION = "v1";
const SHELL_CACHE = `satak-shell-${CACHE_VERSION}`;
const ASSET_CACHE = `satak-assets-${CACHE_VERSION}`;

// App shell minimal yang di-precache agar app tetap kebuka saat offline.
const SHELL_URLS = ["/", "/index.html", "/offline.html", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== ASSET_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// Izinkan halaman memicu update langsung (dipakai saat user klik "Muat ulang").
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function isStaticAsset(url) {
  return /\.(?:js|css|png|jpe?g|svg|gif|webp|ico|woff2?|ttf|eot)$/i.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Beda origin (tile peta, CDN) atau API → biarkan lewat apa adanya.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Navigasi halaman → network-first.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put("/index.html", copy));
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(SHELL_CACHE);
          return (
            (await cache.match(request)) ||
            (await cache.match("/index.html")) ||
            (await cache.match("/offline.html"))
          );
        })
    );
    return;
  }

  // Aset statis → stale-while-revalidate.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const network = fetch(request)
          .then((res) => {
            if (res && res.status === 200) cache.put(request, res.clone());
            return res;
          })
          .catch(() => null);
        return cached || (await network) || fetch(request);
      })
    );
  }
});
