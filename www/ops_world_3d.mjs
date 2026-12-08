import * as THREE from "three";
import { setupAtmosphericSkyAndIBL, createPbrMaterialLibrary } from "./pbr_materials.mjs";
import { createFpsWeaponRig } from "./weapon_factory.mjs";
import { createTacticalEnemy, animateEnemyRig, preloadSoldierAsset } from "./enemy_factory.mjs";
import { buildUrbanSector } from "./sector_builder.mjs";
import { computeBallisticDamage, evaluateKillstreaks } from "./ops_sim.mjs";

export class BlacklineOps3D {
  constructor(canvas, data, audio, callbacks) {
    this.canvas = canvas;
    this.data = data;
    this.audio = audio;
    this.cb = callbacks || {};
    this.isMobile = (navigator.maxTouchPoints || 0) > 0 || /iPhone|iPad|Android/i.test(navigator.userAgent);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.autoClear = false; // Dual-pass: world + weapon depth-cleared overlay!
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    // Cap DPR cleanly for iPhone WKWebView stability & 60fps
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 1. Main World Scene + High-Precision Depth Camera (near=0.30 eliminates Z-fighting!)
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(66, 1, 0.3, 340);
    this.scene.add(this.camera);

    // 2. Dedicated First-Person Weapon Overlay Scene (NEVER clips through walls!)
    this.weaponScene = new THREE.Scene();
    this.weaponCamera = new THREE.PerspectiveCamera(62, 1, 0.02, 8);
    this.weaponScene.add(this.weaponCamera);
    this.weaponHemi = new THREE.HemisphereLight("#d8e6f8", "#3a352e", 1.15);
    this.weaponSun = new THREE.DirectionalLight("#ffdfad", 2.2);
    this.weaponSun.position.set(2, 4, 2);
    this.weaponMuzzleLight = new THREE.PointLight("#ffad42", 0, 4, 1.5);
    this.weaponMuzzleLight.position.set(0.15, -0.05, -0.75);
    this.weaponScene.add(this.weaponHemi, this.weaponSun, this.weaponMuzzleLight);

    // World muzzle light illuminating walls/ground
    this.worldMuzzleLight = new THREE.PointLight("#ffad42", 0, 14, 1.8);
    this.scene.add(this.worldMuzzleLight);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // Pre-allocated shared geometries & materials (ZERO per-shot GPU leaks!)
    this._shared = {
      tracerGeo: new THREE.BoxGeometry(0.036, 0.036, 1.55),
      tracerPlayerMat: new THREE.MeshBasicMaterial({ color: "#ffdf80" }),
      tracerSuppMat: new THREE.MeshBasicMaterial({ color: "#93c5fd" }),
      tracerEnemyMat: new THREE.MeshBasicMaterial({ color: "#ff7b47" }),
      shellGeo: new THREE.CylinderGeometry(0.008, 0.008, 0.036, 6),
      sparkGeo: new THREE.BoxGeometry(0.11, 0.11, 0.11),
      sparkMats: {
        stone: new THREE.MeshBasicMaterial({ color: "#d6cbb8" }),
        head: new THREE.MeshBasicMaterial({ color: "#ffbf3f" }),
        hit: new THREE.MeshBasicMaterial({ color: "#c93b2b" }),
        boom: new THREE.MeshBasicMaterial({ color: "#ff8c24" }),
        smoke: new THREE.MeshBasicMaterial({ color: "#333842" }),
      },
      nadeGeo: new THREE.DodecahedronGeometry(0.14, 1),
      blastGeo: new THREE.SphereGeometry(1, 14, 10),
      blastMat: new THREE.MeshBasicMaterial({ color: "#ff9b2e", transparent: true, opacity: 0.82 }),
    };
    this.blasts = [];
    this.cameraShake = 0;

    // Temp vectors to avoid per-frame GC stalls
    this._vDir = new THREE.Vector3();
    this._vTmp = new THREE.Vector3();
    this._vTarget = new THREE.Vector3();

    this.mode = "lobby";
    this.missionCfg = data.missions[0];
    this.weatherCfg = data.weathers[0];
    this.builtWeatherId = null;
    this.autoFire = false;

    this.mats = null;
    this.sector = null;
    this.weaponRig = null;
    this.sunLight = null;
    this.hemiLight = null;
    this.weatherParticles = null;
    this._skyObj = null;

    this.player = null;
    this.enemies = [];
    this.bullets = [];
    this.grenades = [];
    this.shells = [];
    this.fx = [];

    this.input = {
      moveX: 0,
      moveY: 0,
      firing: false,
      ads: false,
      sprint: false,
      holdBreath: false,
    };

    this.time = 0;
    this.elapsed = 0;
    this.timeScale = 1.0;
    this.slowMoTimer = 0;
    this.hudTimer = 0;
    this.hitMarkerTimer = 0;
    this.hitMarkerHeadshot = false;
    this.damageFlashTimer = 0;
    this.damageAngleRad = 0;
    this.damageArcTimer = 0;
    this.recoilVisual = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.boltAnimTimer = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.uavTimer = 0;
    this.banner = null;

    // Graceful WebGL context loss guard
    this.contextLost = false;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.contextLost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      this.contextLost = false;
    });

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
    this.weaponCamera.aspect = w / h;
    this.weaponCamera.updateProjectionMatrix();
  }

  resetInputs() {
    this.input.moveX = 0;
    this.input.moveY = 0;
    this.input.firing = false;
    this.input.ads = false;
    this.input.sprint = false;
    this.input.holdBreath = false;
  }

  _clearDynamicEntities() {
    for (const e of this.enemies) if (e.rig?.root) this.worldGroup.remove(e.rig.root);
    for (const b of this.bullets) this.worldGroup.remove(b.mesh);
    for (const g of this.grenades) this.worldGroup.remove(g.mesh);
    for (const s of this.shells) this.worldGroup.remove(s.mesh);
    for (const f of this.fx) this.worldGroup.remove(f.mesh);
    for (const bl of this.blasts) this.worldGroup.remove(bl.mesh);
    this.enemies = [];
    this.bullets = [];
    this.grenades = [];
    this.shells = [];
    this.fx = [];
    this.blasts = [];
  }

  _ensureScene(weatherId) {
    this.weatherCfg = this.data.weathers.find((w) => w.id === weatherId) || this.data.weathers[0];
    this._clearDynamicEntities();

    // Reuse existing sector & PBR materials if weather didn't change -> 0ms deploy & zero VRAM churn!
    if (this.builtWeatherId === this.weatherCfg.id && this.sector && this.weaponRig) {
      // Restore any exploded fuel barrels for fresh operation
      for (const bar of this.sector.explosiveBarrels) {
        if (!bar.alive) {
          bar.alive = true;
          this.sector.group.add(bar.mesh);
        }
      }
      return;
    }

    while (this.worldGroup.children.length > 0) this.worldGroup.remove(this.worldGroup.children[0]);
    if (this.sunLight) this.scene.remove(this.sunLight, this.sunLight.target);
    if (this.hemiLight) this.scene.remove(this.hemiLight);
    if (this._skyObj) this.scene.remove(this._skyObj);

    const { sky, sunDir, envTex } = setupAtmosphericSkyAndIBL(this.renderer, this.scene, this.weatherCfg);
    this._skyObj = sky;
    this.weaponScene.environment = envTex;
    this.weaponScene.environmentIntensity = this.weatherCfg.id === "rain_night" ? 0.72 : 1.0;

    this.hemiLight = new THREE.HemisphereLight(
      this.weatherCfg.hemiSky,
      this.weatherCfg.hemiGround,
      this.weatherCfg.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(this.weatherCfg.sunColor, this.weatherCfg.sunIntensity);
    this.sunLight.position.copy(sunDir).multiplyScalar(110);
    this.sunLight.castShadow = true;
    const shadowSize = this.isMobile ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 240;
    const sc = 72;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.scene.add(this.sunLight, this.sunLight.target);

    this.mats = createPbrMaterialLibrary(this.renderer, this.weatherCfg, this.isMobile);
    this.sector = buildUrbanSector(this.mats, this.weatherCfg, this.isMobile);
    this.worldGroup.add(this.sector.group);

    if (!this.weaponRig) {
      this.weaponRig = createFpsWeaponRig(this.mats);
      this.weaponCamera.add(this.weaponRig.root);
    }
    this.weaponRig.root.visible = false;

    this._buildWeatherParticles();
    this.builtWeatherId = this.weatherCfg.id;
  }

  _buildWeatherParticles() {
    if (!this.weatherCfg.rain && !this.weatherCfg.dust) {
      this.weatherParticles = null;
      return;
    }
    const isRain = !!this.weatherCfg.rain;
    const count = isRain ? (this.isMobile ? 220 : 380) : (this.isMobile ? 100 : 160);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 80;
      pos[i * 3 + 1] = Math.random() * 22;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: isRain ? "#a8c7e8" : "#e3c596",
      size: isRain ? 0.14 : 0.22,
      transparent: true,
      opacity: isRain ? 0.5 : 0.3,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    this.worldGroup.add(pts);
    this.weatherParticles = { pts, isRain, count };
  }

  loadLobbyScene(weatherId) {
    this.mode = "lobby";
    this.resetInputs();
    this._ensureScene(weatherId);
    if (this.weaponRig) this.weaponRig.root.visible = false;
  }

  startOperation({ missionId, weatherId, autoFire }) {
    this.resetInputs();
    this.missionCfg = this.data.missions.find((m) => m.id === missionId) || this.data.missions[0];
    this.autoFire = !!autoFire;
    this._ensureScene(weatherId);

    const [sx, sy, sz] = this.missionCfg.spawnPos;
    const weaponsState = {};
    for (const w of this.data.weapons) {
      weaponsState[w.id] = { def: w, mag: w.magSize, reserve: w.reserveMax };
    }

    this.player = {
      x: sx,
      y: sy,
      z: sz,
      vy: 0,
      yaw: this.missionCfg.spawnYaw,
      pitch: this.missionCfg.id === "overwatch" ? -0.1 : 0,
      hp: 100,
      maxHp: 100,
      armor: 100,
      maxArmor: 150,
      plates: 3,
      grenades: 3,
      grounded: true,
      weapons: weaponsState,
      activeWeaponId: this.missionCfg.defaultWeapon,
      fireCooldown: 0.45, // Brief deploy grace so player NEVER fires on frame 1!
      reloadTimer: 0,
      plateTimer: 0,
      muzzleTimer: 0,
      kills: 0,
      headshots: 0,
      streak: 0,
      uavUsedAtStreak: 0,
      airstrikeUsedAtStreak: 0,
      shotsFired: 0,
      shotsHit: 0,
      damageTaken: 0,
      score: 0,
      speed: 0,
    };

    this.wave = 1;
    this.elapsed = 0;
    this.timeScale = 1.0;
    this.slowMoTimer = 0;
    this.uavTimer = 0;
    this.recoilVisual = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.boltAnimTimer = 0;
    this.weaponRig.setActive(this.player.activeWeaponId);
    this.weaponRig.root.visible = true;
    this.mode = "active";

    this._spawnWave(this.wave);
    this._setBanner(`第 1 波交戰開始 · ${this.missionCfg.name}`, "#f59e0b", 3.0);
    this.audio?.playRadioStart?.();
  }

  _setBanner(text, color = "#f8fafc", ttl = 2.6) {
    this.banner = { text, color, ttl };
  }

  _spawnWave(waveNum) {
    const count = this.missionCfg.baseEnemies + (waveNum - 1) * 3;
    const sniperTarget = Math.max(1, Math.round(count * this.missionCfg.sniperRatio));
    const perches = this.sector.sniperPerches;
    const lanes = this.sector.assaultSpawns;

    for (let i = 0; i < count; i++) {
      let typeId = "rifleman";
      if (i < sniperTarget) typeId = "sniper";
      else if (waveNum >= 2 && i === count - 1) typeId = "heavy";
      else if (waveNum >= 2 && i === count - 2) typeId = "drone";
      else if (waveNum >= 3 && i === count - 3) typeId = "heavy";

      const def = this.data.enemyTypes[typeId];
      const rig = createTacticalEnemy(typeId, this.mats);
      this.worldGroup.add(rig.root);

      let x, y, z;
      if (typeId === "sniper") {
        const p = perches[i % perches.length];
        x = p.x + (Math.random() - 0.5) * 2.5;
        y = p.y;
        z = p.z;
      } else if (typeId === "drone") {
        const l = lanes[i % lanes.length];
        x = l.x;
        y = 5.5 + Math.random() * 2.5;
        z = l.z;
      } else {
        const l = lanes[i % lanes.length];
        x = l.x + (Math.random() - 0.5) * 4;
        y = 0;
        z = l.z + (Math.random() - 0.5) * 4;
      }

      rig.root.position.set(x, y, z);
      this.enemies.push({
        id: `en_${waveNum}_${i}`,
        typeId,
        def,
        rig,
        x,
        y,
        z,
        yaw: 0,
        hp: def.hp,
        maxHp: def.hp,
        armor: def.armor,
        alive: true,
        damaged: false,
        fireCooldown: 1.4 + Math.random() * 1.6,
        muzzleTimer: 0,
        strafeDir: Math.random() < 0.5 ? 1 : -1,
        strafeTimer: 1.5 + Math.random() * 2.0,
        speed: 0,
      });
    }
  }

  // ---- Player Actions ----
  addLookDelta(dx, dy) {
    if (!this.player || this.mode !== "active") return;
    const w = this.player.weapons[this.player.activeWeaponId].def;
    const sens = this.input.ads ? (w.scoped ? 0.00095 : 0.0019) : 0.0034;
    this.player.yaw -= dx * sens;
    this.player.pitch = Math.max(-1.2, Math.min(1.12, this.player.pitch - dy * sens));
    this.swayX = Math.max(-0.04, Math.min(0.04, this.swayX - dx * 0.00022));
    this.swayY = Math.max(-0.03, Math.min(0.03, this.swayY + dy * 0.00022));
  }

  switchWeapon(weaponId) {
    if (!this.player || this.mode !== "active" || !this.player.weapons[weaponId]) return;
    if (this.player.activeWeaponId === weaponId) return;
    this.player.activeWeaponId = weaponId;
    this.player.reloadTimer = 0;
    this.player.fireCooldown = 0.16;
    this.input.ads = false;
    const wm = this.weaponRig.setActive(weaponId);
    // Snap immediately to hip position so weapon switch feels zero-lag & snappy
    wm.group.position.copy(wm.hipPos);
    this.audio?.playWeaponSwap?.();
  }

  triggerJump() {
    if (!this.player || this.mode !== "active") return;
    if (this.player.grounded) {
      this.player.vy = 7.4;
      this.player.grounded = false;
    }
  }

  triggerReload() {
    if (!this.player || this.mode !== "active") return;
    const ws = this.player.weapons[this.player.activeWeaponId];
    if (this.player.reloadTimer > 0 || ws.mag >= ws.def.magSize || ws.reserve <= 0) return;
    this.player.reloadTimer = ws.def.reloadSec;
    this.input.ads = false;
    this.audio?.playReload?.(ws.def.scoped);
  }

  triggerArmorPlate() {
    if (!this.player || this.mode !== "active") return;
    if (this.player.plateTimer > 0 || this.player.plates <= 0 || this.player.armor >= this.player.maxArmor) return;
    this.player.plates--;
    this.player.plateTimer = 1.35;
    this.audio?.playPlateInsert?.();
  }

  triggerGrenade() {
    if (!this.player || this.mode !== "active" || this.player.grenades <= 0) return;
    this.player.grenades--;
    this.camera.getWorldDirection(this._vDir);
    const mesh = new THREE.Mesh(this._shared.nadeGeo, this.mats.containerOlive);
    const sx = this.player.x + this._vDir.x * 0.8;
    const sy = this.player.y + 1.55 + this._vDir.y * 0.5;
    const sz = this.player.z + this._vDir.z * 0.8;
    mesh.position.set(sx, sy, sz);
    this.worldGroup.add(mesh);
    this.grenades.push({
      mesh,
      x: sx,
      y: sy,
      z: sz,
      vx: this._vDir.x * 23,
      vy: Math.max(5.5, this._vDir.y * 16 + 7.5),
      vz: this._vDir.z * 23,
      fuse: 2.0,
    });
    this.audio?.playGrenadeThrow?.();
  }

  triggerKillstreak(kind) {
    if (!this.player || this.mode !== "active") return;
    const ks = evaluateKillstreaks(this.player.streak);
    if (kind === "uav" && ks.uavReady && this.player.uavUsedAtStreak < 3) {
      this.player.uavUsedAtStreak = this.player.streak;
      this.uavTimer = 20;
      this._setBanner("UAV 戰術偵察機上線 · 全敵軍定位 20s", "#38bdf8", 3.0);
      this.audio?.playKillstreak?.("uav");
    } else if (kind === "airstrike" && ks.airstrikeReady && this.player.airstrikeUsedAtStreak < 6) {
      this.player.airstrikeUsedAtStreak = this.player.streak;
      this._callPrecisionAirstrike();
    }
  }

  _callPrecisionAirstrike() {
    this._setBanner("精準空襲鎖定目標區！高能轟炸來襲", "#f59e0b", 3.2);
    this.audio?.playKillstreak?.("airstrike");
    const targets = this.enemies.filter((e) => e.alive).slice(0, 5);
    targets.forEach((en, idx) => {
      setTimeout(() => {
        if (this.mode !== "active") return;
        this._explodeAt(en.x, en.y + 0.6, en.z, 13.5, 220, true);
      }, 650 + idx * 280);
    });
  }

  // ---- Main Render Loop (Dual-Pass: World + Depth-Cleared Weapon Overlay!) ----
  _loop(ts) {
    this._raf = requestAnimationFrame((t) => this._loop(t));
    if (this.contextLost) return;

    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
    this._lastTs = ts;

    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= rawDt;
      this.timeScale = this.slowMoTimer > 0 ? 0.24 : 1.0;
    } else {
      this.timeScale = 1.0;
    }

    const dt = rawDt * this.timeScale;
    this.time += dt;

    if (this.mode === "lobby") {
      this._updateLobby(rawDt);
    } else if (this.mode === "active") {
      this._updateActive(dt, rawDt);
    }

    // Pass 1: Render 3D Urban World with high-precision near=0.30
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);

    // Pass 2: Clear Depth ONLY & Render Sculpted First-Person Weapon -> NEVER clips through walls!
    if (this.mode === "active" && this.weaponRig?.root.visible) {
      this.renderer.clearDepth();
      this.renderer.render(this.weaponScene, this.weaponCamera);
    }
  }

  _updateLobby(dt) {
    const a = this.time * 0.14;
    this.camera.fov = 54;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(Math.sin(a) * 34, 12.5, Math.cos(a) * 34);
    this.camera.lookAt(0, 2.5, -6);
    this._updateWeatherParticles(dt);
  }

  _updateWeatherParticles(dt) {
    if (!this.weatherParticles) return;
    const { pts, isRain, count } = this.weatherParticles;
    const arr = pts.geometry.attributes.position.array;
    const cx = this.player ? this.player.x : 0;
    const cz = this.player ? this.player.z : 0;
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      if (isRain) {
        arr[ix + 1] -= 32 * dt;
        arr[ix] -= 3.0 * dt;
        if (arr[ix + 1] < 0) {
          arr[ix] = cx + (Math.random() - 0.5) * 65;
          arr[ix + 1] = 20 + Math.random() * 8;
          arr[ix + 2] = cz + (Math.random() - 0.5) * 65;
        }
      } else {
        arr[ix] += 2.0 * dt;
        if (arr[ix] > cx + 40) arr[ix] = cx - 40;
      }
    }
    pts.geometry.attributes.position.needsUpdate = true;
  }

  _updateActive(dt, rawDt) {
    this.elapsed += rawDt;
    if (this.hitMarkerTimer > 0) this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - rawDt);
    if (this.damageFlashTimer > 0) this.damageFlashTimer = Math.max(0, this.damageFlashTimer - rawDt);
    if (this.damageArcTimer > 0) this.damageArcTimer = Math.max(0, this.damageArcTimer - rawDt);
    if (this.uavTimer > 0) this.uavTimer = Math.max(0, this.uavTimer - rawDt);
    if (this.recoilVisual > 0) this.recoilVisual = Math.max(0, this.recoilVisual - rawDt * 8.5);
    const recDecay = Math.exp(-13.5 * rawDt);
    this.recoilPitch *= recDecay;
    this.recoilYaw *= recDecay;
    if (Math.abs(this.recoilPitch) < 0.0002) this.recoilPitch = 0;
    if (Math.abs(this.recoilYaw) < 0.0002) this.recoilYaw = 0;
    if (this.boltAnimTimer > 0) this.boltAnimTimer = Math.max(0, this.boltAnimTimer - rawDt);
    this.swayX *= Math.exp(-8 * rawDt);
    this.swayY *= Math.exp(-8 * rawDt);
    if (this.banner) {
      this.banner.ttl -= rawDt;
      if (this.banner.ttl <= 0) this.banner = null;
    }

    this._updateWeatherParticles(dt);
    this._updatePlayer(dt, rawDt);
    this._updateEnemies(dt);
    this._updateBullets(dt);
    this._updateGrenades(dt);
    this._updateShellsAndFx(dt);

    const aliveCount = this.enemies.reduce((acc, e) => acc + (e.alive ? 1 : 0), 0);
    if (aliveCount === 0) {
      if (this.wave >= this.missionCfg.waves) {
        this._finishOperation(true);
        return;
      }
      this.wave++;
      this.player.plates = Math.min(4, this.player.plates + 2);
      this.player.grenades = Math.min(4, this.player.grenades + 1);
      for (const ws of Object.values(this.player.weapons)) {
        ws.reserve = Math.min(ws.def.reserveMax, ws.reserve + ws.def.magSize * 2);
      }
      this._spawnWave(this.wave);
      this._setBanner(`第 ${this.wave} 波敵軍增援抵達 · 彈藥與護甲已補給`, "#38bdf8", 3.0);
      this.audio?.playRadioStart?.();
    }

    this.hudTimer += rawDt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.cb.onHudUpdate?.(this._buildHudSnapshot(aliveCount));
    }
  }

  _updatePlayer(dt, rawDt) {
    const p = this.player;
    const ws = p.weapons[p.activeWeaponId];
    const wDef = ws.def;

    // Movement relative to yaw with exact OBB sliding collision across full body height!
    const fwdX = Math.sin(p.yaw);
    const fwdZ = Math.cos(p.yaw);
    const rightX = -Math.cos(p.yaw);
    const rightZ = Math.sin(p.yaw);

    const mx = fwdX * this.input.moveY + rightX * this.input.moveX;
    const mz = fwdZ * this.input.moveY + rightZ * this.input.moveX;
    const mag = Math.hypot(mx, mz);
    const speed = this.input.ads ? 3.8 : this.input.sprint || mag > 0.88 ? 8.2 : 5.8;

    if (mag > 0.04) {
      const nx = mx / Math.max(1, mag);
      const nz = mz / Math.max(1, mag);
      const stepX = p.x + nx * speed * dt;
      const stepZ = p.z + nz * speed * dt;
      if (!this._collidesCapsule(stepX, p.z, 0.72, p.y + 0.3, p.y + 1.65)) p.x = stepX;
      if (!this._collidesCapsule(p.x, stepZ, 0.72, p.y + 0.3, p.y + 1.65)) p.z = stepZ;
      p.speed = speed * Math.min(1, mag);
    } else {
      p.speed = 0;
    }

    p.x = Math.max(-61.5, Math.min(61.5, p.x));
    p.z = Math.max(-61.5, Math.min(61.5, p.z));

    const floorY = this.sector.sampleFloorHeight(p.x, p.z, p.y);
    p.vy -= 21 * dt;
    p.y += p.vy * dt;
    if (p.y <= floorY) {
      p.y = floorY;
      p.vy = 0;
      p.grounded = true;
    }

    if (p.reloadTimer > 0) {
      p.reloadTimer -= rawDt;
      if (p.reloadTimer <= 0) {
        const need = wDef.magSize - ws.mag;
        const take = Math.min(need, ws.reserve);
        ws.mag += take;
        ws.reserve -= take;
        p.reloadTimer = 0;
      }
    }
    if (p.plateTimer > 0) {
      p.plateTimer -= rawDt;
      if (p.plateTimer <= 0) {
        p.armor = Math.min(p.maxArmor, p.armor + 50);
        p.plateTimer = 0;
      }
    }
    if (this.damageFlashTimer <= 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + 4.5 * rawDt);
    }

    // Camera Positioning, Sniper Breath Sway & Spring-Recovered Recoil Offset (never drifts player aim!)
    const eyeY = p.y + 1.66;
    const breatheAmp = this.input.ads && wDef.scoped && !this.input.holdBreath ? 0.005 : 0.0005;
    const breathPitch = Math.sin(this.time * 1.9) * breatheAmp;
    const breathYaw = Math.cos(this.time * 1.1) * breatheAmp * 0.7;
    const camPitch = Math.max(-1.2, Math.min(1.12, p.pitch + breathPitch + this.recoilPitch));
    const camYaw = p.yaw + breathYaw + this.recoilYaw;

    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake * 0.35 : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake * 0.35 : 0;
    this.cameraShake = Math.max(0, this.cameraShake - rawDt * 2.8);

    this.camera.position.set(p.x + shakeX, eyeY + shakeY, p.z);
    const lookX = p.x + Math.sin(camYaw) * Math.cos(camPitch) * 30;
    const lookY = eyeY + Math.sin(camPitch) * 30;
    const lookZ = p.z + Math.cos(camYaw) * Math.cos(camPitch) * 30;
    this.camera.lookAt(lookX, lookY, lookZ);

    const targetFov = this.input.ads ? wDef.adsFov : 66;
    if (Math.abs(targetFov - this.camera.fov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, rawDt * 15);
      this.camera.updateProjectionMatrix();
    }

    // Firing (Manual first; optional Auto-Fire ONLY after 1.2s grace & tight 2.5 deg center lock!)
    if (p.fireCooldown > 0) p.fireCooldown -= rawDt;
    let wantFire = this.input.firing;
    let lockedEnemy = null;
    if (this.autoFire && !wantFire && this.elapsed > 1.2 && p.reloadTimer <= 0) {
      lockedEnemy = this._findCrosshairTarget();
      if (lockedEnemy) wantFire = true;
    }
    if (wantFire && p.fireCooldown <= 0 && p.reloadTimer <= 0) {
      this._firePlayerWeapon(lockedEnemy);
    }

    // Muzzle Light & Weapon Overlay Kinematics
    const wm = this.weaponRig.getActive();
    if (p.muzzleTimer > 0) {
      p.muzzleTimer -= rawDt;
      wm.flash.visible = true;
      wm.flash.rotation.z = Math.random() * Math.PI * 2;
      this.weaponMuzzleLight.intensity = wDef.suppressed ? 1.5 : 8.0;
      this.worldMuzzleLight.intensity = wDef.suppressed ? 2.0 : 14.0;
      this.worldMuzzleLight.position.set(p.x + fwdX * 1.1, eyeY - 0.1, p.z + fwdZ * 1.1);
    } else {
      wm.flash.visible = false;
      this.weaponMuzzleLight.intensity = 0;
      this.worldMuzzleLight.intensity = 0;
    }

    const inSniperLens = this.input.ads && wDef.scoped && this.camera.fov < 26;
    this.weaponRig.root.visible = !inSniperLens;

    const bob = p.speed > 0.8 ? Math.sin(this.time * 10.5) * (this.input.ads ? 0.002 : 0.01) : Math.sin(this.time * 1.8) * 0.0022;
    const bobX = p.speed > 0.8 ? Math.cos(this.time * 5.25) * (this.input.ads ? 0.0015 : 0.007) : 0;
    const basePos = this.input.ads ? wm.adsPos : wm.hipPos;

    this._vTarget.set(
      basePos.x + this.swayX + bobX,
      basePos.y + this.swayY + bob - (p.reloadTimer > 0 ? 0.08 : 0),
      basePos.z + this.recoilVisual * 0.09
    );
    wm.group.position.lerp(this._vTarget, Math.min(1, rawDt * 18));
    wm.group.rotation.x = this.recoilVisual * 0.24 - (p.reloadTimer > 0 ? 0.42 : 0);
    wm.group.rotation.z = -this.swayX * 1.8 + (p.reloadTimer > 0 ? 0.35 : 0);

    if (wm.magGroup) {
      const magDrop = p.reloadTimer > 0 ? Math.sin((p.reloadTimer / wDef.reloadSec) * Math.PI) * 0.14 : 0;
      wm.magGroup.position.y = -0.045 - magDrop;
    }
    if (p.activeWeaponId === "m24" && wm.bolt) {
      const cyc = this.boltAnimTimer > 0 ? Math.sin((this.boltAnimTimer / 0.55) * Math.PI) : 0;
      wm.bolt.rotation.z = -cyc * 0.9;
      wm.bolt.position.z = 0.06 + cyc * 0.065;
    }
  }

  _findCrosshairTarget() {
    const p = this.player;
    const ws = p.weapons[p.activeWeaponId];
    if (ws.mag <= 0) return null;
    this.camera.getWorldDirection(this._vDir);
    const origin = this.camera.position;
    const cosCone = Math.cos(this.input.ads ? (ws.def.scoped ? 0.022 : 0.04) : 0.048);

    let best = null;
    let bestD = ws.def.range;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const targetY = e.def.isDrone ? e.y : e.y + 1.38;
      const dx = e.x - origin.x;
      const dy = targetY - origin.y;
      const dz = e.z - origin.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > bestD || d < 1.2) continue;
      const dot = (dx * this._vDir.x + dy * this._vDir.y + dz * this._vDir.z) / d;
      if (dot < cosCone) continue;
      if (this._lineBlocked(origin.x, origin.y, origin.z, e.x, targetY, e.z)) continue;
      bestD = d;
      best = e;
    }
    return best;
  }

  _firePlayerWeapon(lockedEnemy = null) {
    const p = this.player;
    const ws = p.weapons[p.activeWeaponId];
    const wDef = ws.def;
    if (ws.mag <= 0) {
      this.triggerReload();
      return;
    }

    ws.mag--;
    p.shotsFired++;
    p.fireCooldown = 1 / wDef.fireRate;
    p.muzzleTimer = 0.055;
    this.recoilVisual = Math.min(1.0, this.recoilVisual + wDef.recoilKick * 7.5);
    // Capped spring recoil kick that recovers smoothly back to player's exact aim point!
    const maxKick = wDef.scoped ? 0.062 : 0.036;
    const kickStep = wDef.recoilPitch * (this.input.ads ? 0.42 : 0.62);
    this.recoilPitch = Math.min(maxKick, this.recoilPitch + kickStep);
    this.recoilYaw = Math.max(-0.014, Math.min(0.014, this.recoilYaw + (Math.random() - 0.5) * wDef.recoilYaw * 0.65));
    if (wDef.id === "m24") this.boltAnimTimer = 0.55;

    this.audio?.playGunshot?.(wDef.sound, 1.0);
    this._ejectBrassShell();

    const origin = this.camera.position;
    this.camera.getWorldDirection(this._vDir);

    const assistTarget = lockedEnemy || this._findCrosshairTarget();
    if (assistTarget) {
      const ty = assistTarget.def.isDrone ? assistTarget.y : assistTarget.y + 1.42;
      this._vTmp.set(assistTarget.x - origin.x, ty - origin.y, assistTarget.z - origin.z).normalize();
      this._vDir.lerp(this._vTmp, lockedEnemy ? 0.7 : 0.45).normalize();
    }

    const spread = this.input.ads ? wDef.adsSpread : wDef.spread;
    this._vDir.x += (Math.random() - 0.5) * spread * 2;
    this._vDir.y += (Math.random() - 0.5) * spread * 2;
    this._vDir.z += (Math.random() - 0.5) * spread * 2;
    this._vDir.normalize();

    if (this.bullets.length >= 42) {
      const old = this.bullets.shift();
      this.worldGroup.remove(old.mesh);
    }

    const tracer = new THREE.Mesh(
      this._shared.tracerGeo,
      wDef.suppressed ? this._shared.tracerSuppMat : this._shared.tracerPlayerMat
    );
    const sx = origin.x + this._vDir.x * 1.4;
    const sy = origin.y + this._vDir.y * 1.4;
    const sz = origin.z + this._vDir.z * 1.4;
    tracer.position.set(sx, sy, sz);
    tracer.lookAt(sx + this._vDir.x * 10, sy + this._vDir.y * 10, sz + this._vDir.z * 10);
    this.worldGroup.add(tracer);

    this.bullets.push({
      mesh: tracer,
      fromPlayer: true,
      weapon: wDef,
      x: sx,
      y: sy,
      z: sz,
      dx: this._vDir.x,
      dy: this._vDir.y,
      dz: this._vDir.z,
      speed: wDef.scoped ? 390 : 280,
      traveled: 0,
      maxRange: wDef.range,
    });

    if (ws.mag === 0 && ws.reserve > 0) this.triggerReload();
  }

  _ejectBrassShell() {
    if (this.shells.length >= 18) {
      const old = this.shells.shift();
      this.worldGroup.remove(old.mesh);
    }
    const right = this._vTmp.set(1, 0.4, 0.15).applyQuaternion(this.camera.quaternion).normalize();
    const shell = new THREE.Mesh(this._shared.shellGeo, this.mats.brassShell);
    shell.position.set(
      this.camera.position.x + right.x * 0.25,
      this.camera.position.y - 0.12,
      this.camera.position.z + right.z * 0.25
    );
    this.worldGroup.add(shell);

    this.shells.push({
      mesh: shell,
      vx: right.x * (2.5 + Math.random() * 1.1),
      vy: 1.7 + Math.random() * 0.8,
      vz: right.z * (2.5 + Math.random() * 1.1),
      ttl: 1.2,
    });
  }

  _updateEnemies(dt) {
    const p = this.player;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.alive) continue;

      const dx = p.x - e.x;
      const dy = (p.y + 1.4) - (e.def.isDrone ? e.y : e.y + 1.45);
      const dz = p.z - e.z;
      const dist = Math.hypot(dx, dz);
      e.yaw = Math.atan2(dx, dz);

      const hasLOS = dist < e.def.range && !this._lineBlocked(e.x, e.y + 1.45, e.z, p.x, p.y + 1.45, p.z);

      if (e.def.isDrone) {
        const ang = this.time * 0.8 + i * 2.1;
        e.x += Math.cos(ang) * 4.5 * dt;
        e.z += Math.sin(ang) * 4.5 * dt;
        e.y = 6.2 + Math.sin(this.time * 2.4 + i) * 0.8;
      } else if (!e.def.isSniper) {
        e.strafeTimer -= dt;
        if (e.strafeTimer <= 0) {
          e.strafeDir *= -1;
          e.strafeTimer = 1.6 + Math.random() * 1.8;
        }
        let mx = 0;
        let mz = 0;
        if (dist > 28 || !hasLOS) {
          mx = (dx / Math.max(0.1, dist)) * 0.82 + (-dz / Math.max(0.1, dist)) * e.strafeDir * 0.45;
          mz = (dz / Math.max(0.1, dist)) * 0.82 + (dx / Math.max(0.1, dist)) * e.strafeDir * 0.45;
        } else {
          mx = (-dz / Math.max(0.1, dist)) * e.strafeDir * 0.72;
          mz = (dx / Math.max(0.1, dist)) * e.strafeDir * 0.72;
        }
        const nx = e.x + mx * e.def.speed * dt;
        const nz = e.z + mz * e.def.speed * dt;
        if (!this._collidesCapsule(nx, e.z, 0.62, e.y + 0.3, e.y + 1.65)) e.x = nx;
        if (!this._collidesCapsule(e.x, nz, 0.62, e.y + 0.3, e.y + 1.65)) e.z = nz;
        e.speed = Math.hypot(mx, mz) * e.def.speed;
      }

      e.fireCooldown -= dt;
      if (e.def.isSniper && e.rig.sniperGlint) {
        const showGlint = hasLOS && e.fireCooldown < 1.05 && e.fireCooldown > 0;
        e.rig.sniperGlint.visible = showGlint;
        if (showGlint) e.rig.sniperGlint.scale.setScalar(0.85 + Math.sin(this.time * 28) * 0.3);
      }

      if (hasLOS && e.fireCooldown <= 0) {
        e.fireCooldown = Math.max(0.5, (1 / e.def.fireRate) * (1.55 + Math.random() * 0.8));
        e.muzzleTimer = 0.07;

        const len = Math.max(0.1, Math.hypot(dx, dy, dz));
        const inacc = e.def.isSniper ? 0.032 : 0.068;
        this._vDir.set(
          dx / len + (Math.random() - 0.5) * inacc,
          dy / len + (Math.random() - 0.5) * inacc * 0.6,
          dz / len + (Math.random() - 0.5) * inacc
        ).normalize();

        if (this.bullets.length >= 42) {
          const old = this.bullets.shift();
          this.worldGroup.remove(old.mesh);
        }

        const mesh = new THREE.Mesh(this._shared.tracerGeo, this._shared.tracerEnemyMat);
        const fy = e.def.isDrone ? e.y - 0.1 : e.y + 1.42;
        const bx = e.x + this._vDir.x * 0.8;
        const bz = e.z + this._vDir.z * 0.8;
        mesh.position.set(bx, fy, bz);
        mesh.lookAt(bx + this._vDir.x * 10, fy + this._vDir.y * 10, bz + this._vDir.z * 10);
        this.worldGroup.add(mesh);

        this.bullets.push({
          mesh,
          fromPlayer: false,
          owner: e,
          damage: e.def.damage,
          x: bx,
          y: fy,
          z: bz,
          dx: this._vDir.x,
          dy: this._vDir.y,
          dz: this._vDir.z,
          speed: e.def.isSniper ? 260 : 180,
          traveled: 0,
          maxRange: e.def.range + 15,
        });

        const vol = Math.max(0.08, 1 - dist / 120) * 0.5;
        this.audio?.playGunshot?.(e.def.isSniper ? "sniper" : "carbine", vol);
      }

      if (e.muzzleTimer > 0) e.muzzleTimer -= dt;
      e.rig.muzzleFlash.visible = e.muzzleTimer > 0;
      e.rig.root.position.set(e.x, e.y, e.z);
      e.rig.root.rotation.y = e.yaw;

      const showHp = hasLOS || e.damaged || this.uavTimer > 0;
      e.rig.hpBg.visible = showHp;
      if (showHp) {
        e.rig.hpBg.lookAt(this.camera.position);
        const frac = Math.max(0.01, e.hp / e.maxHp);
        e.rig.hpFill.scale.x = frac;
        e.rig.hpFill.position.x = -(1 - frac) * 0.45;
      }

      animateEnemyRig(e.rig, { speed: e.speed, dt });
    }
  }

  _updateBullets(dt) {
    const p = this.player;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const step = b.speed * dt;
      const nx = b.x + b.dx * step;
      const ny = b.y + b.dy * step;
      const nz = b.z + b.dz * step;
      b.traveled += step;

      let remove = false;

      if (ny <= 0 || this._collidesPoint(nx, ny, nz, 0.08)) {
        this._spawnSparks(nx, Math.max(0.05, ny), nz, "stone", 4);
        remove = true;
      }

      if (!remove && b.fromPlayer) {
        for (const bar of this.sector.explosiveBarrels) {
          if (!bar.alive) continue;
          if (Math.hypot(nx - bar.x, nz - bar.z) < 0.75 && ny >= 0 && ny <= 1.45) {
            bar.alive = false;
            this.sector.group.remove(bar.mesh);
            this._explodeAt(bar.x, 0.8, bar.z, 10.5, 195, true);
            remove = true;
            break;
          }
        }
      }

      if (!remove && b.fromPlayer) {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const hitR = e.def.isDrone ? 0.72 : e.def.isHeavy ? 0.65 : 0.56;
          const minY = e.def.isDrone ? e.y - 0.5 : e.y;
          const maxY = e.def.isDrone ? e.y + 0.5 : e.y + 1.95;
          if (Math.hypot(nx - e.x, nz - e.z) < hitR && ny >= minY && ny <= maxY) {
            const isHead = !e.def.isDrone && ny >= e.y + 1.42;
            const res = computeBallisticDamage(b.weapon, b.traveled, isHead, e.armor);
            e.armor = Math.max(0, e.armor - res.armorDmg);
            e.hp = Math.max(0, e.hp - res.hpDmg);
            e.damaged = true;
            p.shotsHit++;
            this.hitMarkerTimer = 0.2;
            this.hitMarkerHeadshot = isHead;
            this._spawnSparks(nx, ny, nz, isHead ? "head" : "hit", isHead ? 6 : 4);
            this.audio?.playHitConfirm?.(isHead);

            if (e.hp <= 0) this._eliminateEnemy(e, isHead, b.weapon.scoped);
            remove = true;
            break;
          }
        }
      }

      if (!remove && !b.fromPlayer) {
        if (Math.hypot(nx - p.x, nz - p.z) < 0.65 && ny >= p.y && ny <= p.y + 1.85) {
          const dmg = b.damage;
          p.damageTaken += dmg;
          if (p.armor > 0) {
            const abs = Math.min(p.armor, dmg * 0.72);
            p.armor = Math.max(0, p.armor - abs);
            p.hp = Math.max(0, p.hp - (dmg - abs * 0.78));
          } else {
            p.hp = Math.max(0, p.hp - dmg);
          }
          this.damageFlashTimer = 0.36;
          const angleToShooter = Math.atan2(b.owner.x - p.x, b.owner.z - p.z);
          this.damageAngleRad = angleToShooter - p.yaw;
          this.damageArcTimer = 0.85;
          this.audio?.playHitTaken?.();
          remove = true;

          if (p.hp <= 0) this._finishOperation(false);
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

  _eliminateEnemy(e, isHeadshot, isSniper) {
    e.alive = false;
    this.worldGroup.remove(e.rig.root);
    this._spawnSparks(e.x, e.y + 1.1, e.z, "boom", 8);

    const p = this.player;
    p.kills++;
    p.streak++;
    if (isHeadshot) p.headshots++;
    p.score += e.def.score + (isHeadshot ? 100 : 0);

    if (isHeadshot && isSniper) {
      this.slowMoTimer = 0.45;
      this._setBanner(`精準爆頭擊殺 · ${e.def.name} +${e.def.score + 100}`, "#fbbf24", 2.5);
    } else if (isHeadshot) {
      this._setBanner(`爆頭擊殺 · ${e.def.name}`, "#f59e0b", 1.9);
    }
    this.audio?.playKillChime?.(isHeadshot);
  }

  _updateGrenades(dt) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vy -= 21 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      if (g.y < 0.16) {
        g.y = 0.16;
        g.vy = Math.abs(g.vy) * 0.38;
        g.vx *= 0.65;
        g.vz *= 0.65;
      }
      g.mesh.position.set(g.x, g.y, g.z);
      g.mesh.rotation.x += dt * 8;
      if (g.fuse <= 0) {
        this.worldGroup.remove(g.mesh);
        this.grenades.splice(i, 1);
        this._explodeAt(g.x, g.y + 0.4, g.z, 9.5, 165, false);
      }
    }
  }

  _explodeAt(x, y, z, radius, maxDmg, isHeavy) {
    const distP = this.player ? Math.hypot(this.player.x - x, this.player.z - z) : 20;
    const distScale = Math.max(0.28, 1 - distP / 95);
    this.audio?.playExplosion?.(distScale);
    this.cameraShake = Math.min(1.0, this.cameraShake + distScale * (isHeavy ? 0.95 : 0.65));

    // Fiery expanding shockwave fireball!
    const blastMesh = new THREE.Mesh(this._shared.blastGeo, this._shared.blastMat.clone());
    blastMesh.position.set(x, y + 0.5, z);
    blastMesh.scale.setScalar(0.6);
    this.worldGroup.add(blastMesh);
    this.blasts.push({ mesh: blastMesh, age: 0, maxAge: 0.42, maxR: isHeavy ? 6.5 : 4.5 });

    this._spawnSparks(x, y, z, "boom", isHeavy ? 14 : 10);
    this._spawnSparks(x, y + 0.5, z, "smoke", 6);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < radius) {
        const dmg = Math.round(maxDmg * (1 - d / radius));
        e.hp = Math.max(0, e.hp - dmg);
        e.damaged = true;
        if (e.hp <= 0) this._eliminateEnemy(e, false, false);
      }
    }
  }

  _spawnSparks(x, y, z, matKey, count = 4) {
    const mat = this._shared.sparkMats[matKey] || this._shared.sparkMats.stone;
    for (let i = 0; i < count; i++) {
      if (this.fx.length >= 44) {
        const old = this.fx.shift();
        this.worldGroup.remove(old.mesh);
      }
      const m = new THREE.Mesh(this._shared.sparkGeo, mat);
      m.position.set(x, y, z);
      this.worldGroup.add(m);
      this.fx.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 11,
        vy: 2 + Math.random() * 7,
        vz: (Math.random() - 0.5) * 11,
        ttl: 0.32 + Math.random() * 0.25,
      });
    }
  }

  _updateShellsAndFx(dt) {
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.ttl -= dt;
      s.vy -= 18 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.rotation.x += dt * 22;
      if (s.mesh.position.y < 0.03) {
        s.mesh.position.y = 0.03;
        s.vy = Math.abs(s.vy) * 0.35;
        s.vx *= 0.6;
        s.vz *= 0.6;
      }
      if (s.ttl <= 0) {
        this.worldGroup.remove(s.mesh);
        this.shells.splice(i, 1);
      }
    }
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      f.ttl -= dt;
      f.vy -= 18 * dt;
      f.mesh.position.x += f.vx * dt;
      f.mesh.position.y += f.vy * dt;
      f.mesh.position.z += f.vz * dt;
      f.mesh.scale.setScalar(Math.max(0.01, f.ttl * 2.2));
      if (f.ttl <= 0) {
        this.worldGroup.remove(f.mesh);
        this.fx.splice(i, 1);
      }
    }
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const bl = this.blasts[i];
      bl.age += dt;
      const t = Math.min(1, bl.age / bl.maxAge);
      bl.mesh.scale.setScalar(0.6 + t * bl.maxR);
      bl.mesh.material.opacity = (1 - t) * 0.85;
      if (bl.age >= bl.maxAge) {
        bl.mesh.material.dispose();
        this.worldGroup.remove(bl.mesh);
        this.blasts.splice(i, 1);
      }
    }
  }

  // Exact Oriented Bounding Box (OBB) Collision Helpers
  _collidesPoint(x, y, z, pad) {
    const cols = this.sector.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (y < c.minY || y > c.maxY) continue;
      const dx = x - c.cx;
      const dz = z - c.cz;
      const lx = dx * c.cos - dz * c.sin;
      const lz = dx * c.sin + dz * c.cos;
      if (Math.abs(lx) <= c.halfW + pad && Math.abs(lz) <= c.halfD + pad) return true;
    }
    return false;
  }

  _collidesCapsule(x, z, pad, yLow, yHigh) {
    const cols = this.sector.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (yHigh < c.minY || yLow > c.maxY) continue;
      const dx = x - c.cx;
      const dz = z - c.cz;
      const lx = dx * c.cos - dz * c.sin;
      const lz = dx * c.sin + dz * c.cos;
      if (Math.abs(lx) <= c.halfW + pad && Math.abs(lz) <= c.halfD + pad) return true;
    }
    return false;
  }

  _lineBlocked(x1, y1, z1, x2, y2, z2) {
    const steps = 8;
    for (let s = 1; s < steps; s++) {
      const f = s / steps;
      if (this._collidesPoint(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, z1 + (z2 - z1) * f, 0.05)) return true;
    }
    return false;
  }

  _finishOperation(victory) {
    this.mode = "gameover";
    this.resetInputs();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock?.();
    const p = this.player;
    const accuracy = p.shotsFired > 0 ? p.shotsHit / p.shotsFired : 0;
    this.audio?.playMissionEnd?.(victory);
    this.cb.onMissionEnd?.({
      victory,
      wave: this.wave,
      kills: p.kills,
      headshots: p.headshots,
      score: p.score,
      accuracy,
      damageTaken: Math.round(p.damageTaken),
      elapsedSec: Math.round(this.elapsed),
    });
  }

  _buildHudSnapshot(aliveCount) {
    const p = this.player;
    const ws = p.weapons[p.activeWeaponId];
    const ks = evaluateKillstreaks(p.streak);
    const bearingDeg = ((Math.round((-p.yaw * 180) / Math.PI) % 360) + 360) % 360;

    return {
      wave: this.wave,
      maxWaves: this.missionCfg.waves,
      enemiesLeft: aliveCount,
      kills: p.kills,
      headshots: p.headshots,
      streak: p.streak,
      score: p.score,
      hp: Math.ceil(p.hp),
      maxHp: p.maxHp,
      armor: Math.ceil(p.armor),
      maxArmor: p.maxArmor,
      plates: p.plates,
      grenades: p.grenades,
      activeWeaponId: p.activeWeaponId,
      weaponName: ws.def.name,
      fireMode: ws.def.fireMode,
      mag: ws.mag,
      reserve: ws.reserve,
      reloading: p.reloadTimer > 0,
      plating: p.plateTimer > 0,
      scopedLens: this.input.ads && ws.def.scoped && this.camera.fov < 26,
      ads: this.input.ads,
      hitMarker: this.hitMarkerTimer > 0,
      hitHeadshot: this.hitMarkerHeadshot,
      damageFlash: this.damageFlashTimer > 0,
      damageArc: this.damageArcTimer > 0,
      damageAngleRad: this.damageAngleRad,
      bearingDeg,
      uavActive: this.uavTimer > 0,
      uavReady: ks.uavReady && p.uavUsedAtStreak < 3,
      airstrikeReady: ks.airstrikeReady && p.airstrikeUsedAtStreak < 6,
      banner: this.banner,
    };
  }

  renderRadar(canvas) {
    if (!canvas || !this.player || !this.sector) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "rgba(10, 14, 20, 0.86)";
    ctx.fillRect(0, 0, w, h);

    const scale = w / 136;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const toPt = (wx, wz) => [cx + (wx - this.player.x) * scale, cy + (wz - this.player.z) * scale];

    ctx.fillStyle = "rgba(100, 116, 139, 0.36)";
    for (const c of this.sector.colliders) {
      if (c.kind !== "building" && c.kind !== "container") continue;
      const [px, py] = toPt(c.cx, c.cz);
      ctx.fillRect(px - c.halfW * scale, py - c.halfD * scale, c.halfW * 2 * scale, c.halfD * 2 * scale);
    }

    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (this.uavTimer <= 0 && e.muzzleTimer <= 0 && !e.damaged && Math.hypot(e.x - this.player.x, e.z - this.player.z) > 36) continue;
      const [ex, ey] = toPt(e.x, e.z);
      ctx.fillStyle = e.def.isSniper ? "#fbbf24" : e.def.isHeavy ? "#f97316" : "#ef4444";
      ctx.beginPath();
      ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-this.player.yaw + Math.PI);
    ctx.fillStyle = "rgba(226, 232, 240, 0.16)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 34, -Math.PI * 0.68, -Math.PI * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
