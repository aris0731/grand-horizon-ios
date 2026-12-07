import * as THREE from "three";
import { setupAtmosphericSkyAndIBL, createPbrMaterialLibrary } from "./pbr_materials.mjs";
import { createFpsWeaponRig } from "./weapon_factory.mjs";
import { createTacticalEnemy, animateEnemyRig } from "./enemy_factory.mjs";
import { buildUrbanSector } from "./sector_builder.mjs";
import { computeBallisticDamage, evaluateKillstreaks } from "./ops_sim.mjs";

export class BlacklineOps3D {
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
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(66, 1, 0.06, 480);
    this.scene.add(this.camera);

    // Dynamic Muzzle Flash PointLight attached to camera/weapon!
    this.muzzleLight = new THREE.PointLight("#ffad42", 0, 18, 1.8);
    this.muzzleLight.position.set(0.18, -0.1, -0.85);
    this.camera.add(this.muzzleLight);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.mode = "lobby"; // "lobby" | "active" | "gameover"
    this.missionCfg = data.missions[0];
    this.weatherCfg = data.weathers[0];
    this.autoFire = true;

    this.mats = null;
    this.sector = null;
    this.weaponRig = null;
    this.sunLight = null;
    this.hemiLight = null;
    this.weatherParticles = null;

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
    this.boltAnimTimer = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.uavTimer = 0;
    this.banner = null;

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

  _rebuildScene(weatherId) {
    this.weatherCfg = this.data.weathers.find((w) => w.id === weatherId) || this.data.weathers[0];
    while (this.worldGroup.children.length > 0) this.worldGroup.remove(this.worldGroup.children[0]);
    if (this.weaponRig) {
      this.camera.remove(this.weaponRig.root);
      this.weaponRig = null;
    }
    if (this.sunLight) this.scene.remove(this.sunLight, this.sunLight.target);
    if (this.hemiLight) this.scene.remove(this.hemiLight);
    if (this._skyObj) this.scene.remove(this._skyObj);

    this.enemies = [];
    this.bullets = [];
    this.grenades = [];
    this.shells = [];
    this.fx = [];

    const { sky, sunDir } = setupAtmosphericSkyAndIBL(this.renderer, this.scene, this.weatherCfg);
    this._skyObj = sky;

    this.hemiLight = new THREE.HemisphereLight(
      this.weatherCfg.hemiSky,
      this.weatherCfg.hemiGround,
      this.weatherCfg.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(this.weatherCfg.sunColor, this.weatherCfg.sunIntensity);
    this.sunLight.position.copy(sunDir).multiplyScalar(115);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const sc = 78;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.scene.add(this.sunLight, this.sunLight.target);

    this.mats = createPbrMaterialLibrary(this.renderer, this.weatherCfg);
    this.sector = buildUrbanSector(this.mats, this.weatherCfg);
    this.worldGroup.add(this.sector.group);

    this.weaponRig = createFpsWeaponRig(this.mats);
    this.camera.add(this.weaponRig.root);
    this.weaponRig.root.visible = false;

    this._buildWeatherParticles();
  }

  _buildWeatherParticles() {
    if (!this.weatherCfg.rain && !this.weatherCfg.dust) {
      this.weatherParticles = null;
      return;
    }
    const isRain = !!this.weatherCfg.rain;
    const count = isRain ? 420 : 180;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90;
      pos[i * 3 + 1] = Math.random() * 24;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: isRain ? "#a8c7e8" : "#e3c596",
      size: isRain ? 0.14 : 0.22,
      transparent: true,
      opacity: isRain ? 0.52 : 0.32,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    this.worldGroup.add(pts);
    this.weatherParticles = { pts, isRain, count };
  }

  loadLobbyScene(weatherId) {
    this.mode = "lobby";
    this._rebuildScene(weatherId);
  }

  startOperation({ missionId, weatherId, autoFire }) {
    this.missionCfg = this.data.missions.find((m) => m.id === missionId) || this.data.missions[0];
    this.autoFire = autoFire ?? true;
    this._rebuildScene(weatherId);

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
      crouch: false,
      weapons: weaponsState,
      activeWeaponId: this.missionCfg.defaultWeapon,
      fireCooldown: 0,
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
    this.weaponRig.setActive(this.player.activeWeaponId);
    this.weaponRig.root.visible = true;
    this.mode = "active";

    this._spawnWave(this.wave);
    this._setBanner(`第 1 波交戰開始 · ${this.missionCfg.name}`, "#f59e0b", 3.2);
    this.audio?.playRadioStart?.();
  }

  _setBanner(text, color = "#f8fafc", ttl = 2.8) {
    this.banner = { text, color, ttl };
  }

  _spawnWave(waveNum) {
    const count = this.missionCfg.baseEnemies + (waveNum - 1) * 3;
    const sniperTarget = Math.max(1, Math.round(count * this.missionCfg.sniperRatio));
    const perches = [...this.sector.sniperPerches];
    const lanes = [...this.sector.assaultSpawns];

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
        fireCooldown: 0.9 + Math.random() * 1.4,
        glintTimer: 0,
        muzzleTimer: 0,
        strafeDir: Math.random() < 0.5 ? 1 : -1,
        strafeTimer: 1.5 + Math.random() * 2.0,
        speed: 0,
      });
    }
  }

  // ---- Player Input Actions ----
  addLookDelta(dx, dy) {
    if (!this.player || this.mode !== "active") return;
    const w = this.player.weapons[this.player.activeWeaponId].def;
    const sens = this.input.ads ? (w.scoped ? 0.0009 : 0.0019) : 0.0034;
    this.player.yaw -= dx * sens;
    this.player.pitch = Math.max(-1.25, Math.min(1.15, this.player.pitch - dy * sens));
    this.swayX = Math.max(-0.045, Math.min(0.045, this.swayX - dx * 0.00025));
    this.swayY = Math.max(-0.035, Math.min(0.035, this.swayY + dy * 0.00025));
  }

  switchWeapon(weaponId) {
    if (!this.player || this.mode !== "active" || !this.player.weapons[weaponId]) return;
    if (this.player.activeWeaponId === weaponId) return;
    this.player.activeWeaponId = weaponId;
    this.player.reloadTimer = 0;
    this.input.ads = false;
    this.weaponRig.setActive(weaponId);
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
    this.audio?.playReload?.();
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
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 1), this.mats.containerOlive);
    const sx = this.player.x + dir.x * 0.8;
    const sy = this.player.y + 1.55 + dir.y * 0.5;
    const sz = this.player.z + dir.z * 0.8;
    mesh.position.set(sx, sy, sz);
    this.worldGroup.add(mesh);
    this.grenades.push({
      mesh,
      x: sx,
      y: sy,
      z: sz,
      vx: dir.x * 23,
      vy: Math.max(5.5, dir.y * 16 + 7.5),
      vz: dir.z * 23,
      fuse: 2.0,
    });
    this.audio?.playWeaponSwap?.();
  }

  triggerKillstreak(kind) {
    if (!this.player || this.mode !== "active") return;
    const ks = evaluateKillstreaks(this.player.streak);
    if (kind === "uav" && ks.uavReady && this.player.uavUsedAtStreak < 3) {
      this.player.uavUsedAtStreak = this.player.streak;
      this.uavTimer = 20;
      this._setBanner("UAV 戰術偵察機上線 · 全敵軍即時定位 20s", "#38bdf8", 3.2);
      this.audio?.playKillstreak?.("uav");
    } else if (kind === "airstrike" && ks.airstrikeReady && this.player.airstrikeUsedAtStreak < 6) {
      this.player.airstrikeUsedAtStreak = this.player.streak;
      this._callPrecisionAirstrike();
    }
  }

  _callPrecisionAirstrike() {
    this._setBanner("精準空襲已鎖定目標區！高能轟炸來襲", "#f59e0b", 3.5);
    this.audio?.playKillstreak?.("airstrike");
    const alive = this.enemies.filter((e) => e.alive);
    const targets = alive.slice(0, 5);
    targets.forEach((en, idx) => {
      setTimeout(() => {
        if (this.mode !== "active") return;
        this._explodeAt(en.x, en.y + 0.6, en.z, 13.5, 220, true);
      }, 650 + idx * 280);
    });
  }

  // ---- Main Loop ----
  _loop(ts) {
    this._raf = requestAnimationFrame((t) => this._loop(t));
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

    this.renderer.render(this.scene, this.camera);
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
        arr[ix + 1] -= 34 * dt;
        arr[ix] -= 3.5 * dt;
        if (arr[ix + 1] < 0) {
          arr[ix] = cx + (Math.random() - 0.5) * 70;
          arr[ix + 1] = 22 + Math.random() * 8;
          arr[ix + 2] = cz + (Math.random() - 0.5) * 70;
        }
      } else {
        arr[ix] += 2.2 * dt;
        arr[ix + 1] += Math.sin(this.time + i) * 0.25 * dt;
        if (arr[ix] > cx + 45) arr[ix] = cx - 45;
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

    // Check Wave Clear
    const aliveCount = this.enemies.reduce((acc, e) => acc + (e.alive ? 1 : 0), 0);
    if (aliveCount === 0) {
      if (this.wave >= this.missionCfg.waves) {
        this._finishOperation(true);
        return;
      }
      this.wave++;
      // Resupply between waves
      this.player.plates = Math.min(4, this.player.plates + 2);
      this.player.grenades = Math.min(4, this.player.grenades + 1);
      for (const ws of Object.values(this.player.weapons)) {
        ws.reserve = Math.min(ws.def.reserveMax, ws.reserve + ws.def.magSize * 2);
      }
      this._spawnWave(this.wave);
      this._setBanner(`第 ${this.wave} 波敵軍增援抵達 · 彈藥與護甲已補給`, "#38bdf8", 3.2);
      this.audio?.playRadioStart?.();
    }

    this.hudTimer += rawDt;
    if (this.hudTimer >= 0.055) {
      this.hudTimer = 0;
      this.cb.onHudUpdate?.(this._buildHudSnapshot(aliveCount));
    }
  }

  _updatePlayer(dt, rawDt) {
    const p = this.player;
    const ws = p.weapons[p.activeWeaponId];
    const wDef = ws.def;

    // Movement relative to facing yaw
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
      if (!this._collidesSolid(stepX, p.z, 0.55, p.y + 0.9)) p.x = stepX;
      if (!this._collidesSolid(p.x, stepZ, 0.55, p.y + 0.9)) p.z = stepZ;
      p.speed = speed * Math.min(1, mag);
    } else {
      p.speed = 0;
    }

    // Clamp inside outpost walls
    p.x = Math.max(-61, Math.min(61, p.x));
    p.z = Math.max(-61, Math.min(61, p.z));

    // Gravity + Walkable Overwatch Deck / Ramp
    const floorY = this.sector.sampleFloorHeight(p.x, p.z);
    p.vy -= 21 * dt;
    p.y += p.vy * dt;
    if (p.y <= floorY) {
      p.y = floorY;
      p.vy = 0;
      p.grounded = true;
    }

    // Reload & Armor Plate timers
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

    // Passive tactical HP regeneration after 4.5s without taking damage
    if (this.damageFlashTimer <= 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + 4.5 * rawDt);
    }

    // Camera Positioning & Sniper Breath Sway
    const eyeY = p.y + 1.66;
    const breatheAmp = this.input.ads && wDef.scoped && !this.input.holdBreath ? 0.0055 : 0.0006;
    const breathPitch = Math.sin(this.time * 1.9) * breatheAmp;
    const breathYaw = Math.cos(this.time * 1.1) * breatheAmp * 0.7;

    this.camera.position.set(p.x, eyeY, p.z);
    const lookX = p.x + Math.sin(p.yaw + breathYaw) * Math.cos(p.pitch + breathPitch) * 30;
    const lookY = eyeY + Math.sin(p.pitch + breathPitch) * 30;
    const lookZ = p.z + Math.cos(p.yaw + breathYaw) * Math.cos(p.pitch + breathPitch) * 30;
    this.camera.lookAt(lookX, lookY, lookZ);

    const targetFov = this.input.ads ? wDef.adsFov : 66;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, rawDt * 15);
    this.camera.updateProjectionMatrix();

    // Firing (Manual OR Auto-Fire Assist when crosshair locks onto enemy!)
    if (p.fireCooldown > 0) p.fireCooldown -= rawDt;
    let wantFire = this.input.firing;
    let lockedEnemy = null;
    if (this.autoFire && !wantFire && p.reloadTimer <= 0) {
      lockedEnemy = this._findCrosshairTarget();
      if (lockedEnemy) wantFire = true;
    }
    if (wantFire && p.fireCooldown <= 0 && p.reloadTimer <= 0) {
      this._firePlayerWeapon(lockedEnemy);
    }

    // Dynamic Muzzle Light & Viewmodel Kinematics
    const wm = this.weaponRig.getActive();
    if (p.muzzleTimer > 0) {
      p.muzzleTimer -= rawDt;
      wm.flash.visible = true;
      wm.flash.rotation.z = Math.random() * Math.PI * 2;
      this.muzzleLight.intensity = wDef.suppressed ? 2.5 : 18.0;
    } else {
      wm.flash.visible = false;
      this.muzzleLight.intensity = 0;
    }

    // Hide 3D viewmodel when looking cleanly through 6x optical sniper lens
    const inSniperLens = this.input.ads && wDef.scoped && this.camera.fov < 26;
    this.weaponRig.root.visible = !inSniperLens;

    const bob = p.speed > 0.8 ? Math.sin(this.time * 10.5) * (this.input.ads ? 0.002 : 0.011) : Math.sin(this.time * 1.8) * 0.0025;
    const bobX = p.speed > 0.8 ? Math.cos(this.time * 5.25) * (this.input.ads ? 0.0015 : 0.008) : 0;
    const basePos = this.input.ads ? wm.adsPos : wm.hipPos;

    const targetPos = new THREE.Vector3(
      basePos.x + this.swayX + bobX,
      basePos.y + this.swayY + bob - (p.reloadTimer > 0 ? 0.08 : 0),
      basePos.z + this.recoilVisual * 0.09
    );
    wm.group.position.lerp(targetPos, Math.min(1, rawDt * 18));
    wm.group.rotation.x = this.recoilVisual * 0.24 - (p.reloadTimer > 0 ? 0.42 : 0);
    wm.group.rotation.z = -this.swayX * 1.8 + (p.reloadTimer > 0 ? 0.35 : 0);

    // Reload magazine drop animation
    if (wm.magGroup) {
      const magDrop = p.reloadTimer > 0 ? Math.sin((p.reloadTimer / wDef.reloadSec) * Math.PI) * 0.14 : 0;
      wm.magGroup.position.y = -0.045 - magDrop;
    }
    // Bolt-action cycling animation for M24 sniper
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
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const origin = this.camera.position;
    const cosCone = Math.cos(this.input.ads ? (ws.def.scoped ? 0.028 : 0.055) : 0.09);

    let best = null;
    let bestD = ws.def.range;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const targetY = e.def.isDrone ? e.y : e.y + 1.38;
      const dx = e.x - origin.x;
      const dy = targetY - origin.y;
      const dz = e.z - origin.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > bestD || d < 1.0) continue;
      const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / d;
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
    this.recoilVisual = Math.min(1.0, this.recoilVisual + wDef.recoilKick * 8);
    p.pitch = Math.min(1.15, p.pitch + wDef.recoilPitch * (this.input.ads ? 0.55 : 0.85));
    p.yaw += (Math.random() - 0.5) * wDef.recoilYaw;
    if (wDef.id === "m24") this.boltAnimTimer = 0.55;

    this.audio?.playGunshot?.(wDef.sound, 1.0);
    this._ejectBrassShell();

    // Instant high-precision ray/ballistic check + visible tracer bolt!
    const origin = this.camera.position.clone();
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);

    if (lockedEnemy) {
      const ty = lockedEnemy.def.isDrone ? lockedEnemy.y : lockedEnemy.y + 1.42;
      const toEn = new THREE.Vector3(lockedEnemy.x - origin.x, ty - origin.y, lockedEnemy.z - origin.z).normalize();
      dir.lerp(toEn, 0.72).normalize();
    }

    const spread = this.input.ads ? wDef.adsSpread : wDef.spread;
    dir.x += (Math.random() - 0.5) * spread * 2;
    dir.y += (Math.random() - 0.5) * spread * 2;
    dir.z += (Math.random() - 0.5) * spread * 2;
    dir.normalize();

    // Spawn crisp high-velocity tracer
    const tracer = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.035, 1.6),
      new THREE.MeshBasicMaterial({ color: wDef.suppressed ? "#93c5fd" : "#ffdf80" })
    );
    tracer.position.copy(origin).addScaledVector(dir, 1.4);
    tracer.lookAt(origin.clone().addScaledVector(dir, 12));
    this.worldGroup.add(tracer);

    this.bullets.push({
      mesh: tracer,
      fromPlayer: true,
      weapon: wDef,
      x: tracer.position.x,
      y: tracer.position.y,
      z: tracer.position.z,
      dx: dir.x,
      dy: dir.y,
      dz: dir.z,
      speed: wDef.scoped ? 390 : 280,
      traveled: 0,
      maxRange: wDef.range,
    });

    if (ws.mag === 0 && ws.reserve > 0) this.triggerReload();
  }

  _ejectBrassShell() {
    const wm = this.weaponRig.getActive();
    const worldPos = wm.ejectionPort.clone().applyMatrix4(wm.group.matrixWorld);
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.036, 6),
      this.mats.brassShell
    );
    shell.position.copy(worldPos);
    this.worldGroup.add(shell);

    const right = new THREE.Vector3(1, 0.45, 0.15).applyQuaternion(this.camera.quaternion).normalize();
    this.shells.push({
      mesh: shell,
      vx: right.x * (2.6 + Math.random() * 1.2),
      vy: 1.8 + Math.random() * 0.9,
      vz: right.z * (2.6 + Math.random() * 1.2),
      ttl: 1.6,
    });
  }

  // ---- Enemy Squad AI (Cover Peeking, Rooftop Sniper Glint, Heavy Push, Drone Patrol) ----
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
        // Orbiting combat drone
        const ang = this.time * 0.8 + i * 2.1;
        e.x += Math.cos(ang) * 4.5 * dt;
        e.z += Math.sin(ang) * 4.5 * dt;
        e.y = 6.2 + Math.sin(this.time * 2.4 + i) * 0.8;
      } else if (!e.def.isSniper) {
        // Tactical strafe / advance toward cover lanes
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
        if (!this._collidesSolid(nx, e.z, 0.55, e.y + 0.9)) e.x = nx;
        if (!this._collidesSolid(e.x, nz, 0.55, e.y + 0.9)) e.z = nz;
        e.speed = Math.hypot(mx, mz) * e.def.speed;
      }

      // Enemy Firing + Rooftop Sniper Scope Glint Telegraph!
      e.fireCooldown -= dt;
      if (e.def.isSniper && e.rig.sniperGlint) {
        const showGlint = hasLOS && e.fireCooldown < 1.05 && e.fireCooldown > 0;
        e.rig.sniperGlint.visible = showGlint;
        if (showGlint) {
          e.rig.sniperGlint.scale.setScalar(0.85 + Math.sin(this.time * 28) * 0.3);
        }
      }

      if (hasLOS && e.fireCooldown <= 0) {
        e.fireCooldown = Math.max(0.45, (1 / e.def.fireRate) * (1.5 + Math.random() * 0.8));
        e.muzzleTimer = 0.07;

        const len = Math.max(0.1, Math.hypot(dx, dy, dz));
        const inacc = e.def.isSniper ? 0.032 : 0.068;
        const dir = new THREE.Vector3(
          dx / len + (Math.random() - 0.5) * inacc,
          dy / len + (Math.random() - 0.5) * inacc * 0.6,
          dz / len + (Math.random() - 0.5) * inacc
        ).normalize();

        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.045, 1.35),
          new THREE.MeshBasicMaterial({ color: "#ff7b47" })
        );
        const fy = e.def.isDrone ? e.y - 0.1 : e.y + 1.42;
        mesh.position.set(e.x + dir.x * 0.8, fy, e.z + dir.z * 0.8);
        mesh.lookAt(e.x + dir.x * 10, fy + dir.y * 10, e.z + dir.z * 10);
        this.worldGroup.add(mesh);

        this.bullets.push({
          mesh,
          fromPlayer: false,
          owner: e,
          damage: e.def.damage,
          x: mesh.position.x,
          y: mesh.position.y,
          z: mesh.position.z,
          dx: dir.x,
          dy: dir.y,
          dz: dir.z,
          speed: e.def.isSniper ? 260 : 180,
          traveled: 0,
          maxRange: e.def.range + 15,
        });

        const vol = Math.max(0.08, 1 - dist / 120) * 0.55;
        this.audio?.playGunshot?.(e.def.isSniper ? "sniper" : "carbine", vol);
      }

      if (e.muzzleTimer > 0) e.muzzleTimer -= dt;
      e.rig.muzzleFlash.visible = e.muzzleTimer > 0;
      e.rig.root.position.set(e.x, e.y, e.z);
      e.rig.root.rotation.y = e.yaw;

      // Show clean thin health bar if damaged or UAV active
      const showHp = e.damaged || this.uavTimer > 0;
      e.rig.hpBg.visible = showHp;
      if (showHp) {
        e.rig.hpBg.lookAt(this.camera.position);
        const frac = Math.max(0.01, e.hp / e.maxHp);
        e.rig.hpFill.scale.x = frac;
        e.rig.hpFill.position.x = -(1 - frac) * 0.4;
      }

      animateEnemyRig(e.rig, { speed: e.speed, aiming: hasLOS, time: this.time + i * 0.5 });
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

      if (ny <= 0 || this._collidesSolid(nx, nz, 0.08, ny)) {
        this._spawnSparks(nx, Math.max(0.05, ny), nz, "#d6cbb8", 5);
        remove = true;
      }

      // Check Interactive Red Explosive Fuel Barrels!
      if (!remove && b.fromPlayer) {
        for (const bar of this.sector.explosiveBarrels) {
          if (!bar.alive) continue;
          if (Math.hypot(nx - bar.x, nz - bar.z) < 0.72 && ny >= 0 && ny <= 1.4) {
            bar.alive = false;
            this.worldGroup.remove(bar.mesh);
            this._explodeAt(bar.x, 0.8, bar.z, 10.5, 195, true);
            remove = true;
            break;
          }
        }
      }

      // Player bullet hits Enemy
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
            this._spawnSparks(nx, ny, nz, isHead ? "#ffbf3f" : "#c93b2b", isHead ? 8 : 5);
            this.audio?.playHitConfirm?.(isHead);

            if (e.hp <= 0) {
              this._eliminateEnemy(e, isHead, b.weapon.scoped);
            }
            remove = true;
            break;
          }
        }
      }

      // Enemy bullet hits Player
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
          // Compute exact relative angle for directional red hit arc!
          const angleToShooter = Math.atan2(b.owner.x - p.x, b.owner.z - p.z);
          this.damageAngleRad = angleToShooter - p.yaw;
          this.damageArcTimer = 0.85;
          this.audio?.playHitTaken?.();
          remove = true;

          if (p.hp <= 0) {
            this._finishOperation(false);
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

  _eliminateEnemy(e, isHeadshot, isSniper) {
    e.alive = false;
    this.worldGroup.remove(e.rig.root);
    this._spawnSparks(e.x, e.y + 1.1, e.z, "#ff7a2f", 10);

    const p = this.player;
    p.kills++;
    p.streak++;
    if (isHeadshot) p.headshots++;
    p.score += e.def.score + (isHeadshot ? 100 : 0);

    // Cinematic Sniper Headshot Slow-Mo Killcam Pulse!
    if (isHeadshot && isSniper) {
      this.slowMoTimer = 0.45;
      this._setBanner(`精準爆頭擊殺 · ${e.def.name} +${e.def.score + 100}`, "#fbbf24", 2.6);
    } else if (isHeadshot) {
      this._setBanner(`爆頭擊殺 · ${e.def.name}`, "#f59e0b", 2.0);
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
    this.audio?.playExplosion?.();
    this._spawnSparks(x, y, z, "#ff8c24", isHeavy ? 22 : 14);
    this._spawnSparks(x, y + 0.5, z, "#333842", 10);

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

  _spawnSparks(x, y, z, color, count = 6) {
    const mat = new THREE.MeshBasicMaterial({ color });
    const geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      this.worldGroup.add(m);
      this.fx.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 11,
        vy: 2 + Math.random() * 7.5,
        vz: (Math.random() - 0.5) * 11,
        ttl: 0.35 + Math.random() * 0.3,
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
      s.mesh.rotation.z += dt * 16;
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
  }

  _collidesSolid(x, z, pad, checkY) {
    const cols = this.sector.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) {
        if (checkY >= c.minY && checkY <= c.maxY) return true;
      }
    }
    return false;
  }

  _lineBlocked(x1, y1, z1, x2, y2, z2) {
    const steps = 8;
    for (let s = 1; s < steps; s++) {
      const f = s / steps;
      const x = x1 + (x2 - x1) * f;
      const y = y1 + (y2 - y1) * f;
      const z = z1 + (z2 - z1) * f;
      if (this._collidesSolid(x, z, 0.05, y)) return true;
    }
    return false;
  }

  _finishOperation(victory) {
    this.mode = "gameover";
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
    // Compass bearing in degrees [0..360)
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
      weaponClass: ws.def.classLabel,
      fireMode: ws.def.fireMode,
      mag: ws.mag,
      magSize: ws.def.magSize,
      reserve: ws.reserve,
      reloading: p.reloadTimer > 0,
      plating: p.plateTimer > 0,
      scopedLens: this.input.ads && ws.def.scoped && this.camera.fov < 26,
      ads: this.input.ads,
      holdBreath: this.input.holdBreath,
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

    ctx.fillStyle = "rgba(10, 14, 20, 0.85)";
    ctx.fillRect(0, 0, w, h);

    // Subtle tactical grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1;
    for (let g = 32; g < w; g += 32) {
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(w, g); ctx.stroke();
    }

    const scale = w / 136;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const toPt = (wx, wz) => [cx + (wx - this.player.x) * scale, cy + (wz - this.player.z) * scale];

    // Draw Buildings on Radar
    ctx.fillStyle = "rgba(100, 116, 139, 0.38)";
    for (const c of this.sector.colliders) {
      if (c.kind !== "building" && c.kind !== "container") continue;
      const [x1, y1] = toPt(c.minX, c.minZ);
      const [x2, y2] = toPt(c.maxX, c.maxZ);
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    }

    // Draw Enemies (all visible when UAV active, otherwise nearby/firing)
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (this.uavTimer <= 0 && e.muzzleTimer <= 0 && !e.damaged && Math.hypot(e.x - this.player.x, e.z - this.player.z) > 36) continue;
      const [ex, ey] = toPt(e.x, e.z);
      ctx.fillStyle = e.def.isSniper ? "#fbbf24" : e.def.isHeavy ? "#f97316" : "#ef4444";
      ctx.beginPath();
      ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player FOV Cone + Arrow at center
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
