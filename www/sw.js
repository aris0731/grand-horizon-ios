const CACHE = "apex-touge-v1.0.0";
const FILES = [
  "./", "./index.html", "./styles.css", "./manifest.webmanifest",
  "./data/touge_data.json", "./app.mjs", "./touge_sim.mjs",
  "./track_builder.mjs", "./car_factory.mjs", "./race_world_3d.mjs", "./touge_audio.mjs",
  "./art/apple-touch-icon.png", "./art/icon-192.png", "./art/icon-512.png",
  "./vendor/three/build/three.module.js", "./vendor/three/build/three.core.js"
];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(FILES.map((u) => c.add(u)))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r && r.status === 200) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)).catch(() => {}); }
    return r;
  }).catch(() => caches.match(e.request)));
});
