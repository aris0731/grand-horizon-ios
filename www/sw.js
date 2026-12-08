const CACHE = "blackline-ops-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.mjs",
  "./ops_sim.mjs",
  "./pbr_materials.mjs",
  "./weapon_factory.mjs",
  "./enemy_factory.mjs",
  "./sector_builder.mjs",
  "./ops_world_3d.mjs",
  "./ops_audio.mjs",
  "./data/ops_data.json",
  "./art/key_art.jpg",
  "./assets/models/Soldier.glb",
  "./assets/sfx/carbine_1.mp3",
  "./assets/sfx/carbine_2.mp3",
  "./assets/sfx/sniper_1.mp3",
  "./assets/sfx/sniper_2.mp3",
  "./assets/sfx/suppressed_1.mp3",
  "./assets/sfx/smg_1.mp3",
  "./assets/sfx/reload_ar.mp3",
  "./assets/sfx/reload_sniper.mp3",
  "./assets/sfx/explosion_1.mp3",
  "./assets/sfx/explosion_2.mp3",
  "./assets/sfx/grenade_throw.mp3",
  "./assets/sfx/dry_click.mp3",
  "./vendor/three/build/three.module.js",
  "./vendor/three/build/three.core.js",
  "./vendor/three/examples/jsm/environments/RoomEnvironment.js",
  "./vendor/three/examples/jsm/objects/Sky.js",
  "./vendor/three/examples/jsm/loaders/GLTFLoader.js",
  "./vendor/three/examples/jsm/utils/SkeletonUtils.js",
  "./manifest.webmanifest",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
