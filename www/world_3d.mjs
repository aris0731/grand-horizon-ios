// Grand Horizon: Azure Awakening — Commercial AAA 3D Engine (Three.js r187)
// Powered by threejs-aaa-graphics-builder & threejs-aaa-vfx-builder:
// - RoomEnvironment PBR IBL + 4x MSAA HalfFloat EffectComposer + Selective HDR Bloom + Optical ImpactPostPass
// - Dual-Style GLSL Ocean & Sky (Anime Cel-Shaded <-> Realistic Modern Naval) + 3 Dynamic Weathers (Clear / Sunset / Storm)
// - Extruded Curved Warships, Articulated Deck Captains, 3 Distinct 3D Bosses (Kraken / Dreadnought Carrier / Azure Leviathan) with Phase 2 Enrage
// - Zero-Allocation GPU Instanced Particle Pools, Fractal Lightning, Cresting Flame Wave, Storm Rain, 12-Stage Campaign & LAN PvP!
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createDualStyleOcean, createDualStyleSkyDome, createStylizedClouds } from "./ocean_shader.mjs";
import {
  buildHeroShip3D,
  buildKrakenBoss3D,
  buildDreadnoughtBoss3D,
  buildLeviathanBoss3D,
  buildTropicalIsland3D,
  buildMysteryItemBox3D,
  buildBoostRing3D,
  tryLoadGlbShip,
} from "./model_loader.mjs";
import { HorizonVfxSystem, createImpactPostPass } from "./vfx_system.mjs";
import { computeDamage } from "./horizon_sim.mjs";

const WORLD_R = 400;
const WEATHER_MAP = { clear: 0, sunset: 1, storm: 2 };

export class GrandHorizon3D {
  constructor({ canvas, radarCanvas, data, audio, onHud, onFeed, onUltimateCutIn, onMatchEnd, onNearPort, onDamagePopup, onPauseToggle }) {
    this.canvas = canvas;
    this.radarCanvas = radarCanvas;
    this.data = data;
    this.audio = audio;
    this.onHud = onHud;
    this.onFeed = onFeed;
    this.onUltimateCutIn = onUltimateCutIn;
    this.onMatchEnd = onMatchEnd;
    this.onNearPort = onNearPort;
    this.onDamagePopup = onDamagePopup;
    this.onPauseToggle = onPauseToggle;

    this.mode = "showcase"; // showcase | campaign | open_sea | party_arena | fleet_clash
    this.activeStage = null;
    this.visualStyle = "anime"; // anime | realistic
    this.styleBlend = 0.0;
    this.targetStyleBlend = 0.0;
    this.weather = "clear"; // clear | sunset | storm
    this.weatherBlend = 0.0;
    this.targetWeatherBlend = 0.0;
    this.paused = false;

    this.hitStopTimer = 0;
    this.camShake = 0;
    this.camYaw = 0;
    this.camPitch = 0.46;
    this.camDist = 68;
    this.tacticalCam = false;
    this._lookTarget = new THREE.Vector3();
    this.keys = new Set();
    this.touchSteer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this._wakeAccum = 0;
    this._stormFlash = 0;
    this._stormNextFlash = 5;
    this._tmpVec = new THREE.Vector3();

    this.ws = null;
    this._wsAccum = 0;

    this._initScene();
    this._initInput();
    this._clearWorld();
  }

  _initScene() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.5, 2200);
    this._applyResponsiveCameraProjection(window.innerWidth, window.innerHeight);

    // RoomEnvironment PBR IBL balanced so whites/sails stay crisp and never overexpose!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.45;
    pmrem.dispose();

    Object.assign(window, { renderer: this.renderer, scene: this.scene, grandHorizonEngine: this });

    // 4x MSAA HalfFloat EffectComposer reserved strictly for optical ImpactPostPass (shockwave / 2-frame impact)
    // Normal frames render directly via native WebGL2 MSAA for razor-sharp 2x DPR clarity with zero bloom haze!
    const rt = new THREE.WebGLRenderTarget(
      Math.round(window.innerWidth * dpr),
      Math.round(window.innerHeight * dpr),
      { type: THREE.HalfFloatType, samples: 4 }
    );
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.14, 0.12, 2.4);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    this.impactPass = createImpactPostPass();
    this.composer.addPass(this.impactPass);

    // Sky Dome + Crisp Balanced Lighting (no sail overexposure!) + GLSL Ocean + Clouds
    this.sky = createDualStyleSkyDome();
    this.scene.add(this.sky.dome);

    this.hemi = new THREE.HemisphereLight(0xdbeafe, 0x0c4a6e, 0.88);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff7ed, 1.85);
    this.sun.position.set(120, 175, -140);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0005;
    const sc = this.sun.shadow.camera;
    sc.near = 20; sc.far = 520; sc.left = -160; sc.right = 160; sc.top = 160; sc.bottom = -160;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.ocean = createDualStyleOcean();
    this.scene.add(this.ocean.mesh);

    this.cloudGroup = new THREE.Group();
    this.scene.add(this.cloudGroup);
    this.clouds = createStylizedClouds(this.cloudGroup);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // Studio AAA Instanced VFX System
    this.vfxSys = new HorizonVfxSystem(this.scene, this.impactPass);

    this.timer = new THREE.Timer();
    this.timer.connect(document);
    this.elapsed = 0;

    const handleResize = () => {
      const vv = window.visualViewport;
      const w = Math.round(vv ? vv.width : window.innerWidth);
      const h = Math.round(vv ? vv.height : window.innerHeight);
      if (w < 10 || h < 10) return;
      const newDpr = Math.min(window.devicePixelRatio || 1, 2);
      this._applyResponsiveCameraProjection(w, h);
      this.renderer.setPixelRatio(newDpr);
      this.renderer.setSize(w, h, false);
      this.composer.setPixelRatio(newDpr);
      this.composer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", () => setTimeout(handleResize, 160));
    window.visualViewport?.addEventListener("resize", handleResize);

    this.renderer.setAnimationLoop(() => this._tick());
  }

  _applyResponsiveCameraProjection(w, h) {
    const aspect = w / Math.max(1, h);
    // Wide naval battlefield FOV: 64° in landscape, auto-expanded up to 78° in narrow portrait so sides stay visible!
    const fov = aspect < 1 ? Math.min(78, 64 + (1 - aspect) * 28) : 64;
    this.camera.fov = fov;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  toggleTacticalCam() {
    this.tacticalCam = !this.tacticalCam;
    this.onFeed?.(this.tacticalCam ? "🔭 切換為【高空戰術廣角視角】" : "🎥 切換為【寬廣追蹤主視角】");
    return this.tacticalCam;
  }

  _initInput() {
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.code);
      if (e.code === "Escape") { this.onPauseToggle?.(); return; }
      if (this.paused) return;
      if (e.code === "KeyV") { this.toggleVisualStyle(); return; }
      if (this.mode === "showcase" || !this.player || !this.player.alive) return;
      if (e.code === "KeyW" || e.code === "ArrowUp") this.adjustThrottle(0.5);
      else if (e.code === "KeyS" || e.code === "ArrowDown") this.adjustThrottle(-0.5);
      else if (e.code === "Space") { e.preventDefault(); this.fireCannon(); }
      else if (e.code === "KeyQ") this.fireMissiles();
      else if (e.code === "KeyE") this.triggerDashOrEcm();
      else if (e.code === "KeyU") this.triggerUltimate();
      else if (e.code === "Tab") { e.preventDefault(); this.cycleTarget(); }
      else if (e.code === "KeyC") this.tacticalCam = !this.tacticalCam;
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));

    let dragging = false, moved = false, lx = 0, ly = 0;
    this.canvas.addEventListener("mousedown", (e) => { dragging = true; moved = false; lx = e.clientX; ly = e.clientY; });
    window.addEventListener("mousemove", (e) => {
      if (!dragging || this.paused) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      if (Math.hypot(dx, dy) > 4) moved = true;
      this.camYaw -= dx * 0.006;
      this.camPitch = Math.max(0.16, Math.min(1.12, this.camPitch + dy * 0.004));
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener("mouseup", (e) => {
      if (dragging && !moved && e.button === 0 && this.mode !== "showcase" && !this.paused) this.fireCannon();
      dragging = false;
    });
    this.canvas.addEventListener("wheel", (e) => { this.camDist = Math.max(28, Math.min(160, this.camDist + e.deltaY * 0.06)); }, { passive: true });
    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    // Native iOS / Mobile Touch Camera Orbit (1-finger drag) + Pinch-to-Zoom (2-finger)
    let touchActive = false, touchMoved = false, tx = 0, ty = 0, pinchDist = 0;
    this.canvas.addEventListener("touchstart", (e) => {
      if (this.paused) return;
      if (e.touches.length === 1) {
        touchActive = true; touchMoved = false;
        tx = e.touches[0].clientX; ty = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        touchActive = false;
        pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      }
    }, { passive: true });
    this.canvas.addEventListener("touchmove", (e) => {
      if (this.paused) return;
      if (e.touches.length === 1 && touchActive) {
        const dx = e.touches[0].clientX - tx, dy = e.touches[0].clientY - ty;
        if (Math.hypot(dx, dy) > 4) touchMoved = true;
        this.camYaw -= dx * 0.007;
        this.camPitch = Math.max(0.20, Math.min(1.18, this.camPitch + dy * 0.005));
        tx = e.touches[0].clientX; ty = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (pinchDist > 0) this.camDist = Math.max(28, Math.min(160, this.camDist - (d - pinchDist) * 0.14));
        pinchDist = d;
      }
    }, { passive: true });
    this.canvas.addEventListener("touchend", () => {
      if (touchActive && !touchMoved && this.mode !== "showcase" && !this.paused) this.fireCannon();
      touchActive = false;
      pinchDist = 0;
    }, { passive: true });
  }

  setPaused(flag) { this.paused = !!flag; }
  setReducedMotion(flag) { this.vfxSys.reducedMotion = !!flag; }

  setVisualStyle(style) {
    this.visualStyle = style === "realistic" ? "realistic" : "anime";
    this.targetStyleBlend = this.visualStyle === "realistic" ? 1.0 : 0.0;
    const isReal = this.visualStyle === "realistic";
    this.bloomPass.strength = isReal ? 0.12 : 0.16;
    this.scene.environmentIntensity = isReal ? 0.62 : 0.45;
    for (const s of this.ships) s.rig.setStyleMode?.(isReal);
    if (this.showcaseRig) this.showcaseRig.setStyleMode?.(isReal);
    this.onFeed?.(isReal ? "🎬 切換視覺風格：【現代寫實海戰 Realistic】" : "✨ 切換視覺風格：【動漫賽璐璐 Anime Cel-Shaded】");
  }

  toggleVisualStyle() {
    this.setVisualStyle(this.visualStyle === "anime" ? "realistic" : "anime");
    return this.visualStyle;
  }

  setWeather(weather) {
    this.weather = WEATHER_MAP[weather] != null ? weather : "clear";
    this.targetWeatherBlend = WEATHER_MAP[this.weather];
  }

  getDiagnostics() {
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      mode: this.mode,
      visualStyle: this.visualStyle,
      weather: this.weather,
      shipsAlive: this.ships.filter((s) => s.alive).length,
    };
  }

  _clearWorld() {
    while (this.worldGroup.children.length > 0) this.worldGroup.remove(this.worldGroup.children[0]);
    this.vfxSys?.clear();
    this.ships = [];
    this.islands = [];
    this.itemBoxes = [];
    this.boostRings = [];
    this.projectiles = [];
    this.zones = [];
    this.player = null;
    this.lockedId = null;
    this.showcaseRig = null;
    this.activeStage = null;
    this.arenaTimer = 180;
    this.stormRadius = WORLD_R;
    this.stormMesh = null;
    this.scores = { ally: 0, enemy: 0 };
    this.combo = 0;
    this.comboTimer = 0;
    this.matchStats = { kills: 0, damage: 0, goldCollected: 0, bossesSlain: [], maxCombo: 0 };
    this.matchEnded = false;
  }

  async showHeroShowcase(heroStats) {
    this.disconnectLan();
    this.mode = "showcase";
    this.paused = false;
    this._clearWorld();
    const rig = buildHeroShip3D(heroStats.hero, "player");
    rig.setStyleMode(this.visualStyle === "realistic");
    this.worldGroup.add(rig.root);
    this.showcaseRig = rig;

    const glb = await tryLoadGlbShip(heroStats.hero.glbPath, 20);
    if (glb && this.mode === "showcase") {
      rig.root.clear();
      rig.root.add(glb.scene.clone());
    }

    for (const p of this.data.ports) {
      const isl = buildTropicalIsland3D(24, 24, p.color);
      isl.position.set(p.x * 0.65, 0, p.z * 0.65);
      this.worldGroup.add(isl);
      this.islands.push({ x: p.x * 0.65, z: p.z * 0.65, r: 26, port: null, mesh: isl });
    }
  }

  startMode({ mode, heroStats, bossId = null, stage = null, lanRoom = null, playerName = "船長", weather = null }) {
    this.mode = mode;
    this.paused = false;
    this._clearWorld();
    this.activeStage = stage;
    this.camYaw = 0;
    this.camPitch = 0.46;
    this.camDist = 68;

    if (stage?.weather) this.setWeather(stage.weather);
    else if (weather) this.setWeather(weather);

    // 1. Islands & Ports
    if (mode === "open_sea") {
      for (const p of this.data.ports) {
        const isl = buildTropicalIsland3D(28, 28, p.color);
        isl.position.set(p.x, 0, p.z);
        this.worldGroup.add(isl);
        this.islands.push({ x: p.x, z: p.z, r: 32, port: p, mesh: isl });
      }
      this.audio.setTheme(bossId ? "boss" : "adventure");
    } else {
      for (const [x, z, r, h] of [[-125, -110, 22, 24], [128, 108, 24, 26], [-132, 126, 19, 19], [122, -122, 20, 22]]) {
        const isl = buildTropicalIsland3D(r, h, null);
        isl.position.set(x, 0, z);
        this.worldGroup.add(isl);
        this.islands.push({ x, z, r: r + 4, port: null, mesh: isl });
      }
      if (mode === "campaign") this.audio.setTheme(stage?.bossId ? "boss" : "adventure");
      else this.audio.setTheme(mode === "party_arena" ? "arena" : "boss");
    }

    // 2. Mystery "?" Item Boxes & Sea Current Boost Rings!
    const boxCount = mode === "party_arena" ? 14 : 9;
    for (let i = 0; i < boxCount; i++) this._spawnItemBox(i);
    for (const [bx, bz, rot] of [[-65, 65, 0.7], [75, -55, -0.6], [0, -90, 0], [0, 95, 0]]) {
      const ring = buildBoostRing3D();
      ring.position.set(bx, 5.5, bz);
      ring.rotation.y = rot;
      this.worldGroup.add(ring);
      this.boostRings.push({ x: bx, z: bz, mesh: ring, cd: 0 });
    }

    // 3. Player Hero Ship
    this.player = this._spawnShip({
      id: "player",
      name: `${heroStats.hero.name}・${heroStats.hero.shipName}`,
      team: "ally",
      isPlayer: true,
      heroDef: heroStats.hero,
      stats: heroStats,
      x: 0, z: mode === "open_sea" ? 130 : 155, heading: Math.PI,
    });

    // 4. Mode-Specific Enemies, Bosses, Capture Zones & Storm Ring
    const heroes = this.data.heroes;
    if (mode === "campaign" && stage) {
      const n = stage.enemies || 3;
      for (let i = 0; i < n; i++) {
        const h = heroes[(i + stage.act) % heroes.length];
        this._spawnShip({
          id: `camp_e_${i}`,
          name: `戰役敵艦・${h.shipName}`,
          team: "enemy",
          heroDef: h,
          stats: this._aiStats(h, stage.enemyScale || 0.85),
          x: (i - (n - 1) / 2) * 65,
          z: -85 - (i % 2) * 65,
          heading: 0,
        });
      }
      if (stage.bossId) {
        const bDef = this.data.bosses.find((b) => b.id === stage.bossId) || this.data.bosses[0];
        this._spawnBoss(bDef, 0, -210);
      }
    } else if (mode === "open_sea") {
      for (let i = 0; i < 4; i++) {
        const h = heroes[(i + 1) % heroes.length];
        this._spawnShip({
          id: `pirate_${i}`, name: `海盜懸賞艦・${h.shipName}`, team: "enemy",
          heroDef: h, stats: this._aiStats(h, 0.78),
          x: (i - 1.5) * 90, z: -70 - (i % 2) * 80, heading: 0,
        });
      }
      const bDef = this.data.bosses.find((b) => b.id === bossId) || this.data.bosses[0];
      this._spawnBoss(bDef, 0, -210);
    } else if (mode === "party_arena") {
      this.stormRadius = 320;
      const stormMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.24, depthWrite: false });
      this.stormMesh = new THREE.Mesh(new THREE.CylinderGeometry(320, 320, 36, 48, 1, true), stormMat);
      this.stormMesh.position.y = 18;
      this.worldGroup.add(this.stormMesh);

      if (!lanRoom) {
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          const h = heroes[i % heroes.length];
          this._spawnShip({
            id: `rival_${i}`, name: `亂鬥勁敵 #${i + 1} (${h.name})`, team: "enemy",
            heroDef: h, stats: this._aiStats(h, 0.85),
            x: Math.cos(ang) * 165, z: Math.sin(ang) * 165, heading: -ang,
          });
        }
      } else {
        this.connectLan(lanRoom, playerName, heroStats.hero.id);
      }
    } else if (mode === "fleet_clash") {
      for (const [lbl, zx, zz] of [["A", -115, 0], ["B", 0, 0], ["C", 115, 0]]) {
        const mat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.62, depthWrite: false });
        const ring = new THREE.Mesh(new THREE.RingGeometry(34, 38, 36), mat);
        ring.rotation.x = -Math.PI / 2; ring.position.set(zx, 0.4, zz);
        this.worldGroup.add(ring);
        this.zones.push({ label: lbl, x: zx, z: zz, r: 38, owner: "neutral", progress: 0, mat });
      }
      for (let i = 0; i < 2; i++) {
        const h = heroes[(i + 1) % heroes.length];
        this._spawnShip({
          id: `ally_${i}`, name: `友軍艦長・${h.name}`, team: "ally",
          heroDef: h, stats: this._aiStats(h, 0.95),
          x: (i === 0 ? -75 : 75), z: 165, heading: Math.PI,
        });
      }
      for (let i = 0; i < 3; i++) {
        const h = heroes[i % heroes.length];
        this._spawnShip({
          id: `fleet_e_${i}`, name: `敵艦隊・${h.shipName}`, team: "enemy",
          heroDef: h, stats: this._aiStats(h, 1.0),
          x: (i - 1) * 85, z: -165, heading: 0,
        });
      }
    }

    this.cycleTarget();
  }

  _aiStats(hero, scale = 1.0) {
    return {
      hero,
      maxHp: Math.round(hero.maxHp * scale),
      armor: hero.armor,
      speed: hero.speed * 0.86,
      turnRate: hero.turnRate,
      cannonDmg: Math.round(hero.cannonDmg * scale * 0.72),
      cannonCd: hero.cannonCd * 1.35,
      vlsDmg: Math.round(hero.vlsDmg * scale * 0.7),
      vlsCd: hero.vlsCd * 1.35,
      ciwsChance: hero.ciwsChance * 0.85,
      startShield: 0, ultMult: 1, ultGainMult: 1, goldMult: 1,
    };
  }

  _spawnShip({ id, name, team, isPlayer = false, isRemote = false, heroDef, stats, x, z, heading }) {
    const rig = buildHeroShip3D(heroDef, isPlayer ? "player" : team);
    rig.setStyleMode(this.visualStyle === "realistic");
    rig.root.position.set(x, 0, z);
    rig.root.rotation.y = heading;
    this.worldGroup.add(rig.root);

    const ship = {
      id, name, team, isPlayer, isRemote, isBoss: false, bossKind: null, enraged: false, heroDef, stats, rig,
      x, z, heading, throttle: isPlayer ? 0.5 : 0.7, speed: 0, recoil: 0,
      radius: 8.6, knockVx: 0, knockVz: 0, hitRoll: 0, collisionCd: 0,
      hp: stats.maxHp, maxHp: stats.maxHp, shield: stats.startShield || 0,
      ultGauge: isPlayer ? 45 : 0,
      alive: true,
      cd: { cannon: 0, vls: 1, dash: 0 },
      buffs: { star: 0, turbo: 0, stunned: 0 },
      strafe: Math.random() < 0.5 ? 1 : -1,
    };
    this.ships.push(ship);
    return ship;
  }

  _spawnBoss(bossDef, x, z) {
    let rig;
    if (bossDef.kind === "kraken") rig = buildKrakenBoss3D();
    else if (bossDef.kind === "carrier") rig = buildDreadnoughtBoss3D();
    else rig = buildLeviathanBoss3D();
    rig.setStyleMode?.(this.visualStyle === "realistic");
    rig.root.position.set(x, 0, z);
    this.worldGroup.add(rig.root);

    const boss = {
      id: bossDef.id, name: bossDef.name, team: "enemy", isPlayer: false, isRemote: false,
      isBoss: true, bossKind: bossDef.kind, enraged: false, bossDef,
      heroDef: this.data.heroes[0],
      stats: {
        maxHp: bossDef.maxHp, armor: bossDef.armor,
        speed: bossDef.kind === "leviathan" ? 21 : bossDef.kind === "carrier" ? 14 : 16,
        turnRate: bossDef.kind === "leviathan" ? 0.85 : 0.55,
        cannonDmg: 135, cannonCd: 2.1, vlsDmg: 150, vlsCd: 5.2, ciwsChance: 0.35,
      },
      rig, x, z, heading: 0, throttle: 0.65, speed: 12, recoil: 0,
      radius: 17.5, knockVx: 0, knockVz: 0, hitRoll: 0, collisionCd: 0,
      hp: bossDef.maxHp, maxHp: bossDef.maxHp, shield: 0, ultGauge: 0, alive: true,
      cd: { cannon: 1.5, vls: 3.0, dash: 0 },
      buffs: { star: 0, turbo: 0, stunned: 0 },
      strafe: 1,
    };
    this.ships.push(boss);
    this.audio.bossRoar();
    this.onFeed?.(`🌊 傳說巨型 Boss 現身：${bossDef.name}！`);
  }

  _spawnItemBox(idx) {
    const ang = (idx / 12) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 55 + Math.random() * 170;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    const { group, box } = buildMysteryItemBox3D();
    group.position.set(x, 2.4, z);
    this.worldGroup.add(group);
    this.itemBoxes.push({ x, z, group, box, active: true, respawn: 0 });
  }

  connectLan(room, name, heroId) {
    this.disconnectLan();
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${proto}//${location.host}/ws`);
    this.ws = ws;
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "join", room, name, heroId }));
      this.onFeed?.(`🌐 已連入區域網房間 [${room}]！開另一個分頁輸入相同房號即可真人對戰`);
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === "joined") msg.peers.forEach((p) => this._spawnPeer(p));
        else if (msg.type === "peer_joined") { this._spawnPeer(msg); this.onFeed?.(`🌐 真人對手「${msg.name}」加入海域！`); }
        else if (msg.type === "state" && msg.senderId) {
          const p = this.ships.find((s) => s.id === `lan_${msg.senderId}`);
          if (p) { p.x = msg.x; p.z = msg.z; p.heading = msg.heading; p.hp = msg.hp; }
        } else if (msg.type === "fire" && msg.senderId) {
          const p = this.ships.find((s) => s.id === `lan_${msg.senderId}`);
          if (p && p.alive && this.player?.alive) this._fireVolley(p, msg.kind, this.player);
        }
      } catch {}
    };
  }

  disconnectLan() { if (this.ws) { try { this.ws.close(); } catch {} this.ws = null; } }

  _spawnPeer(p) {
    if (this.ships.some((s) => s.id === `lan_${p.id}`)) return;
    const h = this.data.heroes.find((x) => x.id === p.heroId) || this.data.heroes[0];
    this._spawnShip({ id: `lan_${p.id}`, name: `🌐 ${p.name}`, team: "enemy", isRemote: true, heroDef: h, stats: this._aiStats(h, 1.0), x: 0, z: -150, heading: 0 });
  }

  adjustThrottle(delta) {
    if (!this.player) return;
    this.player.throttle = Math.max(-0.5, Math.min(1.0, Math.round((this.player.throttle + delta) * 2) / 2));
  }

  cycleTarget() {
    const enemies = this.ships.filter((s) => s.alive && s.team === "enemy");
    if (enemies.length === 0) { this.lockedId = null; return; }
    const idx = enemies.findIndex((e) => e.id === this.lockedId);
    this.lockedId = enemies[(idx + 1) % enemies.length].id;
  }

  getLockedTarget() {
    let t = this.ships.find((s) => s.id === this.lockedId && s.alive);
    if (!t) {
      t = this.ships.find((s) => s.team === "enemy" && s.alive) || null;
      this.lockedId = t ? t.id : null;
    }
    return t;
  }

  fireCannon() {
    if (!this.player?.alive || this.player.cd.cannon > 0) return;
    const t = this.getLockedTarget();
    if (!t) return;
    this._fireVolley(this.player, "cannon", t);
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ type: "fire", kind: "cannon" }));
  }

  fireMissiles() {
    if (!this.player?.alive || this.player.cd.vls > 0) return;
    const t = this.getLockedTarget();
    if (!t) return;
    this._fireVolley(this.player, "vls", t);
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ type: "fire", kind: "vls" }));
  }

  triggerDashOrEcm() {
    if (!this.player?.alive || this.player.cd.dash > 0) return;
    this.player.cd.dash = 7.0;
    this.player.buffs.turbo = Math.max(this.player.buffs.turbo, 3.0);
    this.player.shield = Math.min(800, this.player.shield + 180);
    this.audio.boostRing();
    this.vfxSys.triggerExplosion(this.player.x, 3, this.player.z, { scale: 1.1, color: 0x38bdf8, shockwave: true });
    let deflected = 0;
    for (const p of this.projectiles) {
      if (p.kind === "vls" && p.targetId === this.player.id) { p.targetId = null; p.vx += 45; deflected++; }
    }
    this.onFeed?.(`💨 渦輪閃避＋ECM 干擾護盾！${deflected ? `偏轉 ${deflected} 枚飛彈！` : ""}`);
  }

  triggerUltimate() {
    if (!this.player?.alive || this.player.ultGauge < 100) return;
    const h = this.player.heroDef;
    this.player.ultGauge = 0;
    this.hitStopTimer = 0.45;
    this.camShake = 2.8;
    this.audio.ultimate();
    this.onUltimateCutIn?.(h);

    const ultMult = this.player.stats.ultMult || 1;
    const enemies = this.ships.filter((s) => s.alive && s.team === "enemy");
    this.vfxSys.triggerImpactFrame(new THREE.Vector3(this.player.x, 5, this.player.z), h.accentColor, 0.14);

    if (h.id === "luya_redsail") {
      this.vfxSys.spawnFlameWaveSlash(this.player.x, this.player.z, this.player.heading);
      for (const e of enemies) {
        if (Math.hypot(e.x - this.player.x, e.z - this.player.z) < 265) {
          this._hitShip(e, 480 * ultMult, 0.35, "player");
        }
      }
    } else if (h.id === "sota_thunder") {
      this.audio.thunder();
      for (const e of enemies) {
        this.vfxSys.spawnFractalLightning(e.x, e.z);
        e.buffs.stunned = 5.0;
        this._hitShip(e, 440 * ultMult, 0.5, "player");
      }
    } else {
      this.player.buffs.star = 8.0;
      this.player.buffs.turbo = 8.0;
      this.player.cd.cannon = 0;
      this.player.cd.vls = 0;
      for (const e of enemies.slice(0, 4)) this._fireVolley(this.player, "vls", e, true);
    }
  }

  _fireVolley(attacker, kind, target, free = false) {
    const starBoost = attacker.buffs.star > 0 ? 0.35 : 1.0;
    const turboBoost = attacker.buffs.turbo > 0 ? 0.55 : 1.0;
    const rageBoost = attacker.enraged ? 0.68 : 1.0;

    if (kind === "cannon") {
      if (!free) attacker.cd.cannon = attacker.stats.cannonCd * starBoost * turboBoost * rageBoost;
      attacker.recoil = 1.0;
      if (attacker.isPlayer) this.audio.cannon();
      const dx = target.x - attacker.x + (Math.random() - 0.5) * 4;
      const dz = target.z - attacker.z + (Math.random() - 0.5) * 4;
      const dist = Math.max(1, Math.hypot(dx, dz));
      const vx = (dx / dist) * 160, vz = (dz / dist) * 160;
      const color = attacker.buffs.star > 0 ? 0xfde047 : attacker.team === "ally" ? 0x38bdf8 : 0xf43f5e;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 8, 8),
        new THREE.MeshBasicMaterial({ color })
      );
      mesh.position.set(attacker.x, 3.8, attacker.z);
      this.worldGroup.add(mesh);
      this.vfxSys.emitMuzzleFlash(attacker.x, 3.8, attacker.z, vx, vz, color);
      this.projectiles.push({
        alive: true, kind: "shell", team: attacker.team, ownerId: attacker.id,
        x: attacker.x, y: 3.8, z: attacker.z, vx, vy: 7.5, vz,
        damage: attacker.stats.cannonDmg, ttl: 4.0, mesh,
      });
    } else if (kind === "vls") {
      if (!free) attacker.cd.vls = attacker.stats.vlsCd * starBoost * rageBoost;
      if (attacker.isPlayer) this.audio.missile();
      const count = attacker.enraged ? 5 : 3;
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.55, 2.8, 6),
          new THREE.MeshBasicMaterial({ color: attacker.team === "ally" ? 0xf97316 : 0xef4444 })
        );
        mesh.rotation.x = Math.PI / 2;
        mesh.position.set(attacker.x + (i - 1) * 2, 4.0, attacker.z);
        this.worldGroup.add(mesh);
        this.projectiles.push({
          alive: true, kind: "vls", team: attacker.team, ownerId: attacker.id, targetId: target.id,
          x: attacker.x + (i - 1) * 2, y: 4.0, z: attacker.z,
          vx: (Math.random() - 0.5) * 9, vy: 28, vz: (Math.random() - 0.5) * 9,
          age: 0, speed: 84, damage: attacker.stats.vlsDmg, ciwsChecked: false, ttl: 8.5, mesh,
        });
      }
    }
  }

  _hitShip(target, baseDmg, pierce, ownerId) {
    if (!target.alive) return;
    if (target.buffs.star > 0) return;
    const dmg = computeDamage(baseDmg, target.stats.armor, pierce, 1.0);
    let rem = dmg;
    if (target.shield > 0) {
      const abs = Math.min(target.shield, rem);
      target.shield -= abs;
      rem -= abs;
    }
    target.hp = Math.max(0, target.hp - rem);
    this.vfxSys.triggerExplosion(
      target.x + (Math.random() - 0.5) * 5,
      3.5,
      target.z + (Math.random() - 0.5) * 5,
      { scale: dmg >= 250 ? 1.5 : 0.9, color: 0xf97316, shockwave: dmg >= 250 }
    );

    // Boss Phase 2 Enrage at 50% HP!
    if (target.isBoss && !target.enraged && target.hp > 0 && target.hp <= target.maxHp * 0.5) {
      target.enraged = true;
      this.audio.bossRoar();
      this.camShake = 2.4;
      this.vfxSys.triggerImpactFrame(new THREE.Vector3(target.x, 8, target.z), 0xef4444, 0.14);
      this.vfxSys.triggerExplosion(target.x, 6, target.z, { scale: 2.2, color: 0xef4444, shockwave: true });
      this.onFeed?.(`🔥 警告！【${target.name}】進入二階段狂暴模式！攻速大幅提升！`);
    }

    if (ownerId === "player") {
      this.matchStats.damage += dmg;
      this.combo += 1;
      this.comboTimer = 5.0;
      if (this.combo > this.matchStats.maxCombo) this.matchStats.maxCombo = this.combo;
      this.camShake = Math.min(1.6, this.camShake + 0.32);
      const gain = (this.player.heroDef.id === "luya_redsail" ? 11.5 : 9.0) * (this.player.stats.ultGainMult || 1);
      this.player.ultGauge = Math.min(100, this.player.ultGauge + gain);

      if (this.onDamagePopup) {
        this._tmpVec.set(target.x, 8.8, target.z).project(this.camera);
        if (this._tmpVec.z < 1) {
          this.onDamagePopup({
            x: (this._tmpVec.x * 0.5 + 0.5) * window.innerWidth,
            y: (-this._tmpVec.y * 0.5 + 0.5) * window.innerHeight,
            dmg,
            isBig: dmg >= 250,
          });
        }
      }
    }

    if (target.hp <= 0 && target.alive) {
      target.alive = false;
      target.rig.root.visible = false;
      this.audio.boom();
      this.camShake = Math.min(2.8, this.camShake + (target.isBoss ? 2.2 : 1.2));
      this.vfxSys.triggerExplosion(target.x, 4.5, target.z, {
        scale: target.isBoss ? 2.6 : 1.5,
        color: 0xef4444,
        shockwave: true,
      });
      if (target.isBoss) {
        this.vfxSys.triggerImpactFrame(new THREE.Vector3(target.x, 6, target.z), 0xfde047, 0.16);
      }
      if (ownerId === "player") {
        this.matchStats.kills += 1;
        this.matchStats.goldCollected += target.isBoss ? (target.bossDef?.rewardGold || 950) : 140;
        if (target.isBoss) this.matchStats.bossesSlain.push(target.id);
      }
      this.onFeed?.(`💥 擊破：${target.name}！`);
      if (target.id === this.lockedId) this.cycleTarget();
    }
  }

  _applyMysteryBox(ship) {
    const pool = this.data.itemBoxPool;
    const item = pool[Math.floor(Math.random() * pool.length)];
    if (ship.isPlayer) {
      this.audio.itemBox();
      this.onFeed?.(`🎁 獲得「？」神秘道具：${item.icon} ${item.name} — ${item.desc}`);
      if (ship.heroDef.id === "marco_star") {
        ship.hp = Math.min(ship.maxHp, ship.hp + Math.round(ship.maxHp * 0.12));
        this.matchStats.goldCollected += 80;
      }
    }
    this.vfxSys.triggerExplosion(ship.x, 3.5, ship.z, { scale: 1.0, color: item.color, shockwave: false });
    if (item.id === "rainbow_star") { ship.buffs.star = 5.5; ship.buffs.turbo = 5.5; }
    else if (item.id === "triple_homing") { const t = this.getLockedTarget(); if (t) this._fireVolley(ship, "vls", t, true); }
    else if (item.id === "turbo_current") { ship.buffs.turbo = 6.0; }
    else if (item.id === "aegis_bubble") { ship.shield += 420; }
    else if (item.id === "thunder_cloud") {
      this.audio.thunder();
      for (const e of this.ships) {
        if (e.alive && e.team !== ship.team) {
          this.vfxSys.spawnFractalLightning(e.x, e.z);
          this._hitShip(e, 220, 0.3, ship.id);
        }
      }
    } else if (item.id === "repair_feast") {
      ship.hp = Math.min(ship.maxHp, ship.hp + Math.round(ship.maxHp * 0.35));
      if (ship.isPlayer) ship.ultGauge = Math.min(100, ship.ultGauge + 35);
    }
  }

  _tick() {
    this.timer.update();
    const rawDt = Math.min(Math.max(this.timer.getDelta(), 0), 0.1);
    if (this.paused) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Smooth visual style & weather transitions
    this.styleBlend += (this.targetStyleBlend - this.styleBlend) * Math.min(1, rawDt * 4.5);
    this.weatherBlend += (this.targetWeatherBlend - this.weatherBlend) * Math.min(1, rawDt * 2.2);

    const wSunset = Math.max(0, 1 - Math.abs(this.weatherBlend - 1));
    const wStorm = Math.max(0, this.weatherBlend - 1);

    this.ocean.uniforms.uStyle.value = this.styleBlend;
    this.ocean.uniforms.uWeather.value = this.weatherBlend;
    this.ocean.uniforms.uWaveAmp.value = 1.0 + wStorm * 0.65;
    this.sky.uniforms.uStyle.value = this.styleBlend;
    this.sky.uniforms.uWeather.value = this.weatherBlend;
    this.cloudGroup.visible = this.styleBlend < 0.85;

    // Update lighting colors for Sunset / Storm moods (balanced to prevent sail washout!)
    if (wStorm > 0.2) {
      this.sun.intensity = 1.85 - wStorm * 0.85;
      this.hemi.intensity = 0.88 - wStorm * 0.30;
      this._stormNextFlash -= rawDt;
      if (this._stormNextFlash <= 0) {
        this._stormFlash = 1.0;
        this._stormNextFlash = 4 + Math.random() * 6;
      }
      this._stormFlash = Math.max(0, this._stormFlash - rawDt * 5.0);
      this.sky.uniforms.uFlash.value = this._stormFlash;
    } else {
      this.sun.intensity = 1.85;
      this.hemi.intensity = 0.88;
      this.sky.uniforms.uFlash.value = 0;
    }
    this.sun.color.setRGB(1.0, 0.96 - wSunset * 0.34, 0.92 - wSunset * 0.56);

    let dt = rawDt;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
      dt = rawDt * 0.14;
    }

    this.elapsed += dt;
    this.ocean.uniforms.uTime.value = this.elapsed;
    this.camShake = Math.max(0, this.camShake - rawDt * 5.5);

    for (const c of this.clouds) {
      c.group.position.x += c.speed * (1 + wStorm * 1.5) * dt;
      if (c.group.position.x > 520) c.group.position.x = -520;
    }
    for (const isl of this.islands) {
      if (isl.mesh?.userData?.beaconBeam) isl.mesh.userData.beaconBeam.rotation.y += dt * 0.85;
    }

    let anchorPos = this._tmpVec.set(0, 0, 0);
    if (this.mode === "showcase") {
      if (this.showcaseRig) {
        this.showcaseRig.root.position.y = Math.sin(this.elapsed * 1.8) * 0.45;
        this.showcaseRig.root.rotation.z = Math.sin(this.elapsed * 1.3) * 0.04;
        if (this.showcaseRig.radarPivot) this.showcaseRig.radarPivot.rotation.y += dt * 2.2;
        if (this.showcaseRig.captainGroup) {
          this.showcaseRig.captainGroup.position.y = 2.68 + Math.sin(this.elapsed * 3.5) * 0.10;
        }
        if (this.showcaseRig.capePivot) {
          this.showcaseRig.capePivot.rotation.x = 0.25 + Math.sin(this.elapsed * 5.2) * 0.14;
        }
      }
      const ang = this.elapsed * 0.24 + this.camYaw;
      this.camera.position.set(Math.sin(ang) * 30 - 6, 11.5, Math.cos(ang) * 30);
      this.camera.lookAt(-6.5, 3.6, 1.5);
    } else {
      this._pollGamepad(dt);
      this._tickGameplay(dt);
      if (this.player) anchorPos.set(this.player.x, 0, this.player.z);
    }

    this.vfxSys.update(dt, this.elapsed, this.camera, anchorPos, wStorm);
    // Razor-sharp native WebGL2 MSAA rendering during normal play; engage Composer ONLY during optical ImpactPostPass!
    if (this.vfxSys.hasActiveOpticalEffect()) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  _tickGameplay(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
    }

    // Animate Mystery Boxes & Boost Rings
    for (const b of this.itemBoxes) {
      if (!b.active) {
        b.respawn -= dt;
        if (b.respawn <= 0) { b.active = true; b.group.visible = true; }
        continue;
      }
      b.box.rotation.y += dt * 1.8;
      b.box.rotation.x = Math.sin(this.elapsed * 2 + b.x) * 0.22;
      b.group.position.y = 2.6 + Math.sin(this.elapsed * 2.5 + b.z) * 0.7;
      if (this.player?.alive && Math.hypot(this.player.x - b.x, this.player.z - b.z) < 12.5) {
        b.active = false; b.group.visible = false; b.respawn = 16;
        this._applyMysteryBox(this.player);
      }
    }

    for (const r of this.boostRings) {
      r.cd = Math.max(0, r.cd - dt);
      r.mesh.rotation.z += dt * 1.4;
      if (r.cd <= 0 && this.player?.alive && Math.hypot(this.player.x - r.x, this.player.z - r.z) < 12.5) {
        r.cd = 6;
        this.player.buffs.turbo = Math.max(this.player.buffs.turbo, 4.0);
        this.audio.boostRing();
        this.vfxSys.triggerExplosion(r.x, 4, r.z, { scale: 1.2, color: 0x22d3ee, shockwave: true });
        this.onFeed?.("🌊 穿越加速海流環！進入高速衝刺 4 秒！");
      }
    }

    // Emit sea wake & bow spray at 16Hz
    this._wakeAccum += dt;
    const emitWake = this._wakeAccum >= 0.062;
    if (emitWake) this._wakeAccum = 0;

    let nearestPort = null;
    for (const s of this.ships) {
      if (!s.alive) continue;
      for (const k of Object.keys(s.cd)) s.cd[k] = Math.max(0, s.cd[k] - dt);
      for (const k of Object.keys(s.buffs)) s.buffs[k] = Math.max(0, s.buffs[k] - dt);
      s.recoil = Math.max(0, s.recoil - dt * 5.0);
      s.collisionCd = Math.max(0, s.collisionCd - dt);
      s.hitRoll *= Math.exp(-dt * 4.5);
      s.knockVx *= Math.exp(-dt * 3.8);
      s.knockVz *= Math.exp(-dt * 3.8);

      const stunMult = s.buffs.stunned > 0 ? 0.25 : 1.0;
      const turboMult = (s.buffs.star > 0 ? 1.85 : s.buffs.turbo > 0 ? 1.55 : 1.0) * stunMult;

      if (s.isPlayer) {
        let steer = this.touchSteer;
        if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) steer += 1;
        if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) steer -= 1;
        const targetSpd = s.throttle * s.stats.speed * turboMult;
        s.speed += (targetSpd - s.speed) * Math.min(1, dt * 3.0);
        s.heading += steer * s.stats.turnRate * dt;

        for (const isl of this.islands) {
          if (isl.port && Math.hypot(s.x - isl.x, s.z - isl.z) < isl.r + 36) nearestPort = isl.port;
        }
      } else if (!s.isRemote) {
        this._tickAi(s, dt, turboMult);
      }

      if (!s.isRemote) {
        const nx = s.x + (Math.sin(s.heading) * s.speed + s.knockVx) * dt;
        const nz = s.z + (Math.cos(s.heading) * s.speed + s.knockVz) * dt;
        let hitIsland = null;
        for (const isl of this.islands) {
          if (Math.hypot(nx - isl.x, nz - isl.z) < isl.r + 7) { hitIsland = isl; break; }
        }
        const outOfBounds = Math.abs(nx) > WORLD_R || Math.abs(nz) > WORLD_R;
        if (!hitIsland && !outOfBounds) {
          s.x = nx; s.z = nz;
        } else if (hitIsland) {
          // Physical pushback + water/rock scrape feedback on island collision!
          const dx = s.x - hitIsland.x, dz = s.z - hitIsland.z;
          const d = Math.max(0.1, Math.hypot(dx, dz));
          const ux = dx / d, uz = dz / d;
          s.x = hitIsland.x + ux * (hitIsland.r + 7.4);
          s.z = hitIsland.z + uz * (hitIsland.r + 7.4);
          s.knockVx = ux * 16;
          s.knockVz = uz * 16;
          s.speed *= 0.35;
          if (s.collisionCd <= 0) {
            s.collisionCd = 0.7;
            s.hitRoll = (Math.random() < 0.5 ? 1 : -1) * 0.24;
            this.vfxSys.emitHullCollision(s.x - ux * 4, 2.2, s.z - uz * 4, 0.7);
            if (s.isPlayer) {
              this.audio.crash();
              this.camShake = Math.max(this.camShake, 0.9);
              this.onFeed?.("🪨 艦體擦撞礁岸！已自動減速彈開！");
            }
          }
          if (!s.isPlayer) s.heading += 1.8 * dt;
        } else {
          s.x = Math.max(-WORLD_R, Math.min(WORLD_R, nx));
          s.z = Math.max(-WORLD_R, Math.min(WORLD_R, nz));
          if (!s.isPlayer) s.heading += 1.8 * dt;
        }
      }

      if (emitWake && !s.isBoss) {
        this.vfxSys.emitWakeSpray(s.x, s.z, s.heading, s.speed, s.buffs.turbo > 0 || s.buffs.star > 0);
      }

      const wy = Math.sin(s.x * 0.036 + this.elapsed * 1.45) * Math.cos(s.z * 0.028 + this.elapsed * 1.2) * 0.9;
      s.rig.root.position.set(s.x, wy * 0.55, s.z);
      s.rig.root.rotation.y = s.heading;

      if (s.bossKind === "kraken" && s.rig.tentacles) {
        for (const t of s.rig.tentacles) {
          t.pivot.rotation.z = Math.sin(this.elapsed * (s.enraged ? 5.2 : 3.2) + t.phase) * 0.44;
          t.pivot.rotation.x = Math.cos(this.elapsed * 2.5 + t.phase) * 0.25;
        }
      } else if (s.bossKind === "leviathan" && s.rig.segments) {
        for (const seg of s.rig.segments) {
          const ph = this.elapsed * (s.enraged ? 4.8 : 3.0) - seg.index * 0.65;
          seg.group.position.x = Math.sin(ph) * (seg.index * 0.65 + 1.2);
          seg.group.position.y = 5.5 + Math.cos(ph * 0.9) * 2.4;
        }
      } else if (s.bossKind === "carrier") {
        if (s.rig.radarPivot) s.rig.radarPivot.rotation.y += dt * 2.4;
      } else {
        s.rig.root.rotation.z = Math.sin(this.elapsed * 1.8 + s.x * 0.05) * 0.045 + s.hitRoll;
        if (s.rig.wakeRing) {
          const wakeScale = Math.min(1.35, Math.max(0.15, Math.abs(s.speed) / 26));
          s.rig.wakeRing.scale.set(1, 1, wakeScale);
        }
        if (s.rig.radarPivot) s.rig.radarPivot.rotation.y += dt * 2.5;
        if (s.rig.capePivot) s.rig.capePivot.rotation.x = 0.22 + Math.sin(this.elapsed * 6.0) * 0.14;
        if (s.rig.barrels) {
          for (const b of s.rig.barrels) b.position.z = 1.2 - s.recoil * 0.65;
        }
        if (s.rig.shieldSphere) {
          s.rig.shieldSphere.visible = s.shield > 0 || s.buffs.star > 0;
          s.rig.shieldSphere.rotation.y += dt * 0.9;
          if (s.buffs.star > 0) s.rig.shieldSphere.material.color.setHSL((this.elapsed * 2) % 1, 0.95, 0.6);
          else s.rig.shieldSphere.material.color.setHex(0x38bdf8);
        }
        if (s.rig.thrusterFlame) {
          const sc = Math.max(0.25, (Math.abs(s.speed) / 28) * (s.buffs.turbo > 0 ? 1.85 : 1));
          s.rig.thrusterFlame.scale.set(1, 1, sc);
        }
        const tgt = s.isPlayer ? this.getLockedTarget() : this._nearestOpponent(s);
        if (tgt && s.rig.turretPivot) s.rig.turretPivot.rotation.y = Math.atan2(tgt.x - s.x, tgt.z - s.z) - s.heading;
      }
    }

    // Solid Ship-to-Ship Physical Collisions (Separation + Bounce + Heel Roll + Metal Sparks + Ramming Damage!)
    this._resolveShipCollisions();

    this.onNearPort?.(nearestPort);

    if (this.mode === "party_arena" && this.stormMesh) {
      this.arenaTimer = Math.max(0, this.arenaTimer - dt);
      this.stormRadius = Math.max(85, this.stormRadius - dt * 1.4);
      this.stormMesh.scale.set(this.stormRadius / 320, 1, this.stormRadius / 320);
      if (this.player?.alive && Math.hypot(this.player.x, this.player.z) > this.stormRadius) {
        this.player.hp = Math.max(0, this.player.hp - 22 * dt);
      }
    }

    for (const z of this.zones) {
      let a = 0, e = 0;
      for (const s of this.ships) if (s.alive && Math.hypot(s.x - z.x, s.z - z.z) < z.r) { if (s.team === "ally") a++; else e++; }
      if (a > e) z.progress = Math.min(1, z.progress + dt * 0.22);
      else if (e > a) z.progress = Math.max(-1, z.progress - dt * 0.22);
      if (z.progress >= 1) { z.owner = "ally"; z.mat.color.setHex(0x34d399); }
      else if (z.progress <= -1) { z.owner = "enemy"; z.mat.color.setHex(0xef4444); }
      if (z.owner === "ally") this.scores.ally = Math.min(100, this.scores.ally + dt * 2.2);
      if (z.owner === "enemy") this.scores.enemy = Math.min(100, this.scores.enemy + dt * 2.2);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.ttl -= dt;
      if (!p.alive || p.ttl <= 0) { this.worldGroup.remove(p.mesh); this.projectiles.splice(i, 1); continue; }

      if (p.kind === "vls") {
        p.age += dt;
        if (emitWake) this.vfxSys.emitMissileTrail(p.x, p.y, p.z, p.team === "ally");
        const tgt = p.targetId ? this.ships.find((s) => s.id === p.targetId && s.alive) : null;
        if (p.age > 0.4 && tgt) {
          const dx = tgt.x - p.x, dy = 2.8 - p.y, dz = tgt.z - p.z;
          const dist = Math.max(1, Math.hypot(dx, dy, dz));
          p.vx += ((dx / dist) * p.speed - p.vx) * Math.min(1, dt * 5);
          p.vy += ((dy / dist) * p.speed - p.vy) * Math.min(1, dt * 5);
          p.vz += ((dz / dist) * p.speed - p.vz) * Math.min(1, dt * 5);
          if (!p.ciwsChecked && dist < 72) {
            p.ciwsChecked = true;
            if (Math.random() < (tgt.stats.ciwsChance || 0.4)) {
              this.worldGroup.remove(p.mesh);
              this.vfxSys.triggerExplosion(p.x, p.y, p.z, { scale: 0.75, color: 0x22d3ee });
              if (tgt.isPlayer) { this.audio.ciws(); this.onFeed?.("🛡 CIWS 防空系統成功攔截來襲飛彈！"); }
              this.projectiles.splice(i, 1);
              continue;
            }
          }
        }
      } else {
        p.vy -= 11 * dt;
      }

      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);

      let hit = false;
      for (const s of this.ships) {
        if (!s.alive || s.team === p.team) continue;
        if (Math.hypot(p.x - s.x, p.z - s.z) < (s.isBoss ? 19 : 10) && p.y < 16) {
          this._hitShip(s, p.damage, 0.1, p.ownerId);
          hit = true; break;
        }
      }
      if (hit || (p.kind === "shell" && p.y <= 0.1)) {
        if (!hit) {
          this.vfxSys.triggerExplosion(p.x, 0.5, p.z, { scale: 0.9, isWater: true });
          if (p.ownerId === "player") this.audio.splash();
        }
        this.worldGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    if (this.ws?.readyState === WebSocket.OPEN && this.player) {
      this._wsAccum += dt;
      if (this._wsAccum >= 0.066) {
        this._wsAccum = 0;
        this.ws.send(JSON.stringify({ type: "state", x: this.player.x, z: this.player.z, heading: this.player.heading, hp: this.player.hp }));
      }
    }

    if (this.player) {
      const sx = (Math.random() - 0.5) * this.camShake;
      const sy = (Math.random() - 0.5) * this.camShake;
      this.sun.position.set(this.player.x + 120, 175, this.player.z - 140);
      this.sun.target.position.set(this.player.x, 0, this.player.z);

      if (this.tacticalCam) {
        this.camera.position.lerp(this._tmpVec.set(this.player.x + sx, 165 + sy, this.player.z + 105), Math.min(1, dt * 6));
        this.camera.lookAt(this.player.x, 0, this.player.z);
      } else {
        // Wide elevated naval chase camera with forward look-ahead so enemies ahead are always clearly visible!
        const yaw = this.player.heading + Math.PI + this.camYaw;
        const h = Math.cos(this.camPitch) * this.camDist;
        const desired = this._tmpVec.set(
          this.player.x + Math.sin(yaw) * h + sx,
          Math.sin(this.camPitch) * this.camDist + 13 + sy,
          this.player.z + Math.cos(yaw) * h
        );
        this.camera.position.lerp(desired, Math.min(1, dt * 6.5));
        // Look ahead of bow (+24m) and softly bias toward locked enemy for clear battlefield sightlines
        let lx = this.player.x + Math.sin(this.player.heading) * 24;
        let lz = this.player.z + Math.cos(this.player.heading) * 24;
        const locked = this.getLockedTarget();
        if (locked) {
          const ex = locked.x - this.player.x, ez = locked.z - this.player.z;
          const ed = Math.max(1, Math.hypot(ex, ez));
          const bias = Math.min(18, ed * 0.16);
          lx += (ex / ed) * bias;
          lz += (ez / ed) * bias;
        }
        this._lookTarget.lerp(new THREE.Vector3(lx, 3.0, lz), Math.min(1, dt * 5.0));
        this.camera.lookAt(this._lookTarget);
      }
    }

    this._drawRadar();
    this._checkEnd();
    this.onHud?.(this._hudSnapshot());
  }

  _resolveShipCollisions() {
    for (let i = 0; i < this.ships.length; i++) {
      const a = this.ships[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.ships.length; j++) {
        const b = this.ships[j];
        if (!b.alive) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minDist = (a.radius || 8.6) + (b.radius || 8.6);
        if (dist >= minDist) continue;

        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;
        const overlap = minDist - dist;

        // 1. Solid body separation (weighted so giant Bosses are heavier to push)
        const massA = a.isBoss ? 4.0 : 1.0;
        const massB = b.isBoss ? 4.0 : 1.0;
        const invSum = 1 / (massA + massB);
        if (!a.isRemote) {
          a.x -= nx * overlap * (massB * invSum);
          a.z -= nz * overlap * (massB * invSum);
        }
        if (!b.isRemote) {
          b.x += nx * overlap * (massA * invSum);
          b.z += nz * overlap * (massA * invSum);
        }

        // 2. Elastic Bounce Knockback + Hull Heel Roll
        const relVx = Math.sin(a.heading) * a.speed - Math.sin(b.heading) * b.speed;
        const relVz = Math.cos(a.heading) * a.speed - Math.cos(b.heading) * b.speed;
        const closingSpeed = Math.max(8, Math.abs(relVx * nx + relVz * nz));
        const bounce = Math.min(48, 16 + closingSpeed * 0.65);

        a.knockVx -= nx * bounce * (massB * invSum) * 1.6;
        a.knockVz -= nz * bounce * (massB * invSum) * 1.6;
        b.knockVx += nx * bounce * (massA * invSum) * 1.6;
        b.knockVz += nz * bounce * (massA * invSum) * 1.6;
        a.speed *= 0.55;
        b.speed *= 0.55;

        // 3. Tactile Collision Sparks, Crunch SFX, Camera Shake & Ramming Damage!
        if (a.collisionCd <= 0 || b.collisionCd <= 0) {
          a.collisionCd = 0.65;
          b.collisionCd = 0.65;
          a.hitRoll = -0.34;
          b.hitRoll = 0.34;

          const mx = (a.x + b.x) * 0.5;
          const mz = (a.z + b.z) * 0.5;
          const isStarRam = a.buffs.star > 0 || b.buffs.star > 0;
          const intensity = isStarRam ? 1.5 : Math.min(1.3, 0.65 + closingSpeed / 40);
          this.vfxSys.emitHullCollision(mx, 2.8, mz, intensity);

          if (a.isPlayer || b.isPlayer) {
            this.audio.crash();
            this.camShake = Math.min(2.6, this.camShake + 1.15 * intensity);
          }

          // Deal speed-based ramming damage between opposing teams!
          if (a.team !== b.team) {
            const dmgToB = a.buffs.star > 0 ? 320 : Math.round(55 + Math.abs(a.speed) * 2.6 + (a.isBoss ? 90 : 0));
            const dmgToA = b.buffs.star > 0 ? 320 : Math.round(55 + Math.abs(b.speed) * 2.6 + (b.isBoss ? 90 : 0));
            this._hitShip(b, dmgToB, 0.25, a.id);
            this._hitShip(a, dmgToA, 0.25, b.id);
            if (a.isPlayer) {
              this.onFeed?.(a.buffs.star > 0 ? `⭐ 無敵彩虹星猛烈撞飛 ${b.name}！` : `💥 艦艏衝撞【${b.name}】！雙方劇烈震盪彈開！`);
            } else if (b.isPlayer) {
              this.onFeed?.(`💥 遭到【${a.name}】近身衝撞！船體劇烈晃動！`);
            }
          }
        }
      }
    }
  }

  _pollGamepad(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (!pad || !this.player?.alive) return;
    if (Math.abs(pad.axes[0]) > 0.18) this.player.heading -= pad.axes[0] * this.player.stats.turnRate * dt;
    if (Math.abs(pad.axes[1]) > 0.25) this.player.throttle = Math.max(-0.5, Math.min(1, -pad.axes[1]));
    if (pad.buttons[7]?.pressed || pad.buttons[0]?.pressed) this.fireCannon();
    if (pad.buttons[2]?.pressed) this.fireMissiles();
    if (pad.buttons[1]?.pressed) this.triggerDashOrEcm();
    if (pad.buttons[3]?.pressed) this.triggerUltimate();
  }

  _tickAi(s, dt, mult) {
    const opp = this._nearestOpponent(s);
    if (!opp) return;
    const dx = opp.x - s.x, dz = opp.z - s.z;
    const dist = Math.hypot(dx, dz);
    let desired = Math.atan2(dx, dz);
    if (dist < 100) desired += s.strafe * 1.1;
    let diff = desired - s.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    s.heading += Math.max(-s.stats.turnRate * dt, Math.min(s.stats.turnRate * dt, diff));
    s.speed = s.stats.speed * 0.72 * mult;
    if (dist < 245 && s.cd.cannon <= 0) this._fireVolley(s, "cannon", opp);
    if (dist < 270 && s.cd.vls <= 0) this._fireVolley(s, "vls", opp);
  }

  _nearestOpponent(s) {
    let best = null, bestD = Infinity;
    for (const o of this.ships) {
      if (!o.alive || o.team === s.team) continue;
      const d = Math.hypot(o.x - s.x, o.z - s.z);
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }

  _checkEnd() {
    if (this.matchEnded || !this.player) return;
    const enemies = this.ships.filter((s) => s.alive && s.team === "enemy").length;
    if (!this.player.alive) {
      this.matchEnded = true;
      this.onMatchEnd?.({ victory: false, reason: "我方旗艦受創撤退，返港維修再戰！", stats: this.matchStats, stage: this.activeStage, hpRatio: 0 });
      return;
    }
    if (this.mode === "fleet_clash") {
      if (this.scores.ally >= 100 || enemies === 0) {
        this.matchEnded = true; this.audio.victory();
        this.onMatchEnd?.({ victory: true, reason: "制海權完全掌握！現代艦隊凱旋歸來！", stats: this.matchStats, hpRatio: this.player.hp / this.player.maxHp });
      } else if (this.scores.enemy >= 100) {
        this.matchEnded = true;
        this.onMatchEnd?.({ victory: false, reason: "敵艦隊率先掌握制海權積分。", stats: this.matchStats, hpRatio: 0 });
      }
    } else if (this.mode === "party_arena") {
      if ((enemies === 0 && !this.ws) || this.arenaTimer <= 0) {
        this.matchEnded = true; this.audio.victory();
        this.onMatchEnd?.({ victory: true, reason: "稱霸歡樂道具大亂鬥！獲得蒼藍冠軍王冠！", stats: this.matchStats, hpRatio: this.player.hp / this.player.maxHp });
      }
    } else if (this.mode === "campaign") {
      if (enemies === 0) {
        this.matchEnded = true; this.audio.victory();
        this.onMatchEnd?.({
          victory: true,
          reason: `戰役關卡【${this.activeStage?.name || "出擊"}】全滅達成！`,
          stats: this.matchStats,
          stage: this.activeStage,
          hpRatio: this.player.hp / this.player.maxHp,
        });
      }
    } else if (this.mode === "open_sea") {
      const bossAlive = this.ships.some((s) => s.alive && s.isBoss);
      if (!bossAlive) {
        this.matchEnded = true; this.audio.victory();
        this.onMatchEnd?.({ victory: true, reason: "成功討伐傳說級 3D 海域 Boss！滿載秘寶歸航！", stats: this.matchStats, hpRatio: this.player.hp / this.player.maxHp });
      }
    }
  }

  _drawRadar() {
    if (!this.radarCanvas || !this.player) return;
    const ctx = this.radarCanvas.getContext("2d");
    const w = this.radarCanvas.width, h = this.radarCanvas.height, cx = w / 2, cy = h / 2, r = w * 0.45;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(4, 24, 48, 0.85)";
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.4)"; ctx.lineWidth = 1.2; ctx.stroke();

    const scale = r / 360;
    for (const isl of this.islands) {
      const dx = (isl.x - this.player.x) * scale, dz = (isl.z - this.player.z) * scale;
      if (Math.hypot(dx, dz) > r - 4) continue;
      ctx.fillStyle = isl.port ? isl.port.color : "rgba(148,163,184,0.45)";
      ctx.beginPath(); ctx.arc(cx + dx, cy + dz, Math.max(3, isl.r * scale), 0, Math.PI * 2); ctx.fill();
    }
    for (const b of this.itemBoxes) {
      if (!b.active) continue;
      const dx = (b.x - this.player.x) * scale, dz = (b.z - this.player.z) * scale;
      if (Math.hypot(dx, dz) > r - 3) continue;
      ctx.fillStyle = "#fde047";
      ctx.fillRect(cx + dx - 1.5, cy + dz - 1.5, 3, 3);
    }
    for (const s of this.ships) {
      if (!s.alive) continue;
      const dx = (s.x - this.player.x) * scale, dz = (s.z - this.player.z) * scale;
      if (Math.hypot(dx, dz) > r - 3) continue;
      ctx.fillStyle = s.isPlayer ? "#67e8f9" : s.isBoss ? "#f0abfc" : s.team === "ally" ? "#34d399" : "#f43f5e";
      ctx.beginPath(); ctx.arc(cx + dx, cy + dz, s.isBoss ? 5.5 : s.isPlayer ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  _hudSnapshot() {
    if (!this.player) return null;
    const tgt = this.getLockedTarget();
    const boss = this.ships.find((s) => s.alive && s.isBoss) || null;
    let targetScreen = null;
    if (tgt) {
      this._tmpVec.set(tgt.x, tgt.isBoss ? 12 : 6, tgt.z).project(this.camera);
      const behind = this._tmpVec.z > 1;
      let sx = (this._tmpVec.x * 0.5 + 0.5) * window.innerWidth;
      let sy = (-this._tmpVec.y * 0.5 + 0.5) * window.innerHeight;
      if (behind) {
        sx = window.innerWidth - sx;
        sy = window.innerHeight - 54;
      }
      const pad = 42;
      const offscreen = behind || sx < pad || sx > window.innerWidth - pad || sy < pad || sy > window.innerHeight - pad;
      sx = Math.max(pad, Math.min(window.innerWidth - pad, sx));
      sy = Math.max(pad, Math.min(window.innerHeight - pad, sy));
      const angle = Math.atan2(sy - window.innerHeight * 0.5, sx - window.innerWidth * 0.5);
      targetScreen = { x: Math.round(sx), y: Math.round(sy), offscreen, angle };
    }
    return {
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      shield: Math.round(this.player.shield),
      ult: Math.round(this.player.ultGauge),
      speed: Math.round(Math.abs(this.player.speed)),
      combo: this.combo,
      cd: { ...this.player.cd },
      enemiesLeft: this.ships.filter((s) => s.alive && s.team === "enemy").length,
      scores: this.mode === "fleet_clash" ? { ally: Math.round(this.scores.ally), enemy: Math.round(this.scores.enemy) } : null,
      arenaTimer: this.mode === "party_arena" ? Math.ceil(this.arenaTimer) : null,
      boss: boss ? { name: boss.name, hp: Math.round(boss.hp), maxHp: boss.maxHp, enraged: boss.enraged } : null,
      target: tgt ? { name: tgt.name, hp: Math.round(tgt.hp), maxHp: tgt.maxHp, dist: Math.round(Math.hypot(tgt.x - this.player.x, tgt.z - this.player.z)), screen: targetScreen } : null,
    };
  }
}
