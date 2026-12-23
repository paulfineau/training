/* Offline openen: bewaart de laatste versie van de app (en de coachpagina) op het toestel.
   Eerst het netwerk (max 3 s), anders de bewaarde versie. De sleutel uit de link wordt nooit mee bewaard.
   Trainingsdata (script.google.com) gaat hier niet langs: die bewaart de app zelf. */
const C = "training-v1";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.add(new Request("./", { cache: "reload" }))).catch(() => {})); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k.startsWith("training-")).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (r.mode === "navigate" && u.origin === location.origin) {
    const key = u.origin + u.pathname.replace(/index\.html$/, "");
    // no-cache: altijd bij de server navragen of er een nieuwe versie is (GitHub laat pagina's anders 10 min onthouden)
    const net = fetch(r.url, { cache: "no-cache", credentials: "same-origin" }).then(res => { if (res.ok) { const k = res.clone(); e.waitUntil(caches.open(C).then(c => c.put(key, k))); } return res; });
    net.catch(() => {});
    e.waitUntil(net.catch(() => {}));
    e.respondWith(caches.match(key).then(old => old ? Promise.race([net.catch(() => old), new Promise(ok => setTimeout(() => ok(old), 3000))]) : net));
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(C).then(c => c.match(r).then(old => old || fetch(r).then(res => { if (res.ok || res.type === "opaque") c.put(r, res.clone()); return res; }))));
  }
});
