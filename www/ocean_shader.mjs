// Custom GLSL Dual-Style Ocean & Sky Dome Shaders (Three.js r187 — Razor-Sharp Per-Pixel Micro-Wave Normals!)
// Eliminates blurry low-res vertex interpolation with 4-octave analytical fragment-level ripple normals.
import * as THREE from "three";

export function createDualStyleOcean() {
  const uniforms = {
    uTime: { value: 0 },
    uStyle: { value: 0.0 },   // 0 = Anime Cel-Shaded, 1 = Realistic Modern Naval
    uWeather: { value: 0.0 }, // 0 = Clear, 1 = Sunset, 2 = Storm
    uSunDir: { value: new THREE.Vector3(0.45, 0.58, -0.68).normalize() },
    uWaveAmp: { value: 1.0 },
  };

  const vertexShader = /* glsl */ `
    uniform float uTime;
    uniform float uWaveAmp;
    varying vec3 vWorldPos;
    varying vec3 vNormalW;
    varying float vWaveCrest;

    void main() {
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      float t = uTime * 1.45;
      float w1 = sin(worldPos.x * 0.036 + t) * cos(worldPos.z * 0.028 + t * 0.85);
      float w2 = sin((worldPos.x * 0.055 - worldPos.z * 0.048) + t * 1.35) * 0.55;
      float w3 = cos(worldPos.z * 0.092 - t * 1.75) * 0.25;
      float h = (w1 + w2 + w3) * 1.1 * uWaveAmp;

      float dx = (cos(worldPos.x * 0.036 + t) * 0.036 * cos(worldPos.z * 0.028 + t * 0.85)
                + cos((worldPos.x * 0.055 - worldPos.z * 0.048) + t * 1.35) * 0.055 * 0.55) * 1.1 * uWaveAmp;
      float dz = (-sin(worldPos.x * 0.036 + t) * sin(worldPos.z * 0.028 + t * 0.85) * 0.028
                - cos((worldPos.x * 0.055 - worldPos.z * 0.048) + t * 1.35) * 0.048 * 0.55
                - sin(worldPos.z * 0.092 - t * 1.75) * 0.092 * 0.25) * 1.1 * uWaveAmp;

      worldPos.y += h;
      vWorldPos = worldPos.xyz;
      vNormalW = normalize(vec3(-dx, 1.0, -dz) + vec3(0.0, 1e-5, 0.0));
      vWaveCrest = clamp((h / max(0.25, uWaveAmp)) * 0.5 + 0.5, 0.0, 1.0);
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform float uTime;
    uniform float uStyle;
    uniform float uWeather;
    uniform vec3 uSunDir;
    varying vec3 vWorldPos;
    varying vec3 vNormalW;
    varying float vWaveCrest;

    vec3 srgbToLinear(vec3 c) {
      return pow(max(c, vec3(0.0001)), vec3(2.2));
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise2D(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    // Crisp multi-octave water height for per-pixel normal perturbation (eliminates blurry vertex ocean!)
    float waterRippleH(vec2 p, float t) {
      float h = 0.0;
      h += noise2D(p * 0.22 + vec2(t * 0.55, -t * 0.38)) * 0.52;
      h += noise2D(p * 0.58 + vec2(-t * 0.85, t * 0.62)) * 0.28;
      h += noise2D(p * 1.45 + vec2(t * 1.25, t * 0.95)) * 0.14;
      h += noise2D(p * 3.10 + vec2(-t * 1.60, -t * 1.15)) * 0.06;
      return h;
    }

    vec3 computeSharpNormal(vec2 xz, vec3 baseN, float t, float detailAmp) {
      float eps = 0.35;
      float hC = waterRippleH(xz, t);
      float hX = waterRippleH(xz + vec2(eps, 0.0), t);
      float hZ = waterRippleH(xz + vec2(0.0, eps), t);
      vec3 rippleN = vec3((hC - hX) * detailAmp, 1.0, (hC - hZ) * detailAmp);
      return normalize(baseN + vec3(rippleN.x, 0.0, rippleN.z));
    }

    float cellularFoam(vec2 uv) {
      vec2 gv = fract(uv) - 0.5;
      vec2 id = floor(uv);
      float minD = 1.0;
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec2 offs = vec2(float(x), float(y));
          float n = hash21(id + offs);
          vec2 p = offs + sin(vec2(n * 6.283, n * 12.56) + uTime * 0.9) * 0.36;
          minD = min(minD, length(gv - p));
        }
      }
      return smoothstep(0.50, 0.63, minD);
    }

    void main() {
      float camDist = length(cameraPosition - vWorldPos);
      // Fade micro-normal gently far away to avoid moire shimmering while staying razor-sharp near camera
      float nearDetail = 1.0 - smoothstep(140.0, 420.0, camDist);
      vec3 N = computeSharpNormal(vWorldPos.xz, normalize(vNormalW), uTime, mix(0.85, 1.95, uStyle) * (0.35 + 0.65 * nearDetail));

      vec3 V = normalize(cameraPosition - vWorldPos + vec3(1e-5));
      vec3 L = normalize(uSunDir + vec3(1e-5));
      vec3 H = normalize(L + V + vec3(1e-5));

      float ndotl = max(dot(N, L), 0.0);
      float ndoth = max(dot(N, H), 0.0);
      float fresnel = pow(max(0.0001, 1.0 - max(dot(N, V), 0.0)), 4.5);
      float distFog = smoothstep(380.0, 1050.0, camDist);

      float wSunset = clamp(1.0 - abs(uWeather - 1.0), 0.0, 1.0);
      float wStorm  = clamp(uWeather - 1.0, 0.0, 1.0);

      // --- 1. ANIME CEL-SHADED OCEAN (Crisp layered bands + clean foam edges) ---
      float rippleVal = waterRippleH(vWorldPos.xz, uTime);
      float crest = clamp(vWaveCrest * 0.72 + rippleVal * 0.42, 0.0, 1.0);

      vec3 animeDeep = mix(vec3(0.01, 0.22, 0.58), vec3(0.06, 0.12, 0.34), wSunset);
      animeDeep = mix(animeDeep, vec3(0.02, 0.08, 0.18), wStorm);
      vec3 animeMid  = mix(vec3(0.02, 0.48, 0.82), vec3(0.14, 0.32, 0.58), wSunset);
      animeMid  = mix(animeMid,  vec3(0.05, 0.21, 0.34), wStorm);
      vec3 animeGlow = mix(vec3(0.06, 0.74, 0.88), vec3(0.92, 0.50, 0.24), wSunset * 0.62);
      animeGlow = mix(animeGlow, vec3(0.15, 0.40, 0.52), wStorm);

      float band = smoothstep(0.36, 0.39, crest) * 0.55 + smoothstep(0.64, 0.67, crest) * 0.45;
      vec3 animeCol = mix(animeDeep, animeMid, band);
      animeCol = mix(animeCol, animeGlow, smoothstep(0.70, 0.76, crest) * 0.48);

      float foamLattice = cellularFoam(vWorldPos.xz * 0.095 + vec2(uTime * 0.07, -uTime * 0.05));
      float crestFoam = smoothstep(0.78 - wStorm * 0.12, 0.84, crest) * 0.75;
      float animeSpec = smoothstep(0.965, 0.982, ndoth);
      vec3 specTint = mix(vec3(0.95, 0.99, 1.0), vec3(1.0, 0.84, 0.48), wSunset);
      animeCol = mix(animeCol, specTint, clamp(foamLattice * 0.26 * nearDetail + crestFoam * 0.55 + animeSpec * 0.82, 0.0, 0.88));

      vec3 animeHori = mix(vec3(0.38, 0.74, 0.94), vec3(0.92, 0.52, 0.32), wSunset);
      animeHori = mix(animeHori, vec3(0.14, 0.22, 0.32), wStorm);
      animeCol = mix(animeCol, animeHori, distFog * 0.78);
      vec3 animeLinear = srgbToLinear(animeCol);

      // --- 2. REALISTIC MODERN NAVAL OCEAN (Razor-sharp micro-ripples, deep indigo troughs, crisp glints!) ---
      vec3 realDeep = mix(vec3(0.012, 0.062, 0.145), vec3(0.025, 0.045, 0.105), wSunset);
      realDeep = mix(realDeep, vec3(0.008, 0.032, 0.068), wStorm);
      vec3 realShallow = mix(vec3(0.025, 0.175, 0.295), vec3(0.12, 0.13, 0.19), wSunset);
      realShallow = mix(realShallow, vec3(0.035, 0.105, 0.165), wStorm);
      vec3 skyRefl = mix(vec3(0.24, 0.42, 0.62), vec3(0.78, 0.38, 0.20), wSunset);
      skyRefl = mix(skyRefl, vec3(0.14, 0.20, 0.28), wStorm);

      // Crisp trough-to-crest + sharp micro-facet lighting
      vec3 realCol = mix(realDeep, realShallow, clamp(crest * 0.62 + ndotl * 0.42, 0.0, 1.0));
      realCol = mix(realCol, skyRefl, fresnel * 0.58);
      // Crisp whitecap foam ridges driven by per-pixel ripple noise
      float whitecap = smoothstep(0.76 - wStorm * 0.14, 0.84, crest) * smoothstep(0.45, 0.78, rippleVal);
      realCol = mix(realCol, vec3(0.88, 0.94, 0.99), whitecap * (0.55 + wStorm * 0.32));

      vec3 realHori = mix(vec3(0.20, 0.33, 0.48), vec3(0.54, 0.30, 0.22), wSunset);
      realHori = mix(realHori, vec3(0.11, 0.16, 0.23), wStorm);
      realCol = mix(realCol, realHori, distFog * 0.78);

      vec3 realLinear = srgbToLinear(realCol);
      // Pinpoint sharp sun glitter ONLY (no wide blurry smear!)
      float sharpGlint = pow(max(0.0001, ndoth), 320.0) * (1.85 - wStorm * 1.2);
      vec3 sunCol = mix(vec3(1.0, 0.94, 0.80), vec3(1.3, 0.65, 0.25), wSunset);
      realLinear += sunCol * sharpGlint;

      vec3 finalLinear = mix(animeLinear, realLinear, clamp(uStyle, 0.0, 1.0));
      gl_FragColor = vec4(min(finalLinear, vec3(3.0)), 1.0);
    }
  `;

  const geo = new THREE.PlaneGeometry(1600, 1600, 128, 128);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0;
  return { mesh, uniforms };
}

export function createDualStyleSkyDome() {
  const uniforms = {
    uStyle: { value: 0.0 },
    uWeather: { value: 0.0 },
    uSunDir: { value: new THREE.Vector3(0.45, 0.58, -0.68).normalize() },
    uFlash: { value: 0.0 },
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position + vec3(0.0, 1e-5, 0.0));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uStyle;
      uniform float uWeather;
      uniform vec3 uSunDir;
      uniform float uFlash;
      varying vec3 vDir;

      vec3 srgbToLinear(vec3 c) {
        return pow(max(c, vec3(0.0001)), vec3(2.2));
      }

      void main() {
        vec3 d = normalize(vDir + vec3(0.0, 1e-5, 0.0));
        float h = clamp(d.y * 0.95 + 0.12, 0.0001, 1.0);
        float sunAmt = max(dot(d, normalize(uSunDir + vec3(1e-5))), 0.0);

        float wSunset = clamp(1.0 - abs(uWeather - 1.0), 0.0, 1.0);
        float wStorm  = clamp(uWeather - 1.0, 0.0, 1.0);

        vec3 animeTop = mix(vec3(0.05, 0.34, 0.88), vec3(0.14, 0.12, 0.36), wSunset);
        animeTop = mix(animeTop, vec3(0.06, 0.10, 0.18), wStorm);
        vec3 animeHorizon = mix(vec3(0.42, 0.78, 0.96), vec3(0.95, 0.50, 0.28), wSunset);
        animeHorizon = mix(animeHorizon, vec3(0.16, 0.23, 0.33), wStorm);

        vec3 animeSky = srgbToLinear(mix(animeHorizon, animeTop, pow(h, 0.65)));
        vec3 sunGlowCol = mix(vec3(1.2, 1.1, 0.78), vec3(1.8, 0.75, 0.30), wSunset);
        animeSky += sunGlowCol * smoothstep(0.995, 0.999, sunAmt) * (1.0 - wStorm * 0.9);
        animeSky += vec3(0.18, 0.14, 0.09) * pow(max(0.0001, sunAmt), 28.0) * (1.0 - wStorm * 0.85);

        vec3 realTop = mix(vec3(0.06, 0.14, 0.27), vec3(0.10, 0.08, 0.20), wSunset);
        realTop = mix(realTop, vec3(0.04, 0.07, 0.12), wStorm);
        vec3 realHorizon = mix(vec3(0.24, 0.36, 0.50), vec3(0.72, 0.34, 0.22), wSunset);
        realHorizon = mix(realHorizon, vec3(0.12, 0.17, 0.24), wStorm);

        vec3 realSky = srgbToLinear(mix(realHorizon, realTop, pow(h, 0.72)));
        realSky += sunGlowCol * 1.05 * pow(max(0.0001, sunAmt), 420.0) * (1.0 - wStorm * 0.95);
        realSky += vec3(0.16, 0.12, 0.08) * pow(max(0.0001, sunAmt), 24.0) * (1.0 - wStorm * 0.85);

        vec3 finalSky = mix(animeSky, realSky, clamp(uStyle, 0.0, 1.0));
        finalSky += vec3(0.50, 0.68, 0.95) * uFlash * 0.60;
        gl_FragColor = vec4(min(finalSky, vec3(3.0)), 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(950, 28, 18), skyMat);
  return { dome, uniforms };
}

export function createStylizedClouds(sceneGroup) {
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x000000,
    roughness: 0.95,
    metalness: 0.0,
  });

  for (let i = 0; i < 22; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const r = 12 + ((i * 7 + p * 5) % 14);
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
      puff.position.set((p - puffs / 2) * 14, (p % 2) * 4, ((p * 3) % 5) * 3);
      puff.scale.set(1.4, 0.68, 1.0);
      cg.add(puff);
    }
    const ang = (i / 22) * Math.PI * 2;
    const dist = 290 + (i % 4) * 125;
    cg.position.set(Math.cos(ang) * dist, 128 + (i % 3) * 28, Math.sin(ang) * dist);
    sceneGroup.add(cg);
    clouds.push({ group: cg, speed: 2.5 + (i % 5) * 0.9, mat: cloudMat });
  }
  return clouds;
}
