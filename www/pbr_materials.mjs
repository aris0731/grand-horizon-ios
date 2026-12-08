import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Sky } from "three/addons/objects/Sky.js";

const texLoader = new THREE.TextureLoader();

function loadRealPbrSet(prefix, repX, repY, maxAniso) {
  const prep = (url, srgb) => {
    const t = texLoader.load(url);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };
  return {
    map: prep(`./assets/textures/${prefix}_diff.jpg`, true),
    normalMap: prep(`./assets/textures/${prefix}_nor.jpg`, false),
    roughnessMap: prep(`./assets/textures/${prefix}_rough.jpg`, false),
  };
}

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

function buildGunmetalTexture(maxAniso) {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#2b3038";
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    const v = Math.floor(hash2d(y, 4.2) * 20);
    ctx.fillStyle = `rgb(${38 + v},${42 + v},${48 + v})`;
    ctx.fillRect(0, y, S, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  return t;
}

function buildWoodCrateTexture(maxAniso) {
  const S = 128;
  const c = makeCanvas(S, S);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#6c5338";
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 2) {
    const g = Math.floor(hash2d(y, 1.9) * 18);
    ctx.fillStyle = `rgb(${98 + g},${74 + g},${48 + g})`;
    ctx.fillRect(0, y, S, 2);
  }
  ctx.strokeStyle = "#2e2115";
  ctx.lineWidth = 3;
  for (let p = 32; p < S; p += 32) {
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
  }
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#513c27";
  ctx.strokeRect(5, 5, S - 10, S - 10);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  return t;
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
    scene.background = new THREE.Color("#111b2b");
  } else {
    scene.background = null;
    scene.add(sky);
  }

  scene.fog = new THREE.FogExp2(weatherCfg.fogColor, weatherCfg.fogDensity * 0.78);
  renderer.toneMappingExposure = weatherCfg.exposure * 1.08;

  if (!cachedEnvTex) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    cachedEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }
  scene.environment = cachedEnvTex;
  scene.environmentIntensity = weatherCfg.id === "rain_night" ? 0.72 : 1.0;

  return { sky, sunDir, envTex: cachedEnvTex };
}

const matCache = new Map();

export function createPbrMaterialLibrary(renderer, weatherCfg, isMobile = false) {
  const key = `${weatherCfg.rain ? "wet" : "dry"}_${isMobile ? "mob" : "desk"}`;
  if (matCache.has(key)) return matCache.get(key);

  const maxAniso = Math.min(isMobile ? 4 : 8, renderer.capabilities.getMaxAnisotropy?.() || 4);
  const isWet = !!weatherCfg.rain;

  // REAL CC0 Poly Haven 1K Photogrammetry Scans (Diffuse + Normal + Roughness)
  const asphaltPbr = loadRealPbrSet("asphalt", 18, 18, maxAniso);
  const concretePbr = loadRealPbrSet("concrete", 3, 2, maxAniso);
  const bunkerPbr = loadRealPbrSet("concrete", 2, 2, maxAniso);
  const metalPbr = loadRealPbrSet("metal", 2, 1, maxAniso);
  const gunTex = buildGunmetalTexture(maxAniso);
  const woodTex = buildWoodCrateTexture(maxAniso);

  const lib = {
    asphalt: new THREE.MeshStandardMaterial({
      ...asphaltPbr,
      color: isWet ? "#7d8896" : "#b8bcc2",
      roughness: isWet ? 0.45 : 0.92,
      metalness: isWet ? 0.22 : 0.04,
      envMapIntensity: isWet ? 1.55 : 0.65,
      normalScale: new THREE.Vector2(1.4, 1.4),
    }),
    concrete: new THREE.MeshStandardMaterial({
      ...concretePbr,
      color: "#c8c5be",
      roughness: 0.9,
      metalness: 0.04,
      envMapIntensity: 0.55,
      normalScale: new THREE.Vector2(1.3, 1.3),
    }),
    bunker: new THREE.MeshStandardMaterial({
      ...bunkerPbr,
      color: "#969ba0",
      roughness: 0.88,
      metalness: 0.08,
      envMapIntensity: 0.6,
      normalScale: new THREE.Vector2(1.2, 1.2),
    }),
    stucco: new THREE.MeshStandardMaterial({
      ...concretePbr,
      color: "#d4c3a7",
      roughness: 0.94,
      metalness: 0.02,
      envMapIntensity: 0.48,
      normalScale: new THREE.Vector2(1.0, 1.0),
    }),
    containerOlive: new THREE.MeshStandardMaterial({
      ...metalPbr,
      color: "#5f7459",
      metalness: 0.65,
      roughness: 0.52,
      envMapIntensity: 1.05,
      normalScale: new THREE.Vector2(1.6, 1.6),
    }),
    containerNavy: new THREE.MeshStandardMaterial({
      ...metalPbr,
      color: "#436085",
      metalness: 0.68,
      roughness: 0.48,
      envMapIntensity: 1.1,
      normalScale: new THREE.Vector2(1.6, 1.6),
    }),
    containerRust: new THREE.MeshStandardMaterial({
      ...metalPbr,
      color: "#9c5743",
      metalness: 0.58,
      roughness: 0.6,
      envMapIntensity: 0.95,
      normalScale: new THREE.Vector2(1.6, 1.6),
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      map: gunTex,
      color: "#606a76",
      metalness: 0.86,
      roughness: 0.34,
      envMapIntensity: 1.2,
    }),
    gunmetal: new THREE.MeshStandardMaterial({
      map: gunTex,
      color: "#95a0ad",
      metalness: 0.92,
      roughness: 0.28,
      envMapIntensity: 1.35,
    }),
    gunFde: new THREE.MeshStandardMaterial({
      map: gunTex,
      color: "#a28f70",
      metalness: 0.32,
      roughness: 0.54,
      envMapIntensity: 0.9,
    }),
    chromeBarrel: new THREE.MeshStandardMaterial({
      color: "#d0d7e0",
      metalness: 0.96,
      roughness: 0.2,
      envMapIntensity: 1.45,
    }),
    polymer: new THREE.MeshStandardMaterial({
      color: "#1e232a",
      metalness: 0.08,
      roughness: 0.7,
      envMapIntensity: 0.6,
    }),
    sandbag: new THREE.MeshStandardMaterial({
      color: "#9f8f73",
      roughness: 0.95,
      metalness: 0.02,
      envMapIntensity: 0.35,
    }),
    woodCrate: new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.86,
      metalness: 0.05,
      envMapIntensity: 0.48,
    }),
    explosiveBarrel: new THREE.MeshStandardMaterial({
      color: "#b9251e",
      metalness: 0.68,
      roughness: 0.36,
      envMapIntensity: 1.15,
    }),
    hazardBand: new THREE.MeshStandardMaterial({
      color: "#eab308",
      metalness: 0.25,
      roughness: 0.5,
    }),
    tacticalGlass: new THREE.MeshStandardMaterial({
      color: "#1b2e42",
      metalness: 0.82,
      roughness: 0.1,
      envMapIntensity: 1.6,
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
      color: "#fff4d6",
      emissive: "#ffb347",
      emissiveIntensity: 3.2,
      roughness: 0.2,
    }),
    gloveFabric: new THREE.MeshStandardMaterial({
      color: "#262b32",
      roughness: 0.82,
      metalness: 0.05,
    }),
    sleeveCamo: new THREE.MeshStandardMaterial({
      color: "#4a5543",
      roughness: 0.88,
      metalness: 0.02,
    }),
    brassShell: new THREE.MeshStandardMaterial({
      color: "#ddb252",
      metalness: 0.92,
      roughness: 0.24,
      envMapIntensity: 1.4,
    }),
  };

  matCache.set(key, lib);
  return lib;
}
