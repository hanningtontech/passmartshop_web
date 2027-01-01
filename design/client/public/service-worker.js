// Cache-first for static assets and images; supports back/forward and faster revisits.
const STATIC_CACHE = "static-v2";

const STATIC_ASSETS = ["/favicon.svg", "/favicon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== STATIC_CACHE).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Cache-first for Vite hashed assets and images
  if (
    sameOrigin &&
    (url.pathname.startsWith("/assets/") || request.destination === "image")
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          // A missing file is answered with the home page; never keep that as a script or picture.
          if (!response.ok || (response.headers.get("content-type") || "").includes("text/html")) return response;
          const copy = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          return response;
        });
      })
    );
  }
});
