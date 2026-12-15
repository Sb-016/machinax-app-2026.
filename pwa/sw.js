const CACHE_VERSION = "machinax-pwa-v14";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./admin.html",
  "./manifest.json",
  "./config.json",
  "./styles.css",
  "./js/app.js",
  "./js/security.js",
  "./js/seed.js",
  "./js/supabase-client.js",
  "./js/repository.js",
  "./js/illustrations.js",
  "./js/screens-member.js",
  "./js/screens-wallet-profile.js",
  "./js/screens-admin.js",
  "./icons/icon-72.png",
  "./icons/icon-96.png",
  "./icons/icon-128.png",
  "./icons/icon-144.png",
  "./icons/icon-152.png",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-384.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./assets/fonts/space_grotesk.ttf",
  "./assets/fonts/plus_jakarta_sans.ttf",
  "./assets/fonts/jetbrains_mono.ttf",
  "./assets/images/hero-machinax.jpg",
  "./assets/images/tier-starter.jpg",
  "./assets/images/tier-industrial.jpg",
  "./assets/images/tier-enterprise.jpg",
  "./assets/images/machines/mch-01.jpg",
  "./assets/images/machines/mch-02.jpg",
  "./assets/images/machines/mch-03.jpg",
  "./assets/images/machines/mch-04.jpg",
  "./assets/images/machines/mch-05.jpg",
  "./assets/images/machines/mch-06.jpg",
  "./assets/images/machines/mch-07.jpg",
  "./assets/images/machines/mch-08.jpg",
  "./assets/images/machines/mch-09.jpg",
  "./assets/images/machines/mch-10.jpg",
  "./assets/images/machines/mch-11.jpg",
  "./assets/images/machines/mch-12.jpg"
];

self.addEventListener("install", (event) => {
  const staticAssets = CORE_ASSETS.filter((asset) => asset !== "./config.json");
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await cache.addAll(staticAssets);
      try {
        const cfgRes = await fetch("./config.json", { cache: "no-store" });
        if (cfgRes && cfgRes.ok) {
          await cache.put("./config.json", cfgRes);
        }
      } catch {
        // Ignore offline config precache failure; runtime fetches config.json directly.
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname === "/config.json" || url.pathname.endsWith("/config.json")) {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  if (url.pathname.endsWith(".js") || url.pathname.endsWith(".css")) {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
