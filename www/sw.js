// Network first for everything (so updates land at once); the cached copy only when offline. API calls are never cached.
const C = "nana-v11";
const SHELL = ["./", "index.html", "app.css", "app.js", "sleep.js", "festes.js", "festes-own.js", "pixel.js", "icons.js", "who.js", "manifest.webmanifest", "fonts/jersey-10.woff2", "icon-180.png", "icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.includes("/api/")) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
