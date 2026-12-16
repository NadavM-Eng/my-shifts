/* App shell cache: page loads instantly and works offline. Schedule data is never cached here (API calls are POST). */
const C = "shifts-v2";
const SHELL = ["./", "index.html", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const put = (req, res) => { if (res && res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(req, cp)); } return res; };
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (r.mode === "navigate" || u.pathname.endsWith("/") || u.pathname.endsWith(".html")) {
      // network first, so updates show up right away
      e.respondWith(fetch(r).then(res => put(r, res)).catch(() => caches.match(r, {ignoreSearch:true}).then(m => m || caches.match("index.html"))));
    } else {
      e.respondWith(caches.match(r, {ignoreSearch:true}).then(m => { const f = fetch(r).then(res => put(r, res)).catch(() => m); return m || f; }));
    }
  } else if (u.host === "fonts.googleapis.com" || u.host === "fonts.gstatic.com") {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; })));
  }
});
