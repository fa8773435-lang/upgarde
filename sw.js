const CACHE = "tempa-v5";
const FILES = ["./", "index.html", "style.css", "app.js", "extra.js", "more.js", "manifest.json", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/api/")) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); if (r.ok) caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
self.addEventListener("push", e => {
  const text = e.data ? e.data.text() : "Waktunya cek komitmenmu.";
  e.waitUntil(self.registration.showNotification("Tempa", { body: text, data: text, icon: "icon-192.png", actions: [{ action: "open", title: "Buka" }, { action: "snooze", title: "Tunda 15 menit" }] }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  if (e.action === "snooze") return e.waitUntil(self.registration.pushManager.getSubscription().then(s => s && fetch("api/snooze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: s.endpoint, text: e.notification.data }) })));
  e.waitUntil(clients.matchAll({ type: "window" }).then(l => l[0] ? l[0].focus() : clients.openWindow("./")));
});
