import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Sky } from "three/addons/objects/Sky.js";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function hash2d(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function heightToNormalTexture(heightCanvas, strength = 2.2, repeatX = 1, repeatY = 1, maxAniso = 4) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext("2d").getImageData(0, 0, w, h).data;
  const outC = makeCanvas(w, h);
  const outCtx = outC.getContext("2d");
  const dstImg = outCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const u = sample(x, y - 1);
      const d = sample(x, y + 1);
      const dx = (l - r) * strength;
      const dy = (u - d) * strength;
      const len = Math.hypot(dx, dy, 1.0);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round(((1.0 / len) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dstImg, 0, 0);

  const tex = new THREE.CanvasTexture(outC);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function finalizeTex(canvas, { srgb = true, repeatX = 1, repeatY = 1, maxAniso = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildAsphaltMaps(isWet, maxAniso, S) {
  const colC = makeCanvas(S, S);
  const hgtC = makeCanvas(S, S);
  const rghC = makeCanvas(S, S);
  const cCtx = colC.getContext("2d");
  const hCtx = hgtC.getContext("2d");
  const rCtx = rghC.getContext("2d");

  cCtx.fillStyle = isWet ? "#21252b" : "#34373c";
  cCtx.fillRect(0, 0, S, S);
  hCtx.fillStyle = "#808080";
  hCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = isWet ? "#9c9c9c" : "#d8d8d8";
  rCtx.fillRect(0, 0, S, S);

  const specks = S * 18;
  for (let i = 0; i < specks; i++) {
    const x = Math.floor(hash2d(i, 1.3) * S);
    const y = Math.floor(hash2d(i, 7.9) * S);
    const v = Math.floor(hash2d(x, y) * 38);
    cCtx.fillStyle = `rgb(${28 + v},${31 + v},${35 + v})`;
    cCtx.fillRect(x, y, 2, 2);
    const hv = 100 + Math.floor(hash2d(x + 3, y + 5) * 65);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, y, 2, 2);
  }

  cCtx.strokeStyle = "rgba(12,14,18,0.65)";
  hCtx.strokeStyle = "#303030";
  cCtx.lineWidth = 2;
  hCtx.lineWidth = 3;
  cCtx.strokeRect(1, 1, S - 2, S - 2);
  hCtx.strokeRect(1, 1, S - 2, S - 2);

  const puddleCount = isWet ? 7 : 3;
  for (let p = 0; p < puddleCount; p++) {
    const px = hash2d(p * 11, 2.1) * S;
    const py = hash2d(p * 17, 5.7) * S;
    const pr = (isWet ? 0.14 : 0.08) * S + hash2d(p, 9.4) * S * 0.12;
    const gR = rCtx.createRadialGradient(px, py, pr * 0.15, px, py, pr);
    gR.addColorStop(0, isWet ? "#141414" : "#686868");
    gR.addColorStop(1, "rgba(180,180,180,0)");
    rCtx.fillStyle = gR;
    rCtx.beginPath();
    rCtx.arc(px, py, pr, 0, Math.PI * 2);
    rCtx.fill();
  }

  return {
    map: finalizeTex(colC, { srgb: true, repeatX: 16, repeatY: 16, maxAniso }),
    normalMap: heightToNormalTexture(hgtC, 2.0, 16, 16, maxAniso),
    roughnessMap: finalizeTex(rghC, { srgb: false, repeatX: 16, repeatY: 16, maxAniso }),
  };
}

function buildConcreteMaps(baseHex, maxAniso, S, repX = 2, repY = 2) {
  const colC = makeCanvas(S, S);
  const hgtC = makeCanvas(S, S);
  const cCtx = colC.getContext("2d");
  const hCtx = hgtC.getContext("2d");

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, S, S);
  hCtx.fillStyle = "#888888";
  hCtx.fillRect(0, 0, S, S);

  for (let i = 0; i < S * 8; i++) {
    const x = hash2d(i, 3.1) * S;
    const y = hash2d(i, 8.2) * S;
    const sz = 2 + hash2d(i, 4.7) * 6;
    const dark = hash2d(x, y) > 0.5;
    cCtx.fillStyle = dark ? "rgba(15,18,22,0.08)" : "rgba(240,235,225,0.05)";
    cCtx.fillRect(x, y, sz, sz);
    const hv = dark ? 112 : 148;
    hCtx.fillStyle = `rgba(${hv},${hv},${hv},0.35)`;
    hCtx.fillRect(x, y, sz, sz);
  }

  const step = S / 4;
  cCtx.strokeStyle = "rgba(18,20,24,0.42)";
  hCtx.strokeStyle = "#3c3c3c";
  cCtx.lineWidth = 2;
  hCtx.lineWidth = 3;
  for (let g = 0; g <= S; g += step) {
    cCtx.beginPath(); cCtx.moveTo(g, 0); cCtx.lineTo(g, S); cCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(g, 0); hCtx.lineTo(g, S); hCtx.stroke();
    cCtx.beginPath(); cCtx.moveTo(0, g); cCtx.lineTo(S, g); cCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(0, g); hCtx.lineTo(S, g); hCtx.stroke();

    const grd = cCtx.createLinearGradient(0, g, 0, g + step * 0.35);
    grd.addColorStop(0, "rgba(18,16,14,0.26)");
    grd.addColorStop(1, "rgba(18,16,14,0)");
    cCtx.fillStyle = grd;
    cCtx.fillRect(0, g, S, step * 0.35);
  }

  return {
    map: finalizeTex(colC, { srgb: true, repeatX: repX, repeatY: repY, maxAniso }),
    normalMap: heightToNormalTexture(hgtC, 2.5, repX, repY, maxAniso),
  };
}

function buildCorrugatedSteelMaps(baseHex, stencil, maxAniso, S) {
  const colC = makeCanvas(S, S);
  const hgtC = makeCanvas(S, S);
  const cCtx = colC.getContext("2d");
  const hCtx = hgtC.getContext("2d");

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x++) {
    const wave = Math.sin((x / S) * Math.PI * 2 * 16);
    const hv = Math.round(128 + wave * 92);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(x, 0, 1, S);
    cCtx.fillStyle = wave > 0 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.18)";
    cCtx.fillRect(x, 0, 1, S);
  }
  cCtx.fillStyle = "rgba(82,42,24,0.42)";
  cCtx.fillRect(0, S - S * 0.08, S, S * 0.08);
  if (stencil) {
    cCtx.fillStyle = "rgba(235,235,225,0.72)";
    cCtx.font = `900 ${Math.round(S * 0.09)}px monospace`;
    cCtx.fillText(stencil, S * 0.08, S * 0.28);
  }

  return {
    map: finalizeTex(colC, { srgb: true, repeatX: 1, repeatY: 1, maxAniso }),
    normalMap: heightToNormalTexture(hgtC, 3.2, 1, 1, maxAniso),
  };
}

function buildGunmetalMaps(maxAniso) {
  const S = 128;
  const colC = makeCanvas(S, S);
  const hgtC = makeCanvas(S, S);
  const cCtx = colC.getContext("2d");
  const hCtx = hgtC.getContext("2d");

  cCtx.fillStyle = "#2b3038";
  cCtx.fillRect(0, 0, S, S);
  hCtx.fillStyle = "#808080";
  hCtx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y++) {
    const v = Math.floor(hash2d(y, 4.2) * 20);
    cCtx.fillStyle = `rgb(${36 + v},${40 + v},${46 + v})`;
    cCtx.fillRect(0, y, S, 1);
    const hv = 115 + Math.floor(hash2d(y, 9.1) * 26);
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(0, y, S, 1);
  }
  return {
    map: finalizeTex(colC, { srgb: true, repeatX: 2, repeatY: 2, maxAniso }),
    normalMap: heightToNormalTexture(hgtC, 1.2, 2, 2, maxAniso),
  };
}

function buildWoodCrateMaps(maxAniso) {
  const S = 128;
  const colC = makeCanvas(S, S);
  const hgtC = makeCanvas(S, S);
  const cCtx = colC.getContext("2d");
  const hCtx = hgtC.getContext("2d");

  cCtx.fillStyle = "#6c5338";
  cCtx.fillRect(0, 0, S, S);
  hCtx.fillStyle = "#909090";
  hCtx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 2) {
    const g = Math.floor(hash2d(y, 1.9) * 18);
    cCtx.fillStyle = `rgb(${98 + g},${74 + g},${48 + g})`;
    cCtx.fillRect(0, y, S, 2);
  }
  cCtx.strokeStyle = "#302216";
  hCtx.strokeStyle = "#252525";
  cCtx.lineWidth = 3;
  hCtx.lineWidth = 3;
  for (let p = 32; p < S; p += 32) {
    cCtx.beginPath(); cCtx.moveTo(0, p); cCtx.lineTo(S, p); cCtx.stroke();
    hCtx.beginPath(); hCtx.moveTo(0, p); hCtx.lineTo(S, p); hCtx.stroke();
  }
  cCtx.lineWidth = 10;
  cCtx.strokeStyle = "#533d28";
  cCtx.strokeRect(5, 5, S - 10, S - 10);

  return {
    map: finalizeTex(colC, { srgb: true, repeatX: 1, repeatY: 1, maxAniso }),
    normalMap: heightToNormalTexture(hgtC, 2.2, 1, 1, maxAniso),
  };
}

let cachedEnvTex = null;

export function setupAtmosphericSkyAndIBL(renderer, scene, weatherCfg) {
  const sky = new Sky();
  sky.scale.setScalar(1200);
  const u = sky.material.uniforms;
  u.turbidity.value = weatherCfg.turbidity;
  u.rayleigh.value = weatherCfg.rayleigh;
  u.mieCoefficient.value = weatherCfg.mieCoefficient;
  u.mieDirectionalG.value = weatherCfg.mieDirectionalG;

  const phi = THREE.MathUtils.degToRad(90 - weatherCfg.sunElevation);
  const theta = THREE.MathUtils.degToRad(weatherCfg.sunAzimuth);
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
  u.sunPosition.value.copy(sunDir);

  if (weatherCfg.id === "rain_night") {
    scene.background = new THREE.Color("#0d1522");
  } else {
    scene.background = null;
    scene.add(sky);
  }

  scene.fog = new THREE.FogExp2(weatherCfg.fogColor, weatherCfg.fogDensity);
  renderer.toneMappingExposure = weatherCfg.exposure;

  // Bake PMREM IBL ONCE and reuse across missions so iOS VRAM never spikes!
  if (!cachedEnvTex) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    cachedEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }
  scene.environment = cachedEnvTex;
  scene.environmentIntensity = weatherCfg.id === "rain_night" ? 0.55 : 0.85;

  return { sky, sunDir, envTex: cachedEnvTex };
}

const matCache = new Map();

export function createPbrMaterialLibrary(renderer, weatherCfg, isMobile = false) {
  const key = `${weatherCfg.rain ? "wet" : "dry"}_${isMobile ? "mob" : "desk"}`;
  if (matCache.has(key)) return matCache.get(key);

  const maxAniso = Math.min(isMobile ? 4 : 8, renderer.capabilities.getMaxAnisotropy?.() || 4);
  const S = isMobile ? 256 : 512;
  const isWet = !!weatherCfg.rain;

  const asphaltMaps = buildAsphaltMaps(isWet, maxAniso, S);
  const concreteMaps = buildConcreteMaps("#7c7a74", maxAniso, S, 2, 2);
  const bunkerMaps = buildConcreteMaps("#666a6d", maxAniso, S, 1, 1);
  const stuccoMaps = buildConcreteMaps("#9d8c73", maxAniso, S, 2, 2);
  const steelOlive = buildCorrugatedSteelMaps("#3b4a39", "OPS-04", maxAniso, S);
  const steelNavy = buildCorrugatedSteelMaps("#263952", "NAV-72", maxAniso, S);
  const steelRust = buildCorrugatedSteelMaps("#6b3628", "HAZ-19", maxAniso, S);
  const gunMaps = buildGunmetalMaps(maxAniso);
  const woodMaps = buildWoodCrateMaps(maxAniso);

  const lib = {
    asphalt: new THREE.MeshStandardMaterial({
      ...asphaltMaps,
      roughness: isWet ? 0.62 : 0.92,
      metalness: isWet ? 0.14 : 0.04,
      envMapIntensity: isWet ? 1.3 : 0.55,
    }),
    concrete: new THREE.MeshStandardMaterial({
      ...concreteMaps,
      roughness: 0.88,
      metalness: 0.04,
      envMapIntensity: 0.5,
    }),
    bunker: new THREE.MeshStandardMaterial({
      ...bunkerMaps,
      roughness: 0.85,
      metalness: 0.08,
      envMapIntensity: 0.55,
    }),
    stucco: new THREE.MeshStandardMaterial({
      ...stuccoMaps,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.42,
    }),
    containerOlive: new THREE.MeshStandardMaterial({
      ...steelOlive,
      metalness: 0.62,
      roughness: 0.52,
      envMapIntensity: 1.0,
    }),
    containerNavy: new THREE.MeshStandardMaterial({
      ...steelNavy,
      metalness: 0.65,
      roughness: 0.48,
      envMapIntensity: 1.05,
    }),
    containerRust: new THREE.MeshStandardMaterial({
      ...steelRust,
      metalness: 0.55,
      roughness: 0.62,
      envMapIntensity: 0.85,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      ...gunMaps,
      color: "#525a64",
      metalness: 0.86,
      roughness: 0.36,
      envMapIntensity: 1.15,
    }),
    gunmetal: new THREE.MeshStandardMaterial({
      ...gunMaps,
      color: "#88919c",
      metalness: 0.9,
      roughness: 0.3,
      envMapIntensity: 1.25,
    }),
    gunFde: new THREE.MeshStandardMaterial({
      ...gunMaps,
      color: "#8b7a5e",
      metalness: 0.35,
      roughness: 0.58,
      envMapIntensity: 0.85,
    }),
    chromeBarrel: new THREE.MeshStandardMaterial({
      color: "#c5ccd4",
      metalness: 0.95,
      roughness: 0.22,
      envMapIntensity: 1.4,
    }),
    polymer: new THREE.MeshStandardMaterial({
      color: "#1a1e24",
      metalness: 0.08,
      roughness: 0.72,
      envMapIntensity: 0.55,
    }),
    sandbag: new THREE.MeshStandardMaterial({
      color: "#8f8065",
      roughness: 0.95,
      metalness: 0.02,
      envMapIntensity: 0.35,
    }),
    woodCrate: new THREE.MeshStandardMaterial({
      ...woodMaps,
      roughness: 0.86,
      metalness: 0.05,
      envMapIntensity: 0.45,
    }),
    explosiveBarrel: new THREE.MeshStandardMaterial({
      color: "#9f221d",
      metalness: 0.68,
      roughness: 0.38,
      envMapIntensity: 1.1,
    }),
    hazardBand: new THREE.MeshStandardMaterial({
      color: "#d99b1e",
      metalness: 0.3,
      roughness: 0.55,
    }),
    tacticalGlass: new THREE.MeshStandardMaterial({
      color: "#152333",
      metalness: 0.78,
      roughness: 0.12,
      envMapIntensity: 1.5,
    }),
    opticGlass: new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      metalness: 0.15,
      roughness: 0.06,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    warmLamp: new THREE.MeshStandardMaterial({
      color: "#fff3d1",
      emissive: "#ffb347",
      emissiveIntensity: 3.0,
      roughness: 0.2,
    }),
    gloveFabric: new THREE.MeshStandardMaterial({
      color: "#22262b",
      roughness: 0.85,
      metalness: 0.05,
    }),
    sleeveCamo: new THREE.MeshStandardMaterial({
      color: "#3d4637",
      roughness: 0.9,
      metalness: 0.02,
    }),
    brassShell: new THREE.MeshStandardMaterial({
      color: "#d4a84b",
      metalness: 0.92,
      roughness: 0.24,
      envMapIntensity: 1.35,
    }),
  };

  matCache.set(key, lib);
  return lib;
}
