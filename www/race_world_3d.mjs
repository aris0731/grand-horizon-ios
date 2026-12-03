// Apex Touge: Neon Drift — 3D Arcade Mountain Drift Engine (Three.js r187 — Native MSAA 2x DPR Crispness)
// Features: Arcade Slip-Angle Drift Physics, 3-Tier Nitro Overdrive, Instanced Tire Skidmarks & Sparks,
// Guardrail & Rival Car Collision Physics, Smart Spline AI Rivals, Ghost Car Recorder/Replay, and Midnight Rain!
import * as THREE from "three";
import { buildTougeTrack, projectOntoTrack } from "./track_builder.mjs";
import { buildLowPolyCar3D } from "./car_factory.mjs";
import { computeDriftMultiplier, getDriftTier, sampleGhostAtTime } from "./touge_sim.mjs";

const MAX_SKIDS = 360;
const MAX_SPARKS = 180;
const RAIN_COUNT = 240;

function createGradientSky(topHex, horiHex) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(topHex) },
      uHori: { value: new THREE.Color(horiHex) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uTop; uniform vec3 uHori; varying vec3 vDir;
      void main(){
        float h = clamp(vDir.y * 1.15 + 0.08, 0.0, 1.0);
        vec3 col = mix(uHori, uTop, pow(max(0.0001, h), 0.58));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(950, 24, 16), mat);
}

export class ApexTouge3D {
  constructor({ canvas, mapCanvas, data, audio, onHud, onCountdown, onFinish, onPauseToggle }) {
    this.canvas = canvas;
    this.mapCanvas = mapCanvas;
    this.data = data;
    this.audio = audio;
    this.onHud = onHud;
    this.onCountdown = onCountdown;
    this.onFinish = onFinish;
    this.onPauseToggle = onPauseToggle;

    this.state = "showcase"; // showcase | countdown | racing | finished
    this.paused = false;
    this.mode = "battle";    // battle | drift | time_trial
    this.autoAccel = true;

    this.keys = new Set();
    this.touchSteer = 0;     // [-1..1]
    this.touchDrift = false;
    this.touchBrake = false;
    this.camYaw = 0;

    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();

    this._initScene();
    this._initInput();
    this._clearWorld();
  }

  _initScene() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.4, 1400);
    this._applyResponsiveFov(window.innerWidth, window.innerHeight);

    this.hemi = new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 0.92);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xffd194, 2.05);
    this.sun.position.set(140, 85, -160);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0005;
    const sc = this.sun.shadow.camera;
    sc.near = 10; sc.far = 420; sc.left = -95; sc.right = 95; sc.top = 95; sc.bottom = -95;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // Pre-allocated Instanced Tire Skidmarks + Drift Sparks/Smoke + Rain Streaks (Zero GC!)
    this._initPools();

    this.timer = new THREE.Timer();
    this.timer.connect(document);
    this.elapsed = 0;

    const onResize = () => {
      const vv = window.visualViewport;
      const w = Math.round(vv ? vv.width : window.innerWidth);
      const h = Math.round(vv ? vv.height : window.innerHeight);
      if (w < 10 || h < 10) return;
      const ndpr = Math.min(window.devicePixelRatio || 1, 2);
      this._applyResponsiveFov(w, h);
      this.renderer.setPixelRatio(ndpr);
      this.renderer.setSize(w, h, false);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", () => setTimeout(onResize, 150));
    window.visualViewport?.addEventListener("resize", onResize);

    this.renderer.setAnimationLoop(() => this._tick());
  }

  _applyResponsiveFov(w, h, boostFov = 0) {
    const aspect = w / Math.max(1, h);
    const base = aspect < 1 ? Math.min(76, 62 + (1 - aspect) * 24) : 62;
    this.camera.fov = base + boostFov;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  _initPools() {
    // 1. Dark Asphalt Skidmarks
    const skidGeo = new THREE.PlaneGeometry(0.46, 1.35);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({ color: 0x090d16, transparent: true, opacity: 0.42, depthWrite: false });
    this.skidMesh = new THREE.InstancedMesh(skidGeo, skidMat, MAX_SKIDS);
    this.skidMesh.frustumCulled = false;
    this.skidMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this._skidCursor = 0;
    this.scene.add(this.skidMesh);

    // 2. Sparks & Drift Smoke Pool
    const spGeo = new THREE.IcosahedronGeometry(0.32, 0);
    const spMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, depthWrite: false });
    this.sparkMesh = new THREE.InstancedMesh(spGeo, spMat, MAX_SPARKS);
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparks = Array.from({ length: MAX_SPARKS }, () => ({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, s0: 1, s1: 0.1, grav: 0, r: 1, g: 1, b: 1 }));
    this._sparkCursor = 0;
    this.scene.add(this.sparkMesh);

    // 3. Midnight Rain Streaks
    const rainGeo = new THREE.BoxGeometry(0.05, 2.8, 0.05);
    const rainMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.35, depthWrite: false });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;
    this.rainDrops = Array.from({ length: RAIN_COUNT }, (_, i) => ({
      ox: (((i * 61) % 140) - 70),
      oy: ((i * 29) % 45),
      oz: (((i * 89) % 140) - 70),
      spd: 62 + (i % 5) * 10,
    }));
    this.scene.add(this.rainMesh);

    this._resetPools();
  }

  _resetPools() {
    this._dummy.scale.set(0, 0, 0);
    this._dummy.updateMatrix();
    for (let i = 0; i < MAX_SKIDS; i++) this.skidMesh.setMatrixAt(i, this._dummy.matrix);
    this.skidMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparks[i].active = false;
      this.sparkMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
  }

  _initInput() {
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.code);
      if (e.code === "Escape") { this.onPauseToggle?.(); return; }
      if (this.state === "racing" && !this.paused && (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyN")) {
        this.triggerNitro();
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));

    // Showcase drag orbit
    let dragging = false, lx = 0;
    this.canvas.addEventListener("pointerdown", (e) => { if (this.state === "showcase") { dragging = true; lx = e.clientX; } });
    window.addEventListener("pointermove", (e) => { if (dragging && this.state === "showcase") { this.camYaw -= (e.clientX - lx) * 0.008; lx = e.clientX; } });
    window.addEventListener("pointerup", () => { dragging = false; });
  }

  setPaused(p) {
    this.paused = !!p;
    if (this.paused) this.audio.stopEngine();
  }

  _clearWorld() {
    while (this.worldGroup.children.length > 0) this.worldGroup.remove(this.worldGroup.children[0]);
    this._resetPools();
    this.rainMesh.visible = false;
    this.track = null;
    this.sky = null;
    this.player = null;
    this.rivals = [];
    this.ghostRig = null;
    this.ghostData = null;
    this.ghostRecord = [];
    this._ghostAccum = 0;
    this.showcaseCar = null;
    this.camShake = 0;
    this.raceTime = 0;
    this.countdownTimer = 0;
    this._lastCountdown = -1;
    this._skidAccum = 0;
    this._hudAccum = 0;
    this._currentFovBoost = 0;
  }

  showGarageShowcase(carStats, trackDef) {
    this.state = "showcase";
    this.paused = false;
    this._clearWorld();
    this.audio.stopEngine();

    this.sky = createGradientSky(trackDef.skyTop, trackDef.skyHorizon);
    this.worldGroup.add(this.sky);
    this.sun.color.set(trackDef.sunColor);
    this.sun.position.set(...trackDef.sunPos);

    // Sleek Garage Turntable Platform
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 8.0, 0.6, 24),
      new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.35, metalness: 0.65, flatShading: true })
    );
    base.position.y = -0.3;
    base.receiveShadow = true;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(7.25, 0.12, 8, 36),
      new THREE.MeshBasicMaterial({ color: "#f59e0b" })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    this.worldGroup.add(base, rim);

    const rig = buildLowPolyCar3D(carStats.car, carStats.paintHex, false);
    this.worldGroup.add(rig.root);
    this.showcaseCar = rig;
  }

  startRace({ trackDef, mode, carStats, ghostData = null, autoAccel = true }) {
    this._clearWorld();
    this.mode = mode;
    this.autoAccel = autoAccel;
    this.paused = false;

    this.sky = createGradientSky(trackDef.skyTop, trackDef.skyHorizon);
    this.worldGroup.add(this.sky);
    this.sun.color.set(trackDef.sunColor);
    this.sun.intensity = trackDef.mood === "midnight" ? 1.35 : 2.15;
    this.hemi.intensity = trackDef.mood === "midnight" ? 0.62 : 0.95;

    this.track = buildTougeTrack(trackDef);
    this.worldGroup.add(this.track.root);
    this.rainMesh.visible = !!trackDef.rain;

    // Spawn Player on Grid
    const p0 = this.track.points[0];
    const t0 = this.track.tangents[0];
    const r0 = this.track.rights[0];
    const startYaw = Math.atan2(t0.x, t0.z);

    const pRig = buildLowPolyCar3D(carStats.car, carStats.paintHex, false);
    this.worldGroup.add(pRig.root);
    this.player = {
      rig: pRig,
      stats: carStats,
      x: p0.x - r0.x * 2.6,
      y: p0.y,
      z: p0.z - r0.z * 2.6,
      yaw: startYaw,
      slipAngle: 0,
      speed: 0,
      steerVisual: 0,
      roll: 0,
      trackIdx: 0,
      lap: 1,
      totalProgress: 0,
      nitro: 25, // start with 25% so first drift quickly reaches Tier 1!
      nitroTime: 0,
      nitroMult: 1.0,
      driftScore: 0,
      activeDriftPts: 0,
      driftComboSec: 0,
      isDrifting: false,
      gear: 1,
      bumpCd: 0,
    };
    pRig.root.position.set(this.player.x, this.player.y, this.player.z);
    pRig.root.rotation.y = startYaw;

    // Mode-specific AI Rivals or Ghost Car!
    if (mode === "battle") {
      const rivalCars = this.data.cars.filter((c) => c.id !== carStats.car.id).slice(0, 3);
      rivalCars.forEach((rc, idx) => {
        const sIdx = (this.track.samples - 2 - idx * 2) % this.track.samples;
        const rp = this.track.points[sIdx], rt = this.track.tangents[sIdx], rr = this.track.rights[sIdx];
        const lat = idx % 2 === 0 ? 2.8 : -2.8;
        const rig = buildLowPolyCar3D(rc, null, false);
        this.worldGroup.add(rig.root);
        this.rivals.push({
          rig, name: rc.name,
          x: rp.x + rr.x * lat, y: rp.y, z: rp.z + rr.z * lat,
          yaw: Math.atan2(rt.x, rt.z),
          slipAngle: 0, speed: 0,
          targetLane: (idx - 1) * 2.6,
          baseSpeed: carStats.topSpeed * (0.86 + idx * 0.055),
          trackIdx: sIdx, lap: 1, totalProgress: -0.02 * (idx + 1),
        });
      });
    } else if (mode === "time_trial" && ghostData && ghostData.length > 2) {
      this.ghostData = ghostData;
      this.ghostRig = buildLowPolyCar3D(carStats.car, "#38bdf8", true);
      this.worldGroup.add(this.ghostRig.root);
    }

    // 3-2-1-GO Countdown!
    this.state = "countdown";
    this.countdownTimer = 2.7;
    this._lastCountdown = 4;
    this.audio.startEngine();
    this.audio.setTheme("eurobeat");
  }

  triggerNitro() {
    const p = this.player;
    if (!p || this.state !== "racing") return;
    const tier = getDriftTier(p.nitro);
    if (tier.tier === 0) return;
    p.nitro = 0;
    p.nitroTime = tier.dur;
    p.nitroMult = tier.mult * (p.stats.nitroPower / 1.32);
    p.rig.flameMat.color.set(tier.color);
    this.camShake = Math.max(this.camShake, 0.9 + tier.tier * 0.35);
    this.audio.nitro();
    this.onCountdown?.(tier.name);
  }

  _spawnSpark(x, y, z, vx, vy, vz, colorHex, s0 = 0.7, life = 0.35, grav = -18) {
    const idx = this._sparkCursor++ % MAX_SPARKS;
    const sp = this.sparks[idx];
    sp.active = true;
    sp.x = x; sp.y = y; sp.z = z;
    sp.vx = vx; sp.vy = vy; sp.vz = vz;
    sp.life = life; sp.maxLife = life;
    sp.s0 = s0; sp.s1 = 0.08; sp.grav = grav;
    this._color.set(colorHex);
    sp.r = this._color.r; sp.g = this._color.g; sp.b = this._color.b;
  }

  _addSkidmark(x, y, z, yaw) {
    const idx = this._skidCursor++ % MAX_SKIDS;
    this._dummy.position.set(x, y + 0.07, z);
    this._dummy.rotation.set(0, yaw, 0);
    this._dummy.scale.set(1, 1, 1);
    this._dummy.updateMatrix();
    this.skidMesh.setMatrixAt(idx, this._dummy.matrix);
    this.skidMesh.instanceMatrix.needsUpdate = true;
  }

  _tick() {
    this.timer.update();
    const dt = Math.min(Math.max(this.timer.getDelta(), 0), 0.05);
    if (this.paused) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.elapsed += dt;
    this.camShake = Math.max(0, this.camShake - dt * 3.8);

    if (this.state === "showcase") {
      if (this.showcaseCar) {
        this.showcaseCar.root.rotation.y = this.elapsed * 0.5 + this.camYaw;
      }
      this.camera.position.set(0, 3.3, 9.6);
      this.camera.lookAt(0, 0.9, 0);
    } else if (this.state === "countdown") {
      this.countdownTimer -= dt;
      const step = Math.ceil(this.countdownTimer);
      if (step !== this._lastCountdown && step >= 1 && step <= 3) {
        this._lastCountdown = step;
        this.audio.beep(false);
        this.onCountdown?.(`${step}`);
      }
      if (this.countdownTimer <= 0) {
        this.state = "racing";
        this.audio.beep(true);
        this.onCountdown?.("GO!");
      }
      this._updateCamera(dt);
    } else if (this.state === "racing") {
      this._tickRace(dt);
    } else if (this.state === "finished") {
      this._updateCamera(dt);
    }

    this._updateSparksAndRain(dt);
    this.renderer.render(this.scene, this.camera);
  }

  _tickRace(dt) {
    this.raceTime += dt;
    const p = this.player;
    p.bumpCd = Math.max(0, p.bumpCd - dt);
    p.nitroTime = Math.max(0, p.nitroTime - dt);
    if (p.nitroTime <= 0) p.nitroMult = 1.0;

    // 1. Gather Steering / Throttle / Drift Input (Keyboard + Touch + Gamepad)
    let steer = this.touchSteer;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) steer += 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) steer -= 1;
    steer = Math.max(-1, Math.min(1, steer));

    let throttle = this.autoAccel ? 1.0 : 0.0;
    let brake = this.touchBrake;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) throttle = 1.0;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) { brake = true; throttle = 0; }
    let driftHeld = this.touchDrift || this.keys.has("Space");

    const pad = navigator.getGamepads?.()?.[0];
    if (pad) {
      if (Math.abs(pad.axes[0]) > 0.14) steer = -pad.axes[0];
      if (pad.buttons[7]?.pressed) throttle = 1.0;
      if (pad.buttons[6]?.pressed) brake = true;
      if (pad.buttons[0]?.pressed || pad.buttons[1]?.pressed) driftHeld = true;
      if (pad.buttons[2]?.pressed || pad.buttons[3]?.pressed) this.triggerNitro();
    }

    // 2. Arcade Touge Drift Physics
    const maxSpd = p.stats.topSpeed * p.nitroMult * (driftHeld ? 0.94 : 1.0);
    if (brake) {
      p.speed = Math.max(-14, p.speed - p.stats.accel * 1.65 * dt);
    } else if (throttle > 0) {
      const accelBoost = p.nitroTime > 0 ? 1.85 : 1.0;
      p.speed += (maxSpd * throttle - p.speed) * Math.min(1, (p.stats.accel / Math.max(25, maxSpd)) * accelBoost * dt * 1.45);
    } else {
      p.speed *= Math.exp(-dt * 1.1);
    }

    const speedRatio = Math.min(1, Math.abs(p.speed) / 28);
    const activeDrift = driftHeld && Math.abs(steer) > 0.15 && p.speed > 24;
    const turnMult = activeDrift ? 1.42 : 1.0;
    p.yaw += steer * p.stats.handling * turnMult * speedRatio * dt;

    // Dramatic controlled rear tail-out slipAngle!
    const targetSlip = activeDrift ? steer * 0.50 : steer * 0.09;
    p.slipAngle += (targetSlip - p.slipAngle) * Math.min(1, dt * (activeDrift ? 7.0 : 9.5));
    p.steerVisual += (steer * 0.42 - p.steerVisual) * Math.min(1, dt * 12);
    p.roll += (-steer * (activeDrift ? 0.11 : 0.05) * speedRatio - p.roll) * Math.min(1, dt * 9);

    // Move along velocity heading (slightly lagged behind nose yaw during drift for real sideways slide!)
    const moveYaw = p.yaw - p.slipAngle * 0.42;
    p.x += Math.sin(moveYaw) * p.speed * dt;
    p.z += Math.cos(moveYaw) * p.speed * dt;

    // 3. Project onto 3D Touge Spline: Elevation + Guardrail Deflection + Lap Progress!
    const prevIdx = p.trackIdx;
    const proj = projectOntoTrack(this.track, p.x, p.z, p.trackIdx);
    p.trackIdx = proj.idx;
    p.y += (proj.point.y - p.y) * Math.min(1, dt * 18);

    // Lap Crossing Detection
    const n = this.track.samples;
    if (prevIdx > n * 0.8 && proj.idx < n * 0.2) p.lap += 1;
    else if (prevIdx < n * 0.2 && proj.idx > n * 0.8) p.lap = Math.max(1, p.lap - 1);
    p.totalProgress = (p.lap - 1) + proj.progress;

    // Solid Guardrail Collision Physics (Elastic deflection + Metal Sparks + Speed Loss!)
    const limit = this.track.halfW - 1.15;
    if (Math.abs(proj.lateral) > limit) {
      const sign = Math.sign(proj.lateral);
      const clampedLat = sign * limit;
      p.x = proj.point.x + proj.right.x * clampedLat;
      p.z = proj.point.z + proj.right.z * clampedLat;
      p.speed *= 0.78;
      // Gently align nose back along track tangent so player never gets wedged into a wall!
      const trackYaw = Math.atan2(proj.tangent.x, proj.tangent.z);
      let diff = trackYaw - p.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.yaw += diff * 0.35;

      // Cancel unbanked drift combo on wall slam!
      if (p.bumpCd <= 0) {
        p.bumpCd = 0.4;
        p.activeDriftPts = 0;
        p.driftComboSec = 0;
        this.camShake = Math.max(this.camShake, 0.9);
        this.audio.scrape();
        for (let k = 0; k < 10; k++) {
          this._spawnSpark(p.x + proj.right.x * sign * 0.9, p.y + 0.7, p.z + proj.right.z * sign * 0.9,
            (Math.random() - 0.5) * 16, 4 + Math.random() * 8, (Math.random() - 0.5) * 16, "#fde047", 0.55, 0.35);
        }
      }
    }

    // 4. Drift Scoring, Tire Skidmarks, Smoke & Nitro Charging!
    p.isDrifting = Math.abs(p.slipAngle) > 0.22 && p.speed > 22;
    this._skidAccum += dt;
    if (p.isDrifting) {
      p.driftComboSec += dt;
      const mult = computeDriftMultiplier(p.driftComboSec);
      const pts = p.speed * Math.abs(p.slipAngle) * 4.5 * mult * dt;
      p.activeDriftPts += pts;
      p.nitro = Math.min(100, p.nitro + Math.abs(p.slipAngle) * p.stats.driftCharge * 28 * dt);

      if (this._skidAccum >= 0.032) {
        this._skidAccum = 0;
        const sinY = Math.sin(p.yaw + p.slipAngle * 0.35), cosY = Math.cos(p.yaw + p.slipAngle * 0.35);
        for (const side of [-0.92, 0.92]) {
          const wx = p.x - sinY * 1.45 + cosY * side;
          const wz = p.z - cosY * 1.45 - sinY * side;
          this._addSkidmark(wx, p.y, wz, moveYaw);
          this._spawnSpark(wx, p.y + 0.25, wz, (Math.random() - 0.5) * 3, 1.8 + Math.random() * 2, (Math.random() - 0.5) * 3,
            p.nitro >= 66 ? "#fb923c" : "#e2e8f0", 0.85, 0.36, -2);
        }
      }
    } else if (p.activeDriftPts > 0) {
      // Bank drift combo cleanly when straightening out!
      p.driftScore += Math.round(p.activeDriftPts);
      p.activeDriftPts = 0;
      p.driftComboSec = 0;
    }

    // Apply Player Visuals (Chassis Slip + Front Wheel Steer + Spin + Brake LED + Nitro Flames!)
    p.rig.root.position.set(p.x, p.y, p.z);
    p.rig.root.rotation.y = p.yaw;
    p.rig.chassis.rotation.y = p.slipAngle * 0.45;
    p.rig.chassis.rotation.z = p.roll;
    for (const fw of p.rig.frontWheels) fw.rotation.y = p.steerVisual;
    for (const w of p.rig.allWheels) w.rotation.x += p.speed * dt * 1.2;
    p.rig.tailMat.emissiveIntensity = brake || p.isDrifting ? 3.5 : 1.6;
    p.rig.nitroFlames.visible = p.nitroTime > 0;
    if (p.nitroTime > 0) {
      const fl = 0.8 + Math.sin(this.elapsed * 45) * 0.25;
      p.rig.nitroFlames.scale.set(1, 1, fl);
    }

    // 5. Update Dynamic Engine RPM + Automatic 1-6 Gear Shifts + Tire Screech Audio!
    const normSpd = Math.min(1.15, Math.abs(p.speed) / p.stats.topSpeed);
    const newGear = Math.max(1, Math.min(6, Math.floor(normSpd * 5.6) + 1));
    if (newGear > p.gear && p.speed > 20) this.audio.turboBov();
    p.gear = newGear;
    const gearRpm = ((normSpd * 5.6) % 1) * 0.65 + 0.35;
    this.audio.updateEngine(gearRpm, p.isDrifting ? Math.min(1, Math.abs(p.slipAngle) * 2.1) : 0);

    // 6. Update AI Rivals + Car-to-Car Solid Collision!
    for (const rv of this.rivals) {
      const aheadIdx = (rv.trackIdx + 6) % n;
      const targetPt = this.track.points[aheadIdx];
      const targetR = this.track.rights[aheadIdx];
      const curv = Math.abs(this.track.curvatures[aheadIdx]);
      const tx = targetPt.x + targetR.x * rv.targetLane;
      const tz = targetPt.z + targetR.z * rv.targetLane;

      const desiredYaw = Math.atan2(tx - rv.x, tz - rv.z);
      let dYaw = desiredYaw - rv.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      rv.yaw += Math.max(-2.6 * dt, Math.min(2.6 * dt, dYaw));

      // Smart hairpin slowdown + subtle competitive rubber-banding
      const gap = p.totalProgress - rv.totalProgress;
      const rubber = gap > 0.12 ? 1.07 : gap < -0.18 ? 0.92 : 1.0;
      const cornerSlow = Math.max(0.68, 1.0 - curv * 2.2);
      const tgtSpd = rv.baseSpeed * cornerSlow * rubber;
      rv.speed += (tgtSpd - rv.speed) * Math.min(1, dt * 2.8);

      rv.x += Math.sin(rv.yaw) * rv.speed * dt;
      rv.z += Math.cos(rv.yaw) * rv.speed * dt;
      const prevRv = rv.trackIdx;
      const rp = projectOntoTrack(this.track, rv.x, rv.z, rv.trackIdx);
      rv.trackIdx = rp.idx;
      rv.y += (rp.point.y - rv.y) * Math.min(1, dt * 16);
      if (prevRv > n * 0.8 && rp.idx < n * 0.2) rv.lap += 1;
      rv.totalProgress = (rv.lap - 1) + rp.progress;

      rv.rig.root.position.set(rv.x, rv.y, rv.z);
      rv.rig.root.rotation.y = rv.yaw;
      rv.rig.chassis.rotation.y = Math.max(-0.35, Math.min(0.35, dYaw * 0.8));
      for (const w of rv.rig.allWheels) w.rotation.x += rv.speed * dt * 1.2;

      // Solid Player vs Rival Car Bump!
      const cdx = p.x - rv.x, cdz = p.z - rv.z;
      const cd = Math.hypot(cdx, cdz);
      if (cd > 0.01 && cd < 3.1) {
        const push = (3.1 - cd) * 0.55;
        p.x += (cdx / cd) * push; p.z += (cdz / cd) * push;
        rv.x -= (cdx / cd) * push; rv.z -= (cdz / cd) * push;
        if (p.bumpCd <= 0) {
          p.bumpCd = 0.45;
          this.camShake = Math.max(this.camShake, 0.85);
          this.audio.scrape();
          for (let k = 0; k < 8; k++) {
            this._spawnSpark((p.x + rv.x) * 0.5, p.y + 0.8, (p.z + rv.z) * 0.5,
              (Math.random() - 0.5) * 14, 4 + Math.random() * 6, (Math.random() - 0.5) * 14, "#fbbf24", 0.5, 0.3);
          }
        }
      }
    }

    // 7. Record & Replay Ghost Car (10Hz compact sampling!)
    this._ghostAccum += dt;
    if (this._ghostAccum >= 0.1) {
      this._ghostAccum = 0;
      this.ghostRecord.push({ t: this.raceTime, x: p.x, y: p.y, z: p.z, yaw: p.yaw + p.slipAngle * 0.4 });
    }
    if (this.ghostRig && this.ghostData) {
      const gs = sampleGhostAtTime(this.ghostData, this.raceTime);
      if (gs) {
        this.ghostRig.root.position.set(gs.x, gs.y, gs.z);
        this.ghostRig.root.rotation.y = gs.yaw;
      }
    }

    // 8. Check Finish Condition (Laps completed or Drift Attack 90s timer)
    const targetLaps = this.track.def.laps || 2;
    const finished = this.mode === "drift" ? this.raceTime >= 90 : p.lap > targetLaps;
    if (finished) {
      p.driftScore += Math.round(p.activeDriftPts);
      p.activeDriftPts = 0;
      this.state = "finished";
      this.audio.stopEngine();
      this.audio.finish();
      const pos = 1 + this.rivals.filter((r) => r.totalProgress > p.totalProgress).length;
      this.onFinish?.({
        mode: this.mode,
        track: this.track.def,
        position: pos,
        totalCars: this.rivals.length + 1,
        elapsedSec: this.raceTime,
        driftScore: p.driftScore,
        ghostSamples: this.ghostRecord,
      });
      return;
    }

    this._updateCamera(dt);
    this._drawMinimap();

    // 9. Emit HUD Snapshot at 20Hz
    this._hudAccum += dt;
    if (this._hudAccum >= 0.05) {
      this._hudAccum = 0;
      const pos = 1 + this.rivals.filter((r) => r.totalProgress > p.totalProgress).length;
      this.onHud?.({
        kmh: Math.round(Math.abs(p.speed) * 3.1),
        gear: p.gear,
        rpm: gearRpm,
        nitro: Math.round(p.nitro),
        nitroTier: getDriftTier(p.nitro),
        lap: Math.min(targetLaps, p.lap),
        totalLaps: targetLaps,
        raceTime: this.raceTime,
        timeLeft: this.mode === "drift" ? Math.max(0, 90 - this.raceTime) : null,
        position: pos,
        totalCars: this.rivals.length + 1,
        driftScore: p.driftScore,
        activeDriftPts: Math.round(p.activeDriftPts),
        driftMult: computeDriftMultiplier(p.driftComboSec),
      });
    }
  }

  _updateCamera(dt) {
    const p = this.player;
    if (!p) return;
    // Dynamic Nitro FOV Stretch for visceral arcade speed feel!
    const targetBoost = p.nitroTime > 0 ? 9 : 0;
    if (Math.abs(targetBoost - this._currentFovBoost) > 0.1) {
      this._currentFovBoost += (targetBoost - this._currentFovBoost) * Math.min(1, dt * 6);
      const vv = window.visualViewport;
      this._applyResponsiveFov(vv ? vv.width : window.innerWidth, vv ? vv.height : window.innerHeight, this._currentFovBoost);
    }

    // Elevated Art-of-Rally / Arcade Chase Camera following behind car + looking ahead around corners!
    const followYaw = p.yaw - p.slipAngle * 0.22;
    const dist = 12.2 + (p.nitroTime > 0 ? 1.5 : 0);
    const height = 5.4;
    const sx = (Math.random() - 0.5) * this.camShake;
    const sy = (Math.random() - 0.5) * this.camShake;

    this._tmpA.set(
      p.x - Math.sin(followYaw) * dist + sx,
      p.y + height + sy,
      p.z - Math.cos(followYaw) * dist
    );
    this.camera.position.lerp(this._tmpA, Math.min(1, dt * 10));

    this._tmpB.set(
      p.x + Math.sin(p.yaw) * 11,
      p.y + 1.5,
      p.z + Math.cos(p.yaw) * 11
    );
    this.camera.lookAt(this._tmpB);

    // Keep shadow frustum centered around player car!
    if (this.track) {
      const sp = this.track.def.sunPos;
      this.sun.position.set(p.x + sp[0] * 0.45, p.y + sp[1], p.z + sp[2] * 0.45);
      this.sun.target.position.set(p.x, p.y, p.z);
    }
  }

  _updateSparksAndRain(dt) {
    let dirty = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      dirty = true;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        this._dummy.scale.set(0, 0, 0);
        this._dummy.updateMatrix();
        this.sparkMesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      s.vy += s.grav * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      const t = 1 - s.life / s.maxLife;
      const sc = s.s0 + (s.s1 - s.s0) * t;
      this._dummy.position.set(s.x, s.y, s.z);
      this._dummy.rotation.set(t * 3, t * 2, 0);
      this._dummy.scale.setScalar(Math.max(0.01, sc));
      this._dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this._dummy.matrix);
      this._color.setRGB(s.r, s.g, s.b);
      this.sparkMesh.setColorAt(i, this._color);
    }
    if (dirty) {
      this.sparkMesh.instanceMatrix.needsUpdate = true;
      if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
    }

    if (this.rainMesh.visible && this.player) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        const d = this.rainDrops[i];
        d.oy -= d.spd * dt;
        if (d.oy < 0) d.oy += 45;
        this._dummy.position.set(this.player.x + d.ox, this.player.y + d.oy, this.player.z + d.oz);
        this._dummy.rotation.set(0.18, 0, 0.12);
        this._dummy.scale.set(1, 1, 1);
        this._dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    }
  }

  _drawMinimap() {
    if (!this.mapCanvas || !this.track || !this.player) return;
    const ctx = this.mapCanvas.getContext("2d");
    const w = this.mapCanvas.width, h = this.mapCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Compute bounds
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const pt of this.track.points) {
      if (pt.x < minX) minX = pt.x; if (pt.x > maxX) maxX = pt.x;
      if (pt.z < minZ) minZ = pt.z; if (pt.z > maxZ) maxZ = pt.z;
    }
    const pad = 12;
    const scale = Math.min((w - pad * 2) / Math.max(1, maxX - minX), (h - pad * 2) / Math.max(1, maxZ - minZ));
    const toX = (x) => pad + (x - minX) * scale;
    const toY = (z) => pad + (z - minZ) * scale;

    ctx.strokeStyle = "rgba(248, 250, 252, 0.45)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    this.track.points.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(toX(pt.x), toY(pt.z));
      else ctx.lineTo(toX(pt.x), toY(pt.z));
    });
    ctx.closePath();
    ctx.stroke();

    // Rivals
    ctx.fillStyle = "#ef4444";
    for (const rv of this.rivals) {
      ctx.beginPath(); ctx.arc(toX(rv.x), toY(rv.z), 3.2, 0, Math.PI * 2); ctx.fill();
    }
    // Player
    ctx.fillStyle = "#fde047";
    ctx.beginPath(); ctx.arc(toX(this.player.x), toY(this.player.z), 4.5, 0, Math.PI * 2); ctx.fill();
  }
}
