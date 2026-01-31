const CACHE_NAME = "practica1-cache";
const OFFLINE_URLS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/favicom.ico"
];
// Install
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
        return cache.addAll(OFFLINE_URLS);
        })
    );
    self.skipWaiting();
});
// Activate
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => 
        Promise.all(
            keys.map((key) => {
                if (key !== CACHE_NAME) {
                    return caches.delete(key);
                }
            })
        )
    )
  );
  self.clients.claim();
});
// Fetch
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
        return cached || fetch(event.request);
    })
  );
});