const CACHE_NAME = "sanfe-app-v6";
const APP_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./standings.json",
  "./manifest.webmanifest",
  "./assets/sanfe-crest.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;
  if (requestUrl.pathname.endsWith("/standings.json")) {
    const cacheKey = new URL("./standings.json", self.location.href).href;
    event.respondWith(
      fetch(event.request, { cache: "no-store" }).then((response) => {
        if (response.ok) caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, response.clone()));
        return response;
      }).catch(() => caches.match(cacheKey)),
    );
    return;
  }
  if (requestUrl.pathname.endsWith("/app.js")) {
    const cacheKey = new URL("./app.js", self.location.href).href;
    event.respondWith(
      fetch(event.request, { cache: "no-store" }).then((response) => {
        if (response.ok) caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, response.clone()));
        return response;
      }).catch(() => caches.match(cacheKey)),
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match("./index.html"))),
  );
});