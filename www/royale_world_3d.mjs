import * as THREE from "three";
import { buildIslandWorld } from "./island_builder.mjs";
import {
  createSoldierRig,
  animateSoldierRig,
  createFpsViewmodel,
  createTransportPlane,
  createVehicleMesh,
  createAirdropCrate,
} from "./actor_factory.mjs";
import {
  StormController,
  getEffectiveWeaponDamage,
  applyCombatDamage,
} from "./royale_sim.mjs";

const BOT_SUITS = ["#991b1b", "#7c2d12", "#374151", "#581c87", "#0f766e", "#854d0e", "#1e3a8a"];
const BOT_VISORS = ["#f97316", "#ef4444", "#eab308", "#ec4899", "#22d3ee"];

export class ApexIsland3D {
  constructor(canvas, data, audio, callbacks) {
    this.canvas = canvas;
    this.data = data;
    this.audio = audio;
    this.cb = callbacks || {};

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(65, 1, 0.15, 780);
    this.scene.add(this.camera);

    // FPS viewmodel attached to camera
    this.fpsView = createFpsViewmodel();
    this.fpsView.root.visible = false;
    this.camera.add(this.fpsView.root);

    // Lighting
    this.hemi = new THREE.HemisphereLight("#b8dcfa", "#4b5a42", 0.95);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight("#fff2d6", 2.35);
    this.sun.position.set(120, 190, 85);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 20;
    this.sun.shadow.camera.far = 480;
    const sc = 120;
    this.sun.shadow.camera.left = -sc;
    this.sun.shadow.camera.right = sc;
    this.sun.shadow.camera.top = sc;
    this.sun.shadow.camera.bottom = -sc;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // Dynamic world root
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // State
    this.mode = "lobby"; // "lobby" | "plane" | "skydiving" | "parachute" | "combat" | "gameover"
    this.cameraMode = "tps"; // "tps" | "fps" | "top"
    this.mapCfg = data.maps[0];
    this.scaleCfg = data.scales[1];
    this.skinCfg = data.skins[0];
    this.autoFire = true;

    this.island = null;
    this.storm = null;
    this.stormMesh = null;
    this.plane = null;
    this.player = null;
    this.bots = [];
    this.vehicles = [];
    this.lootItems = [];
    this.airdrops = [];
    this.bullets = [];
    this.grenades = [];
    this.fxParticles = [];
    this.topAimLaser = null;
    this.gunfireBlips = [];

    this.input = {
      moveX: 0,
      moveY: 0,
      firing: false,
      ads: false,
      sprint: false,
      jumpPressed: false,
    };

    this.elapsed = 0;
    this.time = 0;
    this.hitMarkerTimer = 0;
    this.damageFlashTimer = 0;
    this.recoilKick = 0;
    this.airdropTimer = 45;
    this.lastKillNotice = null;
    this.hudSyncTimer = 0;

    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    window.addEventListener("orientationchange", this._onResize);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", this._onResize);
    this.resize();

    this._lastTs = performance.now();
    this._raf = requestAnimationFrame((ts) => this._loop(ts));
  }

  resize() {
    const w = Math.max(320, window.visualViewport?.width || window.innerWidth);
    const h = Math.max(240, window.visualViewport?.height || window.innerHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _clearWorld() {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.bots = [];
    this.vehicles = [];
    this.lootItems = [];
    this.airdrops = [];
    this.bullets = [];
    this.grenades = [];
    this.fxParticles = [];
    this.gunfireBlips = [];
    this.plane = null;
    this.stormMesh = null;
    this.topAimLaser = null;
    this.fpsView.root.visible = false;
  }

  loadLobbyPreview(mapId, skinId, cameraMode) {
    this.mode = "lobby";
    this.cameraMode = cameraMode || this.cameraMode;
    this.mapCfg = this.data.maps.find((m) => m.id === mapId) || this.data.maps[0];
    this.skinCfg = this.data.skins.find((s) => s.id === skinId) || this.data.skins[0];

    this._clearWorld();
    this._applyThemeLighting();
    this.island = buildIslandWorld(this.mapCfg);
    this.worldGroup.add(this.island.group);

    // Hero operator standing on scenic central viewpoint
    const rig = createSoldierRig({ ...this.skinCfg, isPlayer: true });
    const py = this.island.sampleHeight(0, 18);
    rig.root.position.set(0, py, 18);
    this.worldGroup.add(rig.root);
    this.player = { rig, x: 0, y: py, z: 18, yaw: 0 };
  }

  _applyThemeLighting() {
    const m = this.mapCfg;
    this.scene.background = new THREE.Color(m.skyColor);
    this.scene.fog = new THREE.Fog(m.fogColor, m.fogNear, m.fogFar);
    this.sun.color.set(m.sunColor);
    this.sun.intensity = m.sunIntensity;
    this.hemi.color.set(m.hemiSky);
    this.hemi.groundColor.set(m.hemiGround);
  }

  setCameraMode(mode) {
    if (!["tps", "fps", "top"].includes(mode)) return;
    this.cameraMode = mode;
    if (this.player && this.mode !== "lobby") {
      this._syncCameraRigVisibility();
    }
  }

  _syncCameraRigVisibility() {
    if (!this.player) return;
    const inCar = !!this.player.vehicle;
    const isFpsCombat = this.cameraMode === "fps" && this.mode === "combat" && !inCar;
    this.player.rig.root.visible = !isFpsCombat && !inCar;
    this.fpsView.root.visible = isFpsCombat;
    if (this.topAimLaser) {
      this.topAimLaser.visible = this.cameraMode === "top" && this.mode === "combat" && !inCar;
    }
  }

  startMatch({ mapId, scaleId, cameraMode, skinId, autoFire }) {
    this.mapCfg = this.data.maps.find((m) => m.id === mapId) || this.data.maps[0];
    this.scaleCfg = this.data.scales.find((s) => s.id === scaleId) || this.data.scales[1];
    this.skinCfg = this.data.skins.find((s) => s.id === skinId) || this.data.skins[0];
    this.cameraMode = cameraMode || "tps";
    this.autoFire = autoFire ?? true;

    this._clearWorld();
    this._applyThemeLighting();
    this.island = buildIslandWorld(this.mapCfg);
    this.worldGroup.add(this.island.group);

    this.elapsed = 0;
    this.hitMarkerTimer = 0;
    this.damageFlashTimer = 0;
    this.lastKillNotice = null;
    this.airdropTimer = this.scaleCfg.airdropIntervalSec * 0.72;

    // Storm Controller & Glowing Cylindrical Energy Barrier
    this.storm = new StormController(
      this.data.stormPhases,
      this.scaleCfg.initialZoneRadius,
      this.scaleCfg.stormSpeedMult,
      Math.floor(Math.random() * 99999) + 1
    );
    const stormGeo = new THREE.CylinderGeometry(1, 1, 220, 48, 1, true);
    const stormMat = new THREE.MeshBasicMaterial({
      color: this.mapCfg.id === "scifi" ? "#a855f7" : "#38bdf8",
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.stormMesh = new THREE.Mesh(stormGeo, stormMat);
    this.stormMesh.position.set(this.storm.curX, 95, this.storm.curZ);
    this.stormMesh.scale.set(this.storm.curRadius, 1, this.storm.curRadius);
    this.worldGroup.add(this.stormMesh);

    // Random Transport Plane flight path across island
    const flightAngle = Math.random() * Math.PI * 2;
    const fDist = this.mapCfg.size * 0.48;
    const startX = -Math.cos(flightAngle) * fDist;
    const startZ = -Math.sin(flightAngle) * fDist;
    const endX = Math.cos(flightAngle) * fDist;
    const endZ = Math.sin(flightAngle) * fDist;

    const planeRig = createTransportPlane();
    this.worldGroup.add(planeRig.group);
    this.plane = {
      rig: planeRig,
      startX,
      startZ,
      endX,
      endZ,
      x: startX,
      y: 145,
      z: startZ,
      yaw: Math.atan2(endX - startX, endZ - startZ),
      progress: 0,
      speed: 0.042, // ~24 seconds across island
      active: true,
    };

    // Player entity
    const starterWeapon = this.data.weapons.find((w) => w.id === "smg_mp9");
    const playerRig = createSoldierRig({ ...this.skinCfg, isPlayer: true });
    this.worldGroup.add(playerRig.root);
    this.player = {
      id: "player",
      name: "YOU",
      isPlayer: true,
      alive: true,
      rig: playerRig,
      x: startX,
      y: 145,
      z: startZ,
      vy: 0,
      yaw: this.plane.yaw,
      pitch: -0.18,
      hp: 100,
      maxHp: 100,
      shield: 25,
      maxShield: 100,
      armorLevel: 1,
      medkits: 1,
      shieldCells: 1,
      grenades: 2,
      ammo: 72,
      kills: 0,
      damageDealt: 0,
      slots: [
        { weapon: starterWeapon, rarity: "common", mag: starterWeapon.magSize },
        null,
      ],
      activeSlot: 0,
      fireCooldown: 0,
      reloadTimer: 0,
      healTimer: 0,
      grounded: false,
      vehicle: null,
      muzzleTimer: 0,
      speed: 0,
      onPlane: true,
    };

    // TOP-mode crisp aim laser beam
    const laserGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 32),
    ]);
    this.topAimLaser = new THREE.Line(
      laserGeo,
      new THREE.LineBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.72 })
    );
    this.topAimLaser.visible = false;
    this.worldGroup.add(this.topAimLaser);

    // Spawn Drivable 4x4 Vehicles
    this._spawnVehicles();
    // Spawn Island Loot
    this._spawnIslandLoot();
    // Spawn AI Combatants (19 / 39 / 59 bots)
    this._spawnBots(this.scaleCfg.combatants - 1);

    this.mode = "plane";
    this._syncFpsWeaponColors();
    this._syncCameraRigVisibility();
    this.audio?.playDropHorn?.();
  }

  _spawnVehicles() {
    const anchors = [...this.island.vehicleAnchors];
    const count = Math.min(this.scaleCfg.vehicleCount, anchors.length);
    for (let i = 0; i < count; i++) {
      const a = anchors[i];
      const mesh = createVehicleMesh(this.mapCfg.id);
      mesh.group.position.set(a.x, a.y, a.z);
      mesh.group.rotation.y = a.yaw;
      this.worldGroup.add(mesh.group);
      this.vehicles.push({
        id: `veh_${i}`,
        mesh,
        x: a.x,
        y: a.y,
        z: a.z,
        yaw: a.yaw,
        speed: 0,
        hp: 260,
        maxHp: 260,
        driver: null,
      });
    }
  }

  _spawnIslandLoot() {
    const anchors = this.island.lootAnchors;
    const regularWeapons = this.data.weapons.filter((w) => !w.airdropOnly);
    const rarityKeys = ["common", "common", "rare", "rare", "epic", "legendary"];

    const total = this.scaleCfg.lootCount;
    for (let i = 0; i < total; i++) {
      let x, z, y;
      if (i < anchors.length) {
        x = anchors[i].x + (Math.random() - 0.5) * 4;
        z = anchors[i].z + (Math.random() - 0.5) * 4;
        y = this.island.sampleHeight(x, z);
      } else {
        const ang = Math.random() * Math.PI * 2;
        const r = 16 + Math.sqrt(Math.random()) * (this.mapCfg.size * 0.36);
        x = Math.cos(ang) * r;
        z = Math.sin(ang) * r;
        y = this.island.sampleHeight(x, z);
        if (y < 1.5) continue;
      }

      const roll = Math.random();
      if (roll < 0.48) {
        const w = regularWeapons[Math.floor(Math.random() * regularWeapons.length)];
        const rarity = rarityKeys[Math.floor(Math.random() * rarityKeys.length)];
        this._createLootItem({ x, y, z, kind: "weapon", weapon: w, rarity });
      } else if (roll < 0.66) {
        const lvl = Math.random() < 0.16 ? 3 : Math.random() < 0.45 ? 2 : 1;
        this._createLootItem({ x, y, z, kind: "armor", armorLevel: lvl, rarity: lvl === 3 ? "epic" : lvl === 2 ? "rare" : "common" });
      } else if (roll < 0.80) {
        this._createLootItem({ x, y, z, kind: "medkit", rarity: "rare" });
      } else if (roll < 0.91) {
        this._createLootItem({ x, y, z, kind: "shield", rarity: "rare" });
      } else {
        this._createLootItem({ x, y, z, kind: "grenade", rarity: "epic" });
      }
    }
  }

  _createLootItem({ x, y, z, kind, weapon = null, rarity = "common", armorLevel = 0 }) {
    const rDef = this.data.rarities[rarity] || this.data.rarities.common;
    const g = new THREE.Group();
    g.position.set(x, y + 0.55, z);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(kind === "weapon" ? 1.05 : 0.72, 0.45, 0.62),
      new THREE.MeshStandardMaterial({
        color: rDef.color,
        emissive: rDef.color,
        emissiveIntensity: 0.35,
        roughness: 0.38,
        flatShading: true,
      })
    );
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.22, 4.2, 6, 1, true),
      new THREE.MeshBasicMaterial({
        color: rDef.color,
        transparent: true,
        opacity: rarity === "legendary" ? 0.45 : 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 2.1;
    g.add(box, beam);
    this.worldGroup.add(g);

    const item = {
      id: `loot_${Math.random().toString(36).slice(2, 9)}`,
      mesh: g,
      box,
      x,
      y,
      z,
      kind,
      weapon,
      rarity,
      armorLevel,
      collected: false,
    };
    this.lootItems.push(item);
    return item;
  }

  _spawnBots(count) {
    const regularWeapons = this.data.weapons.filter((w) => !w.airdropOnly);
    const names = this.data.botNames;
    for (let i = 0; i < count; i++) {
      const suit = BOT_SUITS[i % BOT_SUITS.length];
      const visor = BOT_VISORS[i % BOT_VISORS.length];
      const rig = createSoldierRig({ suit, vest: "#18181b", visor, isPlayer: false });
      this.worldGroup.add(rig.root);

      // Pick a target POI or open area inside initial safe zone
      const poi = this.mapCfg.pois[i % this.mapCfg.pois.length];
      const spreadA = Math.random() * Math.PI * 2;
      const spreadR = 12 + Math.random() * 58;
      const targetX = Math.max(-245, Math.min(245, poi.x + Math.cos(spreadA) * spreadR));
      const targetZ = Math.max(-245, Math.min(245, poi.z + Math.sin(spreadA) * spreadR));

      // Staggered parachute descent from sky
      const dropDelay = 1.5 + Math.random() * 11;
      const w = regularWeapons[Math.floor(Math.random() * regularWeapons.length)];
      const rarity = Math.random() < 0.14 ? "epic" : Math.random() < 0.45 ? "rare" : "common";

      rig.root.position.set(targetX, 138, targetZ);
      rig.root.visible = false;

      this.bots.push({
        id: `bot_${i}`,
        name: names[i % names.length] + (i >= names.length ? `_${i}` : ""),
        isPlayer: false,
        alive: true,
        rig,
        x: targetX + (Math.random() - 0.5) * 35,
        y: 138,
        z: targetZ + (Math.random() - 0.5) * 35,
        targetX,
        targetZ,
        yaw: Math.random() * Math.PI * 2,
        hp: 100,
        maxHp: 100,
        shield: Math.random() < 0.5 ? 25 : 50,
        armorLevel: Math.random() < 0.35 ? 2 : 1,
        weapon: w,
        rarity,
        fireCooldown: 0.4 + Math.random() * 0.8,
        state: "waiting_drop", // "waiting_drop" | "parachuting" | "roam" | "combat"
        dropDelay,
        strafeDir: Math.random() < 0.5 ? 1 : -1,
        strafeTimer: 1.5 + Math.random() * 2,
        muzzleTimer: 0,
        speed: 0,
        skill: 0.45 + Math.random() * 0.42,
      });
    }
  }

  // ---- Player Actions called from UI / Keyboard ----
  triggerJumpOrChute() {
    if (this.mode === "plane") {
      this.mode = "skydiving";
      this.player.onPlane = false;
      this.player.x = this.plane.x;
      this.player.y = this.plane.y - 4;
      this.player.z = this.plane.z;
      this.player.vy = -12;
      this.player.yaw = this.plane.yaw;
      this.audio?.playChuteOpen?.();
      this._syncCameraRigVisibility();
      return;
    }
    if (this.mode === "skydiving") {
      this.mode = "parachute";
      this.audio?.playChuteOpen?.();
      return;
    }
    if (this.mode === "combat" && this.player.grounded && !this.player.vehicle) {
      this.player.vy = 8.4;
      this.player.grounded = false;
    }
  }

  addLookDelta(dx, dy) {
    if (!this.player) return;
    if (this.cameraMode === "top") {
      // Horizontal drag rotates aim direction cleanly in TOP view
      this.player.yaw -= dx * 0.0065;
      return;
    }
    const sens = this.input.ads ? 0.0021 : 0.0038;
    this.player.yaw -= dx * sens;
    this.player.pitch = Math.max(-1.05, Math.min(0.85, this.player.pitch - dy * sens));
  }

  setTopAimWorldDelta(nx, nz) {
    if (!this.player || (Math.abs(nx) < 0.08 && Math.abs(nz) < 0.08)) return;
    this.player.yaw = Math.atan2(nx, nz);
  }

  switchWeaponSlot(idx) {
    if (!this.player || this.mode !== "combat") return;
    if (this.player.slots[idx]) {
      this.player.activeSlot = idx;
      this.player.reloadTimer = 0;
      this._syncFpsWeaponColors();
      this.audio?.playPickup?.();
    }
  }

  triggerReload() {
    if (!this.player || this.mode !== "combat") return;
    const slot = this.player.slots[this.player.activeSlot];
    if (!slot || this.player.reloadTimer > 0) return;
    if (slot.mag >= slot.weapon.magSize || this.player.ammo <= 0) return;
    this.player.reloadTimer = slot.weapon.reloadSec;
    this.audio?.playReload?.();
  }

  triggerHeal() {
    if (!this.player || this.mode !== "combat" || this.player.healTimer > 0) return;
    if (this.player.hp < this.player.maxHp && this.player.medkits > 0) {
      this.player.medkits--;
      this.player.healTimer = 1.6;
      this.player.healKind = "medkit";
      this.audio?.playHeal?.();
    } else if (this.player.shield < this.player.maxShield && this.player.shieldCells > 0) {
      this.player.shieldCells--;
      this.player.healTimer = 1.2;
      this.player.healKind = "shield";
      this.audio?.playHeal?.();
    }
  }

  triggerGrenade() {
    if (!this.player || this.mode !== "combat" || this.player.vehicle || this.player.grenades <= 0) return;
    this.player.grenades--;
    const dir = this._getPlayerAimDir();
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({ color: "#22c55e", emissive: "#ef4444", emissiveIntensity: 0.45, flatShading: true })
    );
    const sx = this.player.x + dir.x * 1.1;
    const sy = this.player.y + 1.5;
    const sz = this.player.z + dir.z * 1.1;
    mesh.position.set(sx, sy, sz);
    this.worldGroup.add(mesh);
    this.grenades.push({
      mesh,
      owner: this.player,
      x: sx,
      y: sy,
      z: sz,
      vx: dir.x * 24,
      vy: Math.max(6.5, dir.y * 18 + 8.5),
      vz: dir.z * 24,
      fuse: 2.1,
    });
    this.audio?.playPickup?.();
  }

  triggerInteract() {
    if (!this.player) return;
    if (this.mode === "plane") {
      this.triggerJumpOrChute();
      return;
    }
    if (this.mode !== "combat") return;

    // Exit vehicle if currently driving
    if (this.player.vehicle) {
      const v = this.player.vehicle;
      v.driver = null;
      this.player.vehicle = null;
      this.player.x = v.x + Math.cos(v.yaw) * 3.0;
      this.player.z = v.z - Math.sin(v.yaw) * 3.0;
      this.player.y = this.island.sampleHeight(this.player.x, this.player.z);
      this._syncCameraRigVisibility();
      return;
    }

    // Check nearby supply drop crate first
    for (const ad of this.airdrops) {
      if (!ad.opened && ad.landed && Math.hypot(ad.x - this.player.x, ad.z - this.player.z) < 5.5) {
        this._openAirdrop(ad);
        return;
      }
    }

    // Check nearby weapon loot
    const nearWeapon = this._findNearestInteractableWeapon();
    if (nearWeapon) {
      this._pickupWeapon(nearWeapon);
      return;
    }

    // Check nearby drivable vehicle
    const nearVeh = this._findNearestVehicle();
    if (nearVeh) {
      nearVeh.driver = this.player;
      this.player.vehicle = nearVeh;
      this.audio?.playVehicleStart?.();
      this._syncCameraRigVisibility();
    }
  }

  _openAirdrop(ad) {
    ad.opened = true;
    ad.mesh.smoke.visible = false;
    const legWeapons = this.data.weapons.filter((w) => w.airdropOnly);
    const chosen = legWeapons[Math.floor(Math.random() * legWeapons.length)];
    this._pickupWeapon({
      weapon: chosen,
      rarity: "legendary",
      collected: false,
      mesh: null,
    });
    this.player.armorLevel = 3;
    this.player.shield = 100;
    this.player.medkits += 2;
    this.player.ammo += 80;
    this.audio?.playAirdropOpen?.();
    this.lastKillNotice = { text: `開啟傳奇空投：獲得 ${chosen.name} + 3級甲！`, color: "#f59e0b", ttl: 3.5 };
  }

  _pickupWeapon(item) {
    item.collected = true;
    if (item.mesh) this.worldGroup.remove(item.mesh);
    const newSlot = { weapon: item.weapon, rarity: item.rarity, mag: item.weapon.magSize };
    if (!this.player.slots[1]) {
      this.player.slots[1] = newSlot;
      this.player.activeSlot = 1;
    } else {
      this.player.slots[this.player.activeSlot] = newSlot;
    }
    this.player.ammo += item.weapon.magSize * 2;
    this.player.reloadTimer = 0;
    this._syncFpsWeaponColors();
    this.audio?.playPickup?.();
  }

  _syncFpsWeaponColors() {
    const slot = this.player?.slots?.[this.player.activeSlot];
    if (!slot) return;
    this.fpsView.matBody.color.set(slot.weapon.color);
    this.fpsView.matAccent.color.set(this.data.rarities[slot.rarity]?.color || slot.weapon.accent);
  }

  _findNearestInteractableWeapon() {
    let best = null;
    let bestD = 3.6;
    for (const item of this.lootItems) {
      if (item.collected || item.kind !== "weapon") continue;
      const d = Math.hypot(item.x - this.player.x, item.z - this.player.z);
      if (d < bestD) {
        bestD = d;
        best = item;
      }
    }
    return best;
  }

  _findNearestVehicle() {
    let best = null;
    let bestD = 5.4;
    for (const v of this.vehicles) {
      if (v.hp <= 0 || v.driver) continue;
      const d = Math.hypot(v.x - this.player.x, v.z - this.player.z);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  _getContextPrompt() {
    if (this.mode === "plane") return { action: "jump", label: "按此跳傘 JUMP" };
    if (this.mode === "skydiving") return { action: "chute", label: "提前開傘 CHUTE" };
    if (this.mode !== "combat") return null;
    if (this.player.vehicle) return { action: "exit", label: "離開吉普車 [E]" };
    for (const ad of this.airdrops) {
      if (!ad.opened && ad.landed && Math.hypot(ad.x - this.player.x, ad.z - this.player.z) < 5.5) {
        return { action: "airdrop", label: "開啟傳奇空投箱 [E]" };
      }
    }
    const w = this._findNearestInteractableWeapon();
    if (w) {
      const rName = this.data.rarities[w.rarity]?.name || "";
      return { action: "loot", label: `拾取 [${rName}] ${w.weapon.name} [E]` };
    }
    const v = this._findNearestVehicle();
    if (v) return { action: "vehicle", label: "駕駛越野吉普車 [E]" };
    return null;
  }

  // ---- Main Animation Loop ----
  _loop(ts) {
    this._raf = requestAnimationFrame((t) => this._loop(t));
    const dt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
    this._lastTs = ts;
    this.time += dt;

    if (this.mode === "lobby") {
      this._updateLobby(dt);
    } else if (this.mode !== "gameover") {
      this._updateMatch(dt);
    }

    this.renderer.render(this.scene, this.camera);
  }

  _updateLobby(dt) {
    if (!this.player) return;
    const angle = this.time * 0.24;
    const px = this.player.x;
    const py = this.player.y;
    const pz = this.player.z;
    this.camera.fov = 52;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(px + Math.sin(angle) * 6.5, py + 2.6, pz + Math.cos(angle) * 6.5);
    this.camera.lookAt(px, py + 1.35, pz);
    animateSoldierRig(this.player.rig, { speed: 0, aiming: true, parachuting: false, recoil: 0, time: this.time });
  }

  _updateMatch(dt) {
    this.elapsed += dt;
    if (this.hitMarkerTimer > 0) this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    if (this.damageFlashTimer > 0) this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
    if (this.recoilKick > 0) this.recoilKick = Math.max(0, this.recoilKick - dt * 6.5);
    if (this.lastKillNotice) {
      this.lastKillNotice.ttl -= dt;
      if (this.lastKillNotice.ttl <= 0) this.lastKillNotice = null;
    }

    // 1. Update Transport Plane
    this._updatePlane(dt);

    // 2. Update Storm & Visual Wall
    this.storm.update(dt);
    if (this.stormMesh) {
      this.stormMesh.position.set(this.storm.curX, 95, this.storm.curZ);
      const r = Math.max(0.5, this.storm.curRadius);
      this.stormMesh.scale.set(r, 1, r);
    }

    // 3. Periodic Red-Smoke Air Drops
    if (this.mode === "combat") {
      this.airdropTimer -= dt;
      if (this.airdropTimer <= 0 && this.airdrops.length < 4 && this.storm.curRadius > 35) {
        this._spawnAirdrop();
        this.airdropTimer = this.scaleCfg.airdropIntervalSec;
      }
    }
    this._updateAirdrops(dt);

    // 4. Update Player (Plane / Skydiving / Parachute / Combat / Driving)
    this._updatePlayer(dt);

    // 5. Update AI Bots (Drop, Loot/Roam, Storm Evade, Fight Player & Each Other!)
    this._updateBots(dt);

    // 6. Update Bullets, Grenades, Loot Spin, Particles
    this._updateBullets(dt);
    this._updateGrenades(dt);
    this._updateLootAndFx(dt);

    // 7. Update Camera (TPS / FPS / TOP) & Shadow target
    this._updateCamera(dt);

    // 8. Check Victory / Elimination
    const aliveBots = this.bots.reduce((acc, b) => acc + (b.alive ? 1 : 0), 0);
    const totalAlive = aliveBots + (this.player.alive ? 1 : 0);
    if (this.player.alive && aliveBots === 0 && this.mode === "combat") {
      this._finishMatch(1);
      return;
    }

    // 9. Throttled HUD callback (~15 Hz)
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.065) {
      this.hudSyncTimer = 0;
      this.cb.onHudUpdate?.(this._buildHudSnapshot(totalAlive));
    }
  }

  _updatePlane(dt) {
    if (!this.plane || !this.plane.active) return;
    this.plane.progress += this.plane.speed * dt;
    for (const p of this.plane.rig.props) p.rotation.z += dt * 26;
    const t = this.plane.progress;
    this.plane.x = this.plane.startX + (this.plane.endX - this.plane.startX) * t;
    this.plane.z = this.plane.startZ + (this.plane.endZ - this.plane.startZ) * t;
    this.plane.rig.group.position.set(this.plane.x, this.plane.y, this.plane.z);
    this.plane.rig.group.rotation.y = this.plane.yaw;

    if (this.mode === "plane") {
      this.player.x = this.plane.x;
      this.player.y = this.plane.y;
      this.player.z = this.plane.z;
      this.player.rig.root.visible = false;
      if (t >= 0.88) {
        this.triggerJumpOrChute();
      }
    }
    if (t >= 1.2) {
      this.plane.active = false;
      this.plane.rig.group.visible = false;
    }
  }

  _spawnAirdrop() {
    const ang = Math.random() * Math.PI * 2;
    const r = Math.random() * Math.max(20, this.storm.nextRadius * 0.72);
    const x = this.storm.nextX + Math.cos(ang) * r;
    const z = this.storm.nextZ + Math.sin(ang) * r;
    const groundY = Math.max(2.0, this.island.sampleHeight(x, z));
    const mesh = createAirdropCrate();
    mesh.group.position.set(x, 125, z);
    this.worldGroup.add(mesh.group);
    this.airdrops.push({
      x,
      y: 125,
      z,
      groundY,
      mesh,
      landed: false,
      opened: false,
    });
    this.lastKillNotice = { text: "空投物資已投放！尋找紅色煙柱領取傳奇武器", color: "#ef4444", ttl: 4.0 };
    this.audio?.playDropHorn?.();
  }

  _updateAirdrops(dt) {
    for (const ad of this.airdrops) {
      if (!ad.landed) {
        ad.y = Math.max(ad.groundY, ad.y - 14 * dt);
        ad.mesh.group.position.set(ad.x, ad.y, ad.z);
        ad.mesh.group.rotation.y += dt * 0.4;
        if (ad.y <= ad.groundY + 0.05) {
          ad.landed = true;
          ad.mesh.chute.visible = false;
        }
      } else if (!ad.opened) {
        ad.mesh.smoke.rotation.y += dt * 0.7;
      }
    }
  }

  _updatePlayer(dt) {
    const p = this.player;
    if (!p || !p.alive) return;

    if (this.mode === "plane") return;

    // Skydiving & Parachute Glide
    if (this.mode === "skydiving" || this.mode === "parachute") {
      const groundY = this.island.sampleHeight(p.x, p.z);
      const isChute = this.mode === "parachute";
      const fallSpeed = isChute ? 11.5 : 32.0;
      const horizSpeed = isChute ? 20.0 : 28.0;

      const fwdX = Math.sin(p.yaw);
      const fwdZ = Math.cos(p.yaw);
      const rightX = Math.cos(p.yaw);
      const rightZ = -Math.sin(p.yaw);

      const mx = this.input.moveX;
      const my = this.input.moveY || 0.45; // slight forward glide
      p.x += (fwdX * my + rightX * mx) * horizSpeed * dt;
      p.z += (fwdZ * my + rightZ * mx) * horizSpeed * dt;
      p.y -= fallSpeed * dt;

      const bound = this.mapCfg.size * 0.45;
      p.x = Math.max(-bound, Math.min(bound, p.x));
      p.z = Math.max(-bound, Math.min(bound, p.z));

      if (!isChute && p.y - groundY < 34) {
        this.mode = "parachute";
        this.audio?.playChuteOpen?.();
      }
      if (p.y <= groundY + 0.1) {
        p.y = groundY;
        p.vy = 0;
        p.grounded = true;
        this.mode = "combat";
        this._syncCameraRigVisibility();
      }

      p.rig.root.position.set(p.x, p.y, p.z);
      p.rig.root.rotation.y = p.yaw;
      animateSoldierRig(p.rig, { speed: 4, aiming: false, parachuting: true, recoil: 0, time: this.time });
      return;
    }

    // ---- Combat Mode ----
    // Storm Damage
    if (this.storm.isOutside(p.x, p.z)) {
      const res = applyCombatDamage(p, this.storm.currentDps * dt, true);
      p.hp = res.hp;
      this.damageFlashTimer = Math.max(this.damageFlashTimer, 0.15);
      if (res.eliminated) {
        this._eliminatePlayer("毒圈風暴");
        return;
      }
    }

    // Driving Vehicle Mode
    if (p.vehicle) {
      const v = p.vehicle;
      const accel = this.input.moveY * 26;
      const steer = -this.input.moveX;
      v.speed += accel * dt;
      v.speed *= Math.exp(-1.15 * dt);
      v.speed = Math.max(-12, Math.min(32, v.speed));
      if (Math.abs(v.speed) > 0.8) {
        v.yaw += steer * (v.speed > 0 ? 1 : -1) * 1.95 * Math.min(1, Math.abs(v.speed) / 8) * dt;
      }
      const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
      const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
      if (!this._collidesSolid(nx, nz, 1.85)) {
        v.x = nx;
        v.z = nz;
      } else {
        v.speed *= -0.35;
      }
      const bound = this.mapCfg.size * 0.44;
      v.x = Math.max(-bound, Math.min(bound, v.x));
      v.z = Math.max(-bound, Math.min(bound, v.z));
      v.y = Math.max(0.2, this.island.sampleHeight(v.x, v.z));
      v.mesh.group.position.set(v.x, v.y, v.z);
      v.mesh.group.rotation.y = v.yaw;
      for (const w of v.mesh.wheels) w.rotation.x += v.speed * dt * 1.6;

      p.x = v.x;
      p.y = v.y + 1.1;
      p.z = v.z;
      p.speed = Math.abs(v.speed);

      // Ram enemies at high speed!
      if (Math.abs(v.speed) > 10) {
        for (const b of this.bots) {
          if (!b.alive) continue;
          if (Math.hypot(b.x - v.x, b.z - v.z) < 2.8) {
            this._damageBot(b, 85, p, false);
          }
        }
      }
      return;
    }

    // On-Foot Movement (relative to camera yaw in TPS/FPS, world-aligned in TOP!)
    let moveWorldX = 0;
    let moveWorldZ = 0;
    if (this.cameraMode === "top") {
      moveWorldX = this.input.moveX;
      moveWorldZ = -this.input.moveY;
    } else {
      const fwdX = Math.sin(p.yaw);
      const fwdZ = Math.cos(p.yaw);
      const rightX = -Math.cos(p.yaw);
      const rightZ = Math.sin(p.yaw);
      moveWorldX = fwdX * this.input.moveY + rightX * this.input.moveX;
      moveWorldZ = fwdZ * this.input.moveY + rightZ * this.input.moveX;
    }

    const moveMag = Math.hypot(moveWorldX, moveWorldZ);
    const maxSpeed = this.input.ads ? 5.6 : this.input.sprint || moveMag > 0.85 ? 11.4 : 8.4;
    if (moveMag > 0.04) {
      const nx = moveWorldX / Math.max(1, moveMag);
      const nz = moveWorldZ / Math.max(1, moveMag);
      const stepX = p.x + nx * maxSpeed * dt;
      const stepZ = p.z + nz * maxSpeed * dt;
      if (!this._collidesSolid(stepX, p.z, 0.72)) p.x = stepX;
      if (!this._collidesSolid(p.x, stepZ, 0.72)) p.z = stepZ;
      p.speed = maxSpeed * Math.min(1, moveMag);
    } else {
      p.speed = 0;
    }

    // Keep inside island coast
    const bound = this.mapCfg.size * 0.44;
    p.x = Math.max(-bound, Math.min(bound, p.x));
    p.z = Math.max(-bound, Math.min(bound, p.z));

    // Gravity & Grounding
    const groundY = Math.max(-0.5, this.island.sampleHeight(p.x, p.z));
    p.vy -= 22 * dt;
    p.y += p.vy * dt;
    if (p.y <= groundY) {
      p.y = groundY;
      p.vy = 0;
      p.grounded = true;
    }

    // Auto-loot consumables / armor upgrades / empty weapon slot on walk-over
    this._checkPlayerAutoLoot();

    // Reloading & Healing timers
    if (p.reloadTimer > 0) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        const slot = p.slots[p.activeSlot];
        if (slot) {
          const need = slot.weapon.magSize - slot.mag;
          const take = Math.min(need, p.ammo);
          slot.mag += take;
          p.ammo -= take;
        }
        p.reloadTimer = 0;
      }
    }
    if (p.healTimer > 0) {
      p.healTimer -= dt;
      if (p.healTimer <= 0) {
        if (p.healKind === "medkit") p.hp = Math.min(p.maxHp, p.hp + 55);
        else p.shield = Math.min(p.maxShield, p.shield + 50);
        p.healTimer = 0;
      }
    }

    // Firing (Manual OR Smart Auto-Fire when locked onto unobstructed enemy!)
    if (p.fireCooldown > 0) p.fireCooldown -= dt;
    let shouldFire = this.input.firing;
    let autoTargetBot = null;

    if (this.autoFire && !shouldFire) {
      autoTargetBot = this._findAutoFireTarget();
      if (autoTargetBot) shouldFire = true;
    }

    if (shouldFire && p.fireCooldown <= 0 && p.reloadTimer <= 0) {
      this._firePlayerWeapon(autoTargetBot);
    }

    // Animate Player Rig & FPS Viewmodel
    p.rig.root.position.set(p.x, p.y, p.z);
    p.rig.root.rotation.y = p.yaw;
    if (p.muzzleTimer > 0) p.muzzleTimer -= dt;
    p.rig.muzzleFlash.visible = p.muzzleTimer > 0;
    this.fpsView.flash.visible = p.muzzleTimer > 0;

    animateSoldierRig(p.rig, {
      speed: p.speed,
      aiming: this.input.ads || this.input.firing,
      parachuting: false,
      recoil: this.recoilKick,
      time: this.time,
    });

    // Subtle FPS weapon sway & ADS centering
    if (this.fpsView.root.visible) {
      const bob = p.speed > 1 ? Math.sin(this.time * 11) * 0.014 : Math.sin(this.time * 2) * 0.004;
      const targetX = this.input.ads ? 0.0 : 0.28;
      const targetY = this.input.ads ? -0.17 : -0.24 + bob;
      const targetZ = (this.input.ads ? -0.40 : -0.52) + this.recoilKick * 0.14;
      this.fpsView.gun.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), Math.min(1, dt * 16));
      this.fpsView.gun.rotation.x = this.recoilKick * 0.45 - (p.reloadTimer > 0 ? 0.55 : 0);
    }

    // Update TOP laser sight line
    if (this.topAimLaser && this.topAimLaser.visible) {
      this.topAimLaser.position.set(p.x, p.y + 1.25, p.z);
      this.topAimLaser.rotation.y = p.yaw;
    }
  }

  _checkPlayerAutoLoot() {
    const p = this.player;
    for (const item of this.lootItems) {
      if (item.collected) continue;
      if (Math.hypot(item.x - p.x, item.z - p.z) > 2.35) continue;

      if (item.kind === "medkit") {
        item.collected = true;
        this.worldGroup.remove(item.mesh);
        p.medkits++;
        this.audio?.playPickup?.();
      } else if (item.kind === "shield") {
        item.collected = true;
        this.worldGroup.remove(item.mesh);
        p.shieldCells++;
        if (p.shield < p.maxShield) p.shield = Math.min(p.maxShield, p.shield + 25);
        this.audio?.playPickup?.();
      } else if (item.kind === "grenade") {
        item.collected = true;
        this.worldGroup.remove(item.mesh);
        p.grenades++;
        this.audio?.playPickup?.();
      } else if (item.kind === "armor" && item.armorLevel > p.armorLevel) {
        item.collected = true;
        this.worldGroup.remove(item.mesh);
        p.armorLevel = item.armorLevel;
        p.shield = Math.min(p.maxShield, p.shield + 45);
        this.audio?.playPickup?.();
      } else if (item.kind === "weapon" && !p.slots[1]) {
        this._pickupWeapon(item);
      }
    }
  }

  _getPlayerAimDir() {
    const p = this.player;
    if (this.cameraMode === "top") {
      return new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)).normalize();
    }
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    return dir.normalize();
  }

  _findAutoFireTarget() {
    const p = this.player;
    const slot = p.slots[p.activeSlot];
    if (!slot || slot.mag <= 0) return null;
    const aimDir = this._getPlayerAimDir();
    const maxR = Math.min(slot.weapon.range, 130);
    const cosLimit = this.cameraMode === "top" ? Math.cos(0.24) : Math.cos(this.input.ads ? 0.08 : 0.14);

    let best = null;
    let bestScore = Infinity;
    const originX = p.x;
    const originY = p.y + 1.55;
    const originZ = p.z;

    for (const b of this.bots) {
      if (!b.alive || b.state === "waiting_drop") continue;
      const dx = b.x - originX;
      const dy = (b.y + 1.25) - originY;
      const dz = b.z - originZ;
      const d = Math.hypot(dx, dy, dz);
      if (d > maxR || d < 1.2) continue;

      let dot;
      if (this.cameraMode === "top") {
        const hd = Math.hypot(dx, dz);
        dot = (dx * aimDir.x + dz * aimDir.z) / Math.max(0.01, hd);
      } else {
        dot = (dx * aimDir.x + dy * aimDir.y + dz * aimDir.z) / d;
      }
      if (dot < cosLimit) continue;
      if (this._lineBlockedByCover(originX, originY, originZ, b.x, b.y + 1.25, b.z)) continue;

      if (d < bestScore) {
        bestScore = d;
        best = b;
      }
    }
    return best;
  }

  _firePlayerWeapon(lockBot = null) {
    const p = this.player;
    const slot = p.slots[p.activeSlot];
    if (!slot) return;
    if (slot.mag <= 0) {
      this.triggerReload();
      return;
    }

    slot.mag--;
    p.fireCooldown = 1 / slot.weapon.fireRate;
    p.muzzleTimer = 0.06;
    this.recoilKick = Math.min(1, this.recoilKick + slot.weapon.recoil * 10);
    if (this.cameraMode !== "top") {
      p.pitch = Math.min(0.85, p.pitch + slot.weapon.recoil * (this.input.ads ? 0.35 : 0.6));
    }

    const origin = new THREE.Vector3(p.x, p.y + 1.48, p.z);
    let baseDir;
    if (lockBot) {
      baseDir = new THREE.Vector3(lockBot.x - origin.x, lockBot.y + 1.25 - origin.y, lockBot.z - origin.z).normalize();
    } else {
      baseDir = this._getPlayerAimDir();
      // Slight aim-assist magnetic pull toward enemy inside crosshair in TPS/FPS
      const near = this._findAutoFireTarget();
      if (near) {
        const toBot = new THREE.Vector3(near.x - origin.x, near.y + 1.25 - origin.y, near.z - origin.z).normalize();
        baseDir.lerp(toBot, 0.45).normalize();
      }
    }

    const spread = this.input.ads ? slot.weapon.adsSpread : slot.weapon.spread;
    for (let k = 0; k < slot.weapon.pellets; k++) {
      const dir = baseDir.clone();
      dir.x += (Math.random() - 0.5) * spread * 2;
      dir.y += (Math.random() - 0.5) * spread * 1.4;
      dir.z += (Math.random() - 0.5) * spread * 2;
      dir.normalize();
      this._spawnBullet({
        owner: p,
        weapon: slot.weapon,
        rarity: slot.rarity,
        x: origin.x + dir.x * 0.85,
        y: origin.y + dir.y * 0.85,
        z: origin.z + dir.z * 0.85,
        dx: dir.x,
        dy: dir.y,
        dz: dir.z,
        color: "#fef08a",
      });
    }

    this.audio?.playGunshot?.(slot.weapon.code, 1.0);
    if (slot.mag === 0 && p.ammo > 0) this.triggerReload();
  }

  _spawnBullet({ owner, weapon, rarity, x, y, z, dx, dy, dz, color }) {
    const geo = new THREE.BoxGeometry(0.09, 0.09, 1.35);
    const mat = new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.lookAt(x + dx * 5, y + dy * 5, z + dz * 5);
    this.worldGroup.add(mesh);

    this.bullets.push({
      mesh,
      owner,
      weapon,
      rarityDef: this.data.rarities[rarity] || this.data.rarities.common,
      x,
      y,
      z,
      dx,
      dy,
      dz,
      speed: weapon.bulletSpeed,
      traveled: 0,
      maxRange: weapon.range,
    });
  }

  // ---- Living 20/40/60 AI Ecosystem ----
  _updateBots(dt) {
    const p = this.player;
    const combatActive = this.mode === "combat" || this.mode === "parachute" || this.mode === "skydiving";

    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b.alive) continue;

      if (b.state === "waiting_drop") {
        if (this.elapsed >= b.dropDelay) {
          b.state = "parachuting";
          b.rig.root.visible = true;
        }
        continue;
      }

      if (b.state === "parachuting") {
        const gy = this.island.sampleHeight(b.x, b.z);
        b.y -= 16 * dt;
        b.x += (b.targetX - b.x) * Math.min(1, dt * 0.8);
        b.z += (b.targetZ - b.z) * Math.min(1, dt * 0.8);
        if (b.y <= gy + 0.1) {
          b.y = gy;
          b.state = "roam";
        }
        b.rig.root.position.set(b.x, b.y, b.z);
        animateSoldierRig(b.rig, { speed: 2, aiming: false, parachuting: true, recoil: 0, time: this.time + i });
        continue;
      }

      // Storm damage to bots
      if (this.storm.isOutside(b.x, b.z)) {
        const res = applyCombatDamage(b, this.storm.currentDps * dt, true);
        b.hp = res.hp;
        if (res.eliminated) {
          this._killBot(b, null, "毒圈風暴");
          continue;
        }
      }

      // Pick nearest enemy (player OR another bot!)
      let target = null;
      let bestDist = 92;

      if (p.alive && this.mode === "combat") {
        const dp = Math.hypot(p.x - b.x, p.z - b.z);
        if (dp < bestDist) {
          bestDist = dp;
          target = p;
        }
      }
      // Check subset of other bots for fast O(N) performance even with 60 bots
      for (let step = 1; step <= 8; step++) {
        const other = this.bots[(i + step * 5) % this.bots.length];
        if (!other || !other.alive || other === b || other.state === "waiting_drop" || other.state === "parachuting") continue;
        const db = Math.hypot(other.x - b.x, other.z - b.z);
        if (db < bestDist) {
          bestDist = db;
          target = other;
        }
      }

      // Navigation goal: run inside safe zone if outside!
      const distFromSafe = Math.hypot(b.x - this.storm.nextX, b.z - this.storm.nextZ);
      const mustFleeStorm = distFromSafe > Math.max(12, this.storm.nextRadius * 0.9);

      let moveX = 0;
      let moveZ = 0;
      let aiming = false;

      if (mustFleeStorm) {
        const ang = Math.atan2(this.storm.nextX - b.x, this.storm.nextZ - b.z);
        b.yaw = ang;
        moveX = Math.sin(ang);
        moveZ = Math.cos(ang);
      } else if (target && combatActive) {
        const ang = Math.atan2(target.x - b.x, target.z - b.z);
        b.yaw = ang;
        aiming = true;

        b.strafeTimer -= dt;
        if (b.strafeTimer <= 0) {
          b.strafeDir *= -1;
          b.strafeTimer = 1.4 + Math.random() * 1.8;
        }
        const strafeX = Math.cos(ang) * b.strafeDir;
        const strafeZ = -Math.sin(ang) * b.strafeDir;
        if (bestDist > 42) {
          moveX = Math.sin(ang) * 0.75 + strafeX * 0.4;
          moveZ = Math.cos(ang) * 0.75 + strafeZ * 0.4;
        } else {
          moveX = strafeX * 0.85;
          moveZ = strafeZ * 0.85;
        }

        // Fire at target!
        b.fireCooldown -= dt;
        if (b.fireCooldown <= 0 && !this._lineBlockedByCover(b.x, b.y + 1.4, b.z, target.x, target.y + 1.3, target.z)) {
          b.fireCooldown = Math.max(0.28, (1 / b.weapon.fireRate) * (2.6 - b.skill));
          b.muzzleTimer = 0.06;
          const dx = target.x - b.x;
          const dy = target.y + 1.25 - (b.y + 1.45);
          const dz = target.z - b.z;
          const len = Math.max(0.1, Math.hypot(dx, dy, dz));
          const inaccuracy = (1 - b.skill) * 0.11;
          const dir = new THREE.Vector3(
            dx / len + (Math.random() - 0.5) * inaccuracy,
            dy / len + (Math.random() - 0.5) * inaccuracy * 0.5,
            dz / len + (Math.random() - 0.5) * inaccuracy
          ).normalize();

          this._spawnBullet({
            owner: b,
            weapon: b.weapon,
            rarity: b.rarity,
            x: b.x + dir.x * 0.9,
            y: b.y + 1.45,
            z: b.z + dir.z * 0.9,
            dx: dir.x,
            dy: dir.y,
            dz: dir.z,
            color: "#fb923c",
          });

          // Record gunfire blip on minimap + spatial distant audio
          this.gunfireBlips.push({ x: b.x, z: b.z, ttl: 1.3 });
          const distToPlayer = Math.hypot(b.x - p.x, b.z - p.z);
          if (distToPlayer < 135) {
            this.audio?.playGunshot?.(b.weapon.code, Math.max(0.08, 1 - distToPlayer / 135) * 0.55);
          }
        }
      } else {
        // Patrol / Roam inside safe zone
        if (Math.hypot(b.targetX - b.x, b.targetZ - b.z) < 8) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * Math.max(15, this.storm.nextRadius * 0.85);
          b.targetX = this.storm.nextX + Math.cos(a) * r;
          b.targetZ = this.storm.nextZ + Math.sin(a) * r;
        }
        const ang = Math.atan2(b.targetX - b.x, b.targetZ - b.z);
        b.yaw = ang;
        moveX = Math.sin(ang) * 0.72;
        moveZ = Math.cos(ang) * 0.72;
      }

      const bSpeed = mustFleeStorm ? 8.6 : aiming ? 5.8 : 6.4;
      const nx = b.x + moveX * bSpeed * dt;
      const nz = b.z + moveZ * bSpeed * dt;
      if (!this._collidesSolid(nx, b.z, 0.7)) b.x = nx;
      if (!this._collidesSolid(b.x, nz, 0.7)) b.z = nz;
      b.y = Math.max(-0.4, this.island.sampleHeight(b.x, b.z));
      b.speed = Math.hypot(moveX, moveZ) * bSpeed;

      if (b.muzzleTimer > 0) b.muzzleTimer -= dt;
      b.rig.muzzleFlash.visible = b.muzzleTimer > 0;
      b.rig.root.position.set(b.x, b.y, b.z);
      b.rig.root.rotation.y = b.yaw;

      // Billboard overhead health bar toward camera when within 75m
      const distCam = Math.hypot(b.x - p.x, b.z - p.z);
      if (b.rig.hpBarBg) {
        const showBar = distCam < 78;
        b.rig.hpBarBg.visible = showBar;
        if (showBar) {
          b.rig.hpBarBg.lookAt(this.camera.position);
          const frac = Math.max(0.01, b.hp / b.maxHp);
          b.rig.hpBarFill.scale.x = frac;
          b.rig.hpBarFill.position.x = -(1 - frac) * 0.54;
        }
      }

      animateSoldierRig(b.rig, { speed: b.speed, aiming, parachuting: false, recoil: 0, time: this.time + i * 0.7 });
    }
  }

  _updateBullets(dt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const step = b.speed * dt;
      const nx = b.x + b.dx * step;
      const ny = b.y + b.dy * step;
      const nz = b.z + b.dz * step;
      b.traveled += step;

      let remove = false;

      // Terrain or solid cover hit
      if (ny <= this.island.sampleHeight(nx, nz) || this._collidesSolid(nx, nz, 0.15, ny)) {
        this._spawnImpactSpark(nx, ny, nz, "#cbd5e1");
        remove = true;
      }

      // Hit Player?
      if (!remove && !b.owner.isPlayer && this.player.alive && this.mode === "combat") {
        const dp = Math.hypot(nx - this.player.x, nz - this.player.z);
        if (dp < (this.player.vehicle ? 2.1 : 0.85) && ny >= this.player.y && ny <= this.player.y + 2.1) {
          const dmg = getEffectiveWeaponDamage(b.weapon, b.rarityDef, b.traveled, ny > this.player.y + 1.55);
          const res = applyCombatDamage(this.player, dmg * 0.78); // balanced arcade player survivability
          this.player.hp = res.hp;
          this.player.shield = res.shield;
          this.damageFlashTimer = 0.32;
          this.audio?.playHitTaken?.();
          remove = true;
          if (res.eliminated) {
            this._eliminatePlayer(b.owner.name);
          }
        }
      }

      // Hit Bots?
      if (!remove) {
        for (const bot of this.bots) {
          if (!bot.alive || bot === b.owner || bot.state === "waiting_drop") continue;
          const db = Math.hypot(nx - bot.x, nz - bot.z);
          if (db < 0.92 && ny >= bot.y && ny <= bot.y + 2.15) {
            const headshot = ny > bot.y + 1.48;
            const dmg = getEffectiveWeaponDamage(b.weapon, b.rarityDef, b.traveled, headshot);
            this._damageBot(bot, dmg, b.owner, headshot);
            this._spawnImpactSpark(nx, ny, nz, headshot ? "#f59e0b" : "#ef4444");
            remove = true;
            break;
          }
        }
      }

      if (remove || b.traveled >= b.maxRange) {
        this.worldGroup.remove(b.mesh);
        this.bullets.splice(i, 1);
      } else {
        b.x = nx;
        b.y = ny;
        b.z = nz;
        b.mesh.position.set(nx, ny, nz);
      }
    }
  }

  _damageBot(bot, dmg, attacker, headshot) {
    const res = applyCombatDamage(bot, dmg);
    bot.hp = res.hp;
    bot.shield = res.shield;

    if (attacker?.isPlayer) {
      this.player.damageDealt += Math.round(dmg);
      this.hitMarkerTimer = 0.22;
      this.audio?.playHitConfirm?.(headshot);
    }

    if (res.eliminated) {
      this._killBot(bot, attacker, attacker?.name || "未知");
    }
  }

  _killBot(bot, attacker, killerName) {
    bot.alive = false;
    this.worldGroup.remove(bot.rig.root);
    this._spawnImpactSpark(bot.x, bot.y + 1.0, bot.z, "#f97316", 8);

    // Drop a loot box where bot fell
    this._createLootItem({
      x: bot.x,
      y: bot.y,
      z: bot.z,
      kind: Math.random() < 0.5 ? "weapon" : "medkit",
      weapon: bot.weapon,
      rarity: bot.rarity,
    });

    if (attacker?.isPlayer) {
      this.player.kills++;
      this.audio?.playKillChime?.();
      this.lastKillNotice = { text: `淘汰 ${bot.name}（累計 ${this.player.kills} 殺）`, color: "#22c55e", ttl: 3.0 };
    } else if (Math.hypot(bot.x - this.player.x, bot.z - this.player.z) < 150) {
      this.lastKillNotice = { text: `${killerName} 淘汰了 ${bot.name}`, color: "#94a3b8", ttl: 2.2 };
    }
  }

  _eliminatePlayer(killerName) {
    this.player.alive = false;
    const aliveBots = this.bots.reduce((acc, b) => acc + (b.alive ? 1 : 0), 0);
    const rank = aliveBots + 1;
    this._finishMatch(rank, killerName);
  }

  _finishMatch(rank, killerName = "") {
    this.mode = "gameover";
    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
    this.audio?.playFinish?.(rank === 1);
    this.cb.onMatchEnd?.({
      rank,
      totalCombatants: this.scaleCfg.combatants,
      kills: this.player.kills,
      damage: this.player.damageDealt,
      elapsedSec: Math.round(this.elapsed),
      killerName,
    });
  }

  _updateGrenades(dt) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vy -= 22 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      const gy = this.island.sampleHeight(g.x, g.z) + 0.25;
      if (g.y < gy) {
        g.y = gy;
        g.vy = Math.abs(g.vy) * 0.35;
        g.vx *= 0.65;
        g.vz *= 0.65;
      }
      g.mesh.position.set(g.x, g.y, g.z);
      g.mesh.rotation.x += dt * 7;

      if (g.fuse <= 0) {
        this.worldGroup.remove(g.mesh);
        this.grenades.splice(i, 1);
        this._explodeAt(g.x, g.y, g.z, g.owner);
      }
    }
  }

  _explodeAt(x, y, z, owner) {
    this.audio?.playExplosion?.();
    this._spawnImpactSpark(x, y + 0.8, z, "#f97316", 14);
    const radius = 11.5;
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      const d = Math.hypot(bot.x - x, bot.z - z);
      if (d < radius) {
        const dmg = Math.round(135 * (1 - d / radius));
        this._damageBot(bot, dmg, owner, false);
      }
    }
  }

  _spawnImpactSpark(x, y, z, color, count = 4) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.24, 0.24),
        new THREE.MeshBasicMaterial({ color })
      );
      mesh.position.set(x, y, z);
      this.worldGroup.add(mesh);
      this.fxParticles.push({
        mesh,
        vx: (Math.random() - 0.5) * 14,
        vy: 3 + Math.random() * 9,
        vz: (Math.random() - 0.5) * 14,
        ttl: 0.35 + Math.random() * 0.25,
      });
    }
  }

  _updateLootAndFx(dt) {
    for (const item of this.lootItems) {
      if (item.collected) continue;
      item.box.rotation.y += dt * 1.8;
    }
    for (let i = this.fxParticles.length - 1; i >= 0; i--) {
      const f = this.fxParticles[i];
      f.ttl -= dt;
      f.vy -= 20 * dt;
      f.mesh.position.x += f.vx * dt;
      f.mesh.position.y += f.vy * dt;
      f.mesh.position.z += f.vz * dt;
      f.mesh.scale.setScalar(Math.max(0.01, f.ttl * 2.2));
      if (f.ttl <= 0) {
        this.worldGroup.remove(f.mesh);
        this.fxParticles.splice(i, 1);
      }
    }
    for (let i = this.gunfireBlips.length - 1; i >= 0; i--) {
      this.gunfireBlips[i].ttl -= dt;
      if (this.gunfireBlips[i].ttl <= 0) this.gunfireBlips.splice(i, 1);
    }
  }

  _collidesSolid(x, z, pad = 0.65, checkY = null) {
    const cols = this.island.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) {
        if (checkY === null || (checkY >= c.minY && checkY <= c.maxY)) {
          return true;
        }
      }
    }
    return false;
  }

  _lineBlockedByCover(x1, y1, z1, x2, y2, z2) {
    const steps = 6;
    for (let s = 1; s < steps; s++) {
      const f = s / steps;
      const x = x1 + (x2 - x1) * f;
      const y = y1 + (y2 - y1) * f;
      const z = z1 + (z2 - z1) * f;
      if (this._collidesSolid(x, z, 0.05, y)) return true;
    }
    return false;
  }

  // ---- Multi-Mode Camera Controller (TPS / FPS / TOP + Plane / Drop / Driving) ----
  _updateCamera(dt) {
    const p = this.player;
    if (!p) return;

    // Follow sun shadow frustum around player
    this.sun.position.set(p.x + 95, p.y + 150, p.z + 70);
    this.sun.target.position.set(p.x, p.y, p.z);
    this.sun.target.updateMatrixWorld();

    const slot = p.slots[p.activeSlot];
    const targetFov =
      this.mode === "plane"
        ? 68
        : this.input.ads && this.mode === "combat" && !p.vehicle && this.cameraMode !== "top"
          ? slot?.weapon.adsFov || 46
          : this.cameraMode === "top"
            ? 56
            : this.camera.aspect > 1.5
              ? 68
              : 74;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 14);
    this.camera.updateProjectionMatrix();

    if (this.mode === "plane") {
      const backX = -Math.sin(this.plane.yaw) * 34;
      const backZ = -Math.cos(this.plane.yaw) * 34;
      this.camera.position.set(this.plane.x + backX, this.plane.y + 16, this.plane.z + backZ);
      this.camera.lookAt(this.plane.x, this.plane.y - 25, this.plane.z);
      return;
    }

    if (this.mode === "skydiving" || this.mode === "parachute") {
      const back = this.mode === "parachute" ? 9.5 : 7.0;
      const up = this.mode === "parachute" ? 4.8 : 6.2;
      this.camera.position.set(
        p.x - Math.sin(p.yaw) * back,
        p.y + up,
        p.z - Math.cos(p.yaw) * back
      );
      this.camera.lookAt(p.x + Math.sin(p.yaw) * 6, p.y - 4, p.z + Math.cos(p.yaw) * 6);
      return;
    }

    if (p.vehicle) {
      const v = p.vehicle;
      const desired = new THREE.Vector3(
        v.x - Math.sin(v.yaw) * 10.5,
        v.y + 5.2,
        v.z - Math.cos(v.yaw) * 10.5
      );
      this.camera.position.lerp(desired, Math.min(1, dt * 9));
      this.camera.lookAt(v.x + Math.sin(v.yaw) * 8, v.y + 1.6, v.z + Math.cos(v.yaw) * 8);
      return;
    }

    if (this.cameraMode === "fps") {
      const eyeY = p.y + 1.65;
      this.camera.position.set(p.x, eyeY, p.z);
      const lookDist = 40;
      const lx = p.x + Math.sin(p.yaw) * Math.cos(p.pitch) * lookDist;
      const ly = eyeY + Math.sin(p.pitch) * lookDist;
      const lz = p.z + Math.cos(p.yaw) * Math.cos(p.pitch) * lookDist;
      this.camera.lookAt(lx, ly, lz);
      return;
    }

    if (this.cameraMode === "top") {
      const desired = new THREE.Vector3(p.x, p.y + 27.5, p.z + 18.5);
      this.camera.position.lerp(desired, Math.min(1, dt * 10));
      this.camera.lookAt(p.x, p.y + 1.0, p.z - 2.0);
      return;
    }

    // TPS Over-the-Shoulder Camera with wall-clip safety
    const backDist = this.input.ads ? 2.5 : 4.9;
    const rightOff = this.input.ads ? 0.78 : 0.95;
    const upOff = this.input.ads ? 1.85 : 2.25;

    const fwdX = Math.sin(p.yaw);
    const fwdZ = Math.cos(p.yaw);
    const rightX = -Math.cos(p.yaw);
    const rightZ = Math.sin(p.yaw);

    let camX = p.x - fwdX * backDist + rightX * rightOff;
    let camZ = p.z - fwdZ * backDist + rightZ * rightOff;
    let camY = Math.max(
      this.island.sampleHeight(camX, camZ) + 0.9,
      p.y + upOff - Math.sin(p.pitch) * (backDist * 0.65)
    );

    if (this._collidesSolid(camX, camZ, 0.3, camY)) {
      camX = p.x - fwdX * 1.4 + rightX * 0.5;
      camZ = p.z - fwdZ * 1.4 + rightZ * 0.5;
    }

    this.camera.position.set(camX, camY, camZ);
    const lookX = p.x + fwdX * 42 + rightX * 0.25;
    const lookY = p.y + 1.65 + Math.sin(p.pitch) * 38;
    const lookZ = p.z + fwdZ * 42 + rightZ * 0.25;
    this.camera.lookAt(lookX, lookY, lookZ);
  }

  _buildHudSnapshot(totalAlive) {
    const p = this.player;
    const slot = p.slots[p.activeSlot];
    return {
      mode: this.mode,
      cameraMode: this.cameraMode,
      alive: totalAlive,
      totalCombatants: this.scaleCfg.combatants,
      kills: p.kills,
      hp: Math.ceil(p.hp),
      maxHp: p.maxHp,
      shield: Math.ceil(p.shield),
      maxShield: p.maxShield,
      armorLevel: p.armorLevel,
      medkits: p.medkits,
      shieldCells: p.shieldCells,
      grenades: p.grenades,
      ammo: p.ammo,
      slots: p.slots.map((s) =>
        s
          ? {
              name: s.weapon.name,
              code: s.weapon.code,
              mag: s.mag,
              magSize: s.weapon.magSize,
              rarityColor: this.data.rarities[s.rarity]?.color || "#cbd5e1",
            }
          : null
      ),
      activeSlot: p.activeSlot,
      reloading: p.reloadTimer > 0,
      healing: p.healTimer > 0,
      isSniperScope: this.input.ads && slot?.weapon.code === "SR" && this.cameraMode !== "top",
      hitMarker: this.hitMarkerTimer > 0,
      damageFlash: this.damageFlashTimer > 0,
      inStorm: this.storm.isOutside(p.x, p.z),
      stormState: this.storm.state,
      stormPhase: this.storm.phaseIndex + 1,
      stormTimer: Math.ceil(Math.max(0, this.storm.timer)),
      altitude: Math.max(0, Math.round(p.y - this.island.sampleHeight(p.x, p.z))),
      prompt: this._getContextPrompt(),
      notice: this.lastKillNotice,
      driving: !!p.vehicle,
      speedKmh: p.vehicle ? Math.round(Math.abs(p.vehicle.speed) * 3.6) : 0,
    };
  }

  // ---- Crisp Tactical Minimap & Full-Screen Island Map Renderer ----
  renderTacticalMap(canvas, fullMap = false) {
    if (!canvas || !this.island || !this.player || !this.storm) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Ocean background
    ctx.fillStyle = this.mapCfg.id === "scifi" ? "#0b192c" : "#12344d";
    ctx.fillRect(0, 0, w, h);

    const worldSize = this.mapCfg.size;
    const half = worldSize * 0.5;
    const toScreen = (wx, wz) => ({
      sx: ((wx + half) / worldSize) * w,
      sy: ((wz + half) / worldSize) * h,
    });

    // Island landmass circle silhouette
    const center = toScreen(0, 0);
    const islandR = (half * 0.84 / worldSize) * w;
    ctx.fillStyle = this.mapCfg.groundMid;
    ctx.beginPath();
    ctx.arc(center.sx, center.sy, islandR, 0, Math.PI * 2);
    ctx.fill();

    // Ring road
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = fullMap ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(center.sx, center.sy, (158 / worldSize) * w, 0, Math.PI * 2);
    ctx.stroke();

    // POI markers & labels
    for (const poi of this.mapCfg.pois) {
      const pt = toScreen(poi.x, poi.z);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, fullMap ? 4.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      if (fullMap) {
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(poi.name, pt.sx, pt.sy - 8);
      }
    }

    // Current Storm Ring (Blue)
    const sc = toScreen(this.storm.curX, this.storm.curZ);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = fullMap ? 3 : 2;
    ctx.beginPath();
    ctx.arc(sc.sx, sc.sy, (this.storm.curRadius / worldSize) * w, 0, Math.PI * 2);
    ctx.stroke();

    // Next Safe Zone Ring (White)
    const nc = toScreen(this.storm.nextX, this.storm.nextZ);
    ctx.strokeStyle = "#f8fafc";
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = fullMap ? 2 : 1.2;
    ctx.beginPath();
    ctx.arc(nc.sx, nc.sy, (this.storm.nextRadius / worldSize) * w, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Flight path during plane phase
    if (this.plane?.active) {
      const p1 = toScreen(this.plane.startX, this.plane.startZ);
      const p2 = toScreen(this.plane.endX, this.plane.endZ);
      ctx.strokeStyle = "rgba(245,158,11,0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }

    // Supply drops (Red squares)
    for (const ad of this.airdrops) {
      if (ad.opened) continue;
      const ap = toScreen(ad.x, ad.z);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(ap.sx - 4, ap.sy - 4, 8, 8);
    }

    // Recent nearby gunfire flashes (Orange dots)
    for (const gf of this.gunfireBlips) {
      const gp = toScreen(gf.x, gf.z);
      ctx.fillStyle = "rgba(249,115,22,0.85)";
      ctx.beginPath();
      ctx.arc(gp.sx, gp.sy, fullMap ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Marker + Facing Cone
    const pp = toScreen(this.player.x, this.player.z);
    ctx.save();
    ctx.translate(pp.sx, pp.sy);
    ctx.rotate(-this.player.yaw + Math.PI);
    ctx.fillStyle = "rgba(56,189,248,0.28)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, fullMap ? 22 : 14, -Math.PI * 0.68, -Math.PI * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(pp.sx, pp.sy, fullMap ? 5.5 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#090d16";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}
