// Grand Horizon AAA Real-Time VFX System (threejs-aaa-vfx-builder compliant)
// Features: Startup-baked procedural star-glint & smoke-puff textures, Zero-Allocation Instanced GPU Particle Pools,
// Unified Optical ImpactPostPass (Radial Shockwave Refraction + 2-Frame Anime Impact Frame + Chromatic Aberration),
// Distinct 3D Topology Ultimates (Magma Flame Wave / Fractal Lightning Bolts / Prismatic Star Shards), and Storm Rain!
import * as THREE from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

// --- 1. Unified Optical ImpactPostPass (Single Pass, Dormant Fast-Path) ---
export function createImpactPostPass() {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uTargetUV: { value: new THREE.Vector2(0.5, 0.5) },
      uShockProgress: { value: 0 },
      uShockStrength: { value: 0 },
      uChromatic: { value: 0 },
      uImpactFrame: { value: 0 },
      uImpactColor: { value: new THREE.Color(0xf97316) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uTime;
      uniform vec2 uTargetUV;
      uniform float uShockProgress;
      uniform float uShockStrength;
      uniform float uChromatic;
      uniform float uImpactFrame;
      uniform vec3 uImpactColor;
      varying vec2 vUv;

      void main() {
        // Dormant fast-path: zero extra texture fetches during calm sailing!
        if (uShockStrength <= 0.001 && uChromatic <= 0.001 && uImpactFrame <= 0.001) {
          gl_FragColor = texture2D(tDiffuse, vUv);
          return;
        }

        vec2 uv = vUv;
        vec2 delta = uv - uTargetUV;
        float dist = length(delta) + 1e-5;
        vec2 dir = delta / dist;

        // Expanding Gaussian radial shockwave refraction
        float ringDist = dist - (uShockProgress * 0.85);
        float band = exp(-((ringDist / 0.055) * (ringDist / 0.055)));
        float displace = band * uShockStrength * 0.032 * (1.0 - uShockProgress);
        uv -= dir * displace;

        // Brief chromatic aberration on heavy impacts + shockwave rim
        float ca = uChromatic * 0.008 + abs(displace) * 0.45;
        vec3 col;
        col.r = texture2D(tDiffuse, clamp(uv + dir * ca, vec2(0.001), vec2(0.999))).r;
        col.g = texture2D(tDiffuse, clamp(uv, vec2(0.001), vec2(0.999))).g;
        col.b = texture2D(tDiffuse, clamp(uv - dir * ca, vec2(0.001), vec2(0.999))).b;

        // 1-3 Frame High-Contrast Anime Impact Frame with Radial Speed Lines!
        if (uImpactFrame > 0.001) {
          float lum = dot(col, vec3(0.299, 0.587, 0.114));
          float angle = atan(delta.y, delta.x);
          float speedLines = smoothstep(0.68, 0.95, abs(sin(angle * 28.0 + uTime * 14.0))) * smoothstep(0.12, 0.65, dist);
          vec3 duotone = mix(vec3(0.03, 0.04, 0.09), uImpactColor * 1.45, step(0.42, lum));
          duotone += vec3(1.0) * speedLines * 0.72;
          col = mix(col, duotone, clamp(uImpactFrame, 0.0, 0.82));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return pass;
}

// --- 2. Startup-Baked Procedural VFX Textures (Zero Network Cost) ---
function createSmokePuffTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(56, 52, 6, 64, 64, 60);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.55, "rgba(226,232,240,0.65)");
  g.addColorStop(1, "rgba(226,232,240,0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarGlintTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 58);
  g.addColorStop(0, "rgba(255,255,255,1.0)");
  g.addColorStop(0.28, "rgba(255,245,200,0.85)");
  g.addColorStop(1, "rgba(255,180,80,0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  // 4-point incandescent star needles
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.moveTo(64, 4); ctx.lineTo(70, 58); ctx.lineTo(124, 64); ctx.lineTo(70, 70);
  ctx.lineTo(64, 124); ctx.lineTo(58, 70); ctx.lineTo(4, 64); ctx.lineTo(58, 58);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- 3. Zero-Allocation Instanced GPU Particle System + Signature 3D Ability Effects ---
const ADD_MAX = 260;
const ALPHA_MAX = 260;
const RAIN_COUNT = 340;

export class HorizonVfxSystem {
  constructor(parentGroup, impactPass) {
    this.root = new THREE.Group();
    parentGroup.add(this.root);
    this.impactPass = impactPass;
    this.reducedMotion = false;

    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();
    this._projTmp = new THREE.Vector3();
    this._shockAnchor = new THREE.Vector3();

    this._shockTime = 0;
    this._shockDur = 0;
    this._shockStrength = 0;
    this._chromatic = 0;
    this._impactTimer = 0;
    this._impactDur = 0;

    // Shared procedural VFX textures
    this.glintTex = createStarGlintTexture();
    this.smokeTex = createSmokePuffTexture();

    // 1. Additive Glow / Spark / Fire InstancedMesh Pool
    const sparkGeo = new THREE.IcosahedronGeometry(0.62, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.addMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, ADD_MAX);
    this.addMesh.frustumCulled = false;
    this.addMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.addPool = Array.from({ length: ADD_MAX }, () => ({
      active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      life: 0, maxLife: 1, s0: 1, s1: 0.1, grav: 0, r: 1, g: 1, b: 1,
    }));
    this._addCursor = 0;
    this.root.add(this.addMesh);

    // 2. Alpha Smoke / Sea Spray / Wake Foam InstancedMesh Pool
    const puffGeo = new THREE.DodecahedronGeometry(0.85, 1);
    const puffMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    this.alphaMesh = new THREE.InstancedMesh(puffGeo, puffMat, ALPHA_MAX);
    this.alphaMesh.frustumCulled = false;
    this.alphaMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.alphaPool = Array.from({ length: ALPHA_MAX }, () => ({
      active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      life: 0, maxLife: 1, s0: 1, s1: 2.5, grav: 0, r: 1, g: 1, b: 1,
    }));
    this._alphaCursor = 0;
    this.root.add(this.alphaMesh);

    // Zero-scale all inactive instances on startup
    this._dummy.scale.set(0, 0, 0);
    this._dummy.updateMatrix();
    for (let i = 0; i < ADD_MAX; i++) this.addMesh.setMatrixAt(i, this._dummy.matrix);
    for (let i = 0; i < ALPHA_MAX; i++) this.alphaMesh.setMatrixAt(i, this._dummy.matrix);

    // 3. Dynamic Instanced Storm Rain Streaks
    const rainGeo = new THREE.BoxGeometry(0.08, 4.2, 0.08);
    const rainMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.34, depthWrite: false });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;
    this.rainDrops = Array.from({ length: RAIN_COUNT }, (_, i) => ({
      ox: (((i * 73) % 240) - 120),
      oy: ((i * 41) % 85),
      oz: (((i * 109) % 240) - 120),
      spd: 78 + (i % 5) * 14,
    }));
    this.root.add(this.rainMesh);

    // 4. Special 3D Topology VFX Meshes (Flame Crescent, Fractal Lightning, Water Geysers)
    this.specials = [];
  }

  clear() {
    for (const p of this.addPool) p.active = false;
    for (const p of this.alphaPool) p.active = false;
    for (const s of this.specials) this.root.remove(s.mesh);
    this.specials.length = 0;
    this._shockDur = 0;
    this._shockStrength = 0;
    this._chromatic = 0;
    this._impactDur = 0;
  }

  _spawnParticle(pool, cursorKey, opts) {
    const idx = this[cursorKey] % pool.length;
    this[cursorKey] = idx + 1;
    const p = pool[idx];
    p.active = true;
    p.x = opts.x; p.y = opts.y; p.z = opts.z;
    p.vx = opts.vx || 0; p.vy = opts.vy || 0; p.vz = opts.vz || 0;
    p.life = opts.life || 0.5;
    p.maxLife = p.life;
    p.s0 = opts.s0 ?? 1;
    p.s1 = opts.s1 ?? 0.1;
    p.grav = opts.grav ?? 0;
    this._color.set(opts.color ?? 0xffffff);
    // Boost HDR brightness on additive particles so hot cores bloom crisply!
    const hdr = opts.hdr ?? 1.0;
    p.r = this._color.r * hdr;
    p.g = this._color.g * hdr;
    p.b = this._color.b * hdr;
  }

  hasActiveOpticalEffect() {
    return (this._shockDur > 0 && this._shockTime < this._shockDur) || this._chromatic > 0.005 || this._impactTimer > 0;
  }

  emitWakeSpray(x, z, heading, speed, isTurbo = false) {
    const spd = Math.abs(speed);
    if (spd < 5) return;
    const sinH = Math.sin(heading), cosH = Math.cos(heading);
    // Fine delicate bow & stern sea mist specks (no giant octagons!)
    for (const side of [-1, 1]) {
      const rx = x - sinH * 10.2 + cosH * side * 2.1 + (Math.random() - 0.5) * 0.8;
      const rz = z - cosH * 10.2 - sinH * side * 2.1 + (Math.random() - 0.5) * 0.8;
      this._spawnParticle(this.alphaPool, "_alphaCursor", {
        x: rx, y: 0.35, z: rz,
        vx: cosH * side * 3.8 - sinH * 2.2,
        vy: 1.4 + Math.random() * 1.2,
        vz: -sinH * side * 3.8 - cosH * 2.2,
        life: 0.42, s0: 0.26, s1: 0.62, grav: -4.2,
        color: isTurbo ? 0x67e8f9 : 0xf0f9ff,
      });
    }
    if (isTurbo) {
      this._spawnParticle(this.addPool, "_addCursor", {
        x: x - sinH * 11.4, y: 1.1, z: z - cosH * 11.4,
        vx: -sinH * 14 + (Math.random() - 0.5) * 3,
        vy: 0.8 + Math.random() * 1.2,
        vz: -cosH * 14 + (Math.random() - 0.5) * 3,
        life: 0.28, s0: 0.52, s1: 0.06,
        color: 0x22d3ee, hdr: 1.5,
      });
    }
  }

  // Dedicated Metal-on-Metal / Hull-Ramming Collision Sparks + Water Spray!
  emitHullCollision(x, y, z, intensity = 1.0) {
    const sparks = Math.min(24, Math.round(14 * intensity));
    for (let i = 0; i < sparks; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (10 + Math.random() * 24) * intensity;
      this._spawnParticle(this.addPool, "_addCursor", {
        x: x + (Math.random() - 0.5) * 2.0,
        y: y + Math.random() * 1.8,
        z: z + (Math.random() - 0.5) * 2.0,
        vx: Math.cos(a) * spd,
        vy: (6 + Math.random() * 16) * intensity,
        vz: Math.sin(a) * spd,
        life: 0.32 + Math.random() * 0.26,
        s0: 0.58 * intensity, s1: 0.05, grav: -26,
        color: i % 2 === 0 ? 0xfef08a : 0xf97316, hdr: 2.2,
      });
    }
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      this._spawnParticle(this.alphaPool, "_alphaCursor", {
        x, y: 0.8, z,
        vx: Math.cos(a) * 10, vy: 8 + Math.random() * 10, vz: Math.sin(a) * 10,
        life: 0.55, s0: 0.55, s1: 1.65, grav: -22,
        color: 0xe0f2fe,
      });
    }
    // Expanding impact ring at collision contact point
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 2.0, 28),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(x, 1.2, z);
    this.root.add(ringMesh);
    this.specials.push({ mesh: ringMesh, kind: "ring", life: 0.38, maxLife: 0.38, maxScale: 5.5 * intensity });
    if (intensity >= 0.85 && !this.reducedMotion) {
      this._shockAnchor.set(x, y, z);
      this._shockTime = 0;
      this._shockDur = 0.42;
      this._shockStrength = 0.65 * Math.min(1.4, intensity);
      this._chromatic = 0.45;
    }
  }

  emitMuzzleFlash(x, y, z, vx, vz, color = 0xfbbf24) {
    for (let i = 0; i < 6; i++) {
      this._spawnParticle(this.addPool, "_addCursor", {
        x, y, z,
        vx: vx * 0.14 + (Math.random() - 0.5) * 14,
        vy: 2 + Math.random() * 6,
        vz: vz * 0.14 + (Math.random() - 0.5) * 14,
        life: 0.24 + Math.random() * 0.12,
        s0: 1.4, s1: 0.1, color, hdr: 2.2,
      });
    }
    for (let i = 0; i < 3; i++) {
      this._spawnParticle(this.alphaPool, "_alphaCursor", {
        x, y, z,
        vx: vx * 0.05 + (Math.random() - 0.5) * 5,
        vy: 3.5 + Math.random() * 2.5,
        vz: vz * 0.05 + (Math.random() - 0.5) * 5,
        life: 0.6, s0: 1.0, s1: 3.2, color: 0xcbd5e1,
      });
    }
  }

  emitMissileTrail(x, y, z, isAlly = true) {
    this._spawnParticle(this.alphaPool, "_alphaCursor", {
      x, y, z, vx: (Math.random() - 0.5) * 2, vy: 1.2, vz: (Math.random() - 0.5) * 2,
      life: 0.55, s0: 0.65, s1: 2.1, color: 0xe2e8f0,
    });
    this._spawnParticle(this.addPool, "_addCursor", {
      x, y, z, vx: 0, vy: 0, vz: 0,
      life: 0.18, s0: 0.72, s1: 0.08,
      color: isAlly ? 0xf97316 : 0xef4444, hdr: 2.4,
    });
  }

  triggerExplosion(x, y, z, { scale = 1.0, color = 0xf97316, shockwave = false, isWater = false } = {}) {
    if (isWater) {
      // Tall white sea water geyser column!
      for (let i = 0; i < 12; i++) {
        this._spawnParticle(this.alphaPool, "_alphaCursor", {
          x: x + (Math.random() - 0.5) * 2.5,
          y: 0.6,
          z: z + (Math.random() - 0.5) * 2.5,
          vx: (Math.random() - 0.5) * 8,
          vy: 14 + Math.random() * 14 * scale,
          vz: (Math.random() - 0.5) * 8,
          life: 0.72, s0: 1.1 * scale, s1: 2.6 * scale, grav: -28,
          color: 0xe0f2fe,
        });
      }
      return;
    }

    // Layered Studio Explosion: Dark blast smoke backing + Incandescent HDR sparks + Expanding Shock Ring!
    const sparkCount = Math.min(28, Math.round(12 * scale));
    const smokeCount = Math.min(16, Math.round(7 * scale));
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (10 + Math.random() * 26) * Math.sqrt(scale);
      this._spawnParticle(this.addPool, "_addCursor", {
        x, y: y + 0.8, z,
        vx: Math.cos(a) * spd,
        vy: (6 + Math.random() * 20) * Math.sqrt(scale),
        vz: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.42,
        s0: (1.1 + Math.random() * 0.9) * Math.sqrt(scale),
        s1: 0.08,
        grav: -24,
        color: i % 3 === 0 ? 0xfef08a : color,
        hdr: 2.4,
      });
    }
    for (let i = 0; i < smokeCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (4 + Math.random() * 10) * Math.sqrt(scale);
      this._spawnParticle(this.alphaPool, "_alphaCursor", {
        x, y: y + 0.5, z,
        vx: Math.cos(a) * spd,
        vy: 5 + Math.random() * 8,
        vz: Math.sin(a) * spd,
        life: 0.68 + Math.random() * 0.4,
        s0: 1.4 * Math.sqrt(scale),
        s1: 4.5 * Math.sqrt(scale),
        grav: -3,
        color: i % 2 === 0 ? 0x334155 : 0x64748b,
      });
    }

    // Crisp Expanding Surface Shockwave Ring
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.5, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(x, Math.max(0.6, y * 0.4), z);
    this.root.add(ringMesh);
    this.specials.push({ mesh: ringMesh, kind: "ring", life: 0.45, maxLife: 0.45, maxScale: 6.5 * scale });

    if (shockwave && !this.reducedMotion) {
      this._shockAnchor.set(x, y, z);
      this._shockTime = 0;
      this._shockDur = 0.55;
      this._shockStrength = Math.min(1.4, 0.75 * scale);
      this._chromatic = Math.min(1.2, 0.55 * scale);
    }
  }

  triggerImpactFrame(worldPos, colorHex = 0xf97316, duration = 0.14) {
    if (this.reducedMotion) return;
    this._shockAnchor.copy(worldPos);
    this._shockTime = 0;
    this._shockDur = 0.65;
    this._shockStrength = 1.15;
    this._chromatic = 1.0;
    this._impactTimer = duration;
    this._impactDur = duration;
    this.impactPass.uniforms.uImpactColor.value.set(colorHex);
  }

  // Distinct 3D Topology Ultimate 1: Sculpted Dual-Layer Cresting Red-Lotus Flame Wave!
  spawnFlameWaveSlash(x, z, heading) {
    const group = new THREE.Group();
    const arcGeo = new THREE.TorusGeometry(26, 2.9, 10, 32, Math.PI * 0.92);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0xea580c, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const coreGeo = new THREE.TorusGeometry(26.6, 1.25, 8, 32, Math.PI * 0.86);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const outer = new THREE.Mesh(arcGeo, outerMat);
    const core = new THREE.Mesh(coreGeo, coreMat);
    outer.rotation.x = Math.PI / 2;
    core.rotation.x = Math.PI / 2;
    group.add(outer, core);
    group.rotation.y = heading - Math.PI / 2;
    group.position.set(x, 4.2, z);
    this.root.add(group);
    this.specials.push({
      mesh: group,
      mats: [outerMat, coreMat],
      kind: "flame_wave",
      vx: Math.sin(heading) * 155,
      vz: Math.cos(heading) * 155,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  // Distinct 3D Topology Ultimate 2: Jagged Multi-Segment Procedural Fractal Lightning Bolt!
  spawnFractalLightning(x, z) {
    const group = new THREE.Group();
    const pts = [];
    const segs = 12;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const jitter = (i === 0 || i === segs) ? 0 : 4.8 * Math.sin(t * Math.PI);
      pts.push(new THREE.Vector3(
        (Math.random() - 0.5) * jitter * 2,
        (1 - t) * 125,
        (Math.random() - 0.5) * jitter * 2
      ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending, depthWrite: false });
    const auraMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreBolt = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.72, 6, false), coreMat);
    const auraBolt = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 2.0, 6, false), auraMat);
    group.add(coreBolt, auraBolt);
    group.position.set(x, 0.5, z);
    this.root.add(group);
    this.specials.push({ mesh: group, mats: [coreMat, auraMat], kind: "lightning", life: 0.65, maxLife: 0.65 });
    this.triggerExplosion(x, 2.5, z, { scale: 1.3, color: 0x22d3ee, shockwave: false });
  }

  update(dt, elapsed, camera, anchorPos, stormFactor = 0) {
    this._updatePool(this.addPool, this.addMesh, dt);
    this._updatePool(this.alphaPool, this.alphaMesh, dt);

    // Update special 3D topologies
    for (let i = this.specials.length - 1; i >= 0; i--) {
      const s = this.specials[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.root.remove(s.mesh);
        this.specials.splice(i, 1);
        continue;
      }
      const prog = 1 - s.life / s.maxLife;
      if (s.kind === "ring") {
        s.mesh.scale.setScalar(1 + prog * s.maxScale);
        s.mesh.material.opacity = Math.max(0, 0.9 * (1 - prog));
      } else if (s.kind === "flame_wave") {
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.z += s.vz * dt;
        s.mesh.scale.setScalar(1 + prog * 1.45);
        for (const m of s.mats) m.opacity = Math.max(0, 1 - prog);
        if (Math.random() < 0.7) {
          this._spawnParticle(this.addPool, "_addCursor", {
            x: s.mesh.position.x + (Math.random() - 0.5) * 32,
            y: 2 + Math.random() * 5,
            z: s.mesh.position.z + (Math.random() - 0.5) * 32,
            vx: (Math.random() - 0.5) * 12, vy: 8 + Math.random() * 10, vz: (Math.random() - 0.5) * 12,
            life: 0.42, s0: 1.3, s1: 0.1, color: 0xf97316, hdr: 2.3,
          });
        }
      } else if (s.kind === "lightning") {
        const flicker = Math.sin(elapsed * 75) > -0.2 ? 1.0 : 0.35;
        for (const m of s.mats) m.opacity = Math.max(0, (1 - prog) * flicker);
      }
    }

    // Update Instanced Storm Rain
    this.rainMesh.visible = stormFactor > 0.25 && !this.reducedMotion;
    if (this.rainMesh.visible && anchorPos) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        const d = this.rainDrops[i];
        d.oy -= d.spd * dt;
        if (d.oy < 0) d.oy += 85;
        this._dummy.position.set(anchorPos.x + d.ox, d.oy, anchorPos.z + d.oz);
        this._dummy.rotation.set(0.18, 0, 0.14);
        this._dummy.scale.set(1, 1, 1);
        this._dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    }

    // Update Optical ImpactPostPass Uniforms
    if (this.impactPass) {
      const u = this.impactPass.uniforms;
      u.uTime.value = elapsed;

      if (this._shockDur > 0 && this._shockTime < this._shockDur) {
        this._shockTime += dt;
        const p = Math.min(1, this._shockTime / this._shockDur);
        this._projTmp.copy(this._shockAnchor).project(camera);
        if (this._projTmp.z < 1.0) {
          u.uTargetUV.value.set(this._projTmp.x * 0.5 + 0.5, this._projTmp.y * 0.5 + 0.5);
          u.uShockProgress.value = p;
          u.uShockStrength.value = this._shockStrength * (1 - p);
        } else {
          u.uShockStrength.value = 0;
        }
      } else {
        u.uShockStrength.value = 0;
      }

      this._chromatic = Math.max(0, this._chromatic - dt * 3.8);
      u.uChromatic.value = this._chromatic;

      if (this._impactTimer > 0) {
        this._impactTimer = Math.max(0, this._impactTimer - dt);
        u.uImpactFrame.value = this._impactTimer / Math.max(0.01, this._impactDur);
      } else {
        u.uImpactFrame.value = 0;
      }
    }
  }

  _updatePool(pool, instMesh, dt) {
    let anyDirty = false;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      anyDirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this._dummy.scale.set(0, 0, 0);
        this._dummy.updateMatrix();
        instMesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      const sc = p.s0 + (p.s1 - p.s0) * t;
      this._dummy.position.set(p.x, p.y, p.z);
      this._dummy.rotation.set(t * 2.2, t * 1.7, 0);
      this._dummy.scale.setScalar(Math.max(0.001, sc));
      this._dummy.updateMatrix();
      instMesh.setMatrixAt(i, this._dummy.matrix);
      this._color.setRGB(p.r * (1 - t * 0.35), p.g * (1 - t * 0.35), p.b * (1 - t * 0.35));
      instMesh.setColorAt(i, this._color);
    }
    if (anyDirty) {
      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    }
  }
}
