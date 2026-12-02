// Commercial GLB Hot-Swap Loader + AAA Authored 3D Hero Warships, Articulated Deck Captains,
// 3 Legendary 3D Bosses (Kraken, Iron Dreadnought Supercarrier, Azure Sea Dragon Leviathan),
// Layered Tropical Port Islands with Instanced Palms & Embossed "?" Mystery Crates.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  getWoodDeckTextures,
  getNavalSteelTextures,
  getFlightDeckTexture,
  getSailCrestTexture,
  getMysteryBoxTexture,
  getIslandCliffTexture,
  getBridgeWindowTexture,
  getKrakenSkinTexture,
  getDragonScaleTexture,
} from "./material_kit.mjs";

const sharedGltfLoader = new GLTFLoader();
const glbCache = new Map();

export async function tryLoadGlbShip(url, targetLength = 20) {
  if (!url) return null;
  if (glbCache.has(url)) return glbCache.get(url);
  try {
    const res = await fetch(url, { method: "HEAD" });
    if (!res.ok) { glbCache.set(url, null); return null; }
    const gltf = await sharedGltfLoader.loadAsync(url);
    const root = gltf.scene;
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    root.scale.setScalar(targetLength / maxDim);
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const entry = { scene: root, animations: gltf.animations || [] };
    glbCache.set(url, entry);
    return entry;
  } catch {
    glbCache.set(url, null);
    return null;
  }
}

function addOutline(mesh, scale = 1.04) {
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x090d1a, side: THREE.BackSide });
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(scale);
  outline.userData.isMangaOutline = true;
  mesh.add(outline);
  return outline;
}

// Tapered Curved-Sheer Naval Hull via ExtrudeGeometry (true warship profile, never a box!)
function createExtrudedHullGeometry(length = 21, halfBeam = 2.8, depth = 2.6, isPirate = false) {
  const shape = new THREE.Shape();
  const hl = length * 0.5;
  shape.moveTo(0, hl + 2.2); // Sharp bow prow
  shape.quadraticCurveTo(halfBeam * 0.85, hl * 0.55, halfBeam, hl * 0.1);
  shape.lineTo(halfBeam * (isPirate ? 0.96 : 0.92), -hl * 0.72);
  shape.quadraticCurveTo(halfBeam * 0.72, -hl, halfBeam * 0.55, -hl);
  shape.lineTo(-halfBeam * 0.55, -hl);
  shape.quadraticCurveTo(-halfBeam * 0.72, -hl, -halfBeam * (isPirate ? 0.96 : 0.92), -hl * 0.72);
  shape.lineTo(-halfBeam, hl * 0.1);
  shape.quadraticCurveTo(-halfBeam * 0.85, hl * 0.55, 0, hl + 2.2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 2,
    bevelSize: 0.36,
    bevelThickness: 0.32,
  });
  // Rotate so shape lies in XZ plane (+Z is bow), extruded upward along +Y
  geo.rotateX(-Math.PI / 2);
  // Subtle hull keel taper (narrower bottom than deck)
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const tY = THREE.MathUtils.clamp(y / Math.max(depth, 0.1), 0, 1);
    const taper = 0.62 + 0.38 * tY;
    pos.setX(i, pos.getX(i) * taper);
    // Bow sheer lift
    if (z > hl * 0.3) {
      pos.setY(i, y + ((z - hl * 0.3) / (hl * 0.9)) * 0.75 * tY);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildHeroShip3D(heroDef, team = "player") {
  const root = new THREE.Group();
  const outlines = [];
  const register = (mesh, scale = 1.038) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    outlines.push(addOutline(mesh, scale));
    return mesh;
  };

  const primary = team === "enemy" ? "#991b1b" : team === "ally" ? "#0f766e" : heroDef.primaryColor;
  const secondary = team === "enemy" ? "#1f2937" : heroDef.secondaryColor;
  const accent = team === "enemy" ? "#f87171" : heroDef.accentColor;

  const isPirate = heroDef.styleArchetype === "pirate_adventure";
  const isShinobi = heroDef.styleArchetype === "shinobi_stealth";

  const steelTex = getNavalSteelTextures(primary);
  const darkSteelTex = getNavalSteelTextures("#263244");
  const woodTex = getWoodDeckTextures();
  const winTex = getBridgeWindowTexture();

  const hullMat = new THREE.MeshStandardMaterial({
    color: "#f1f5f9",
    map: steelTex.map,
    bumpMap: steelTex.bumpMap,
    bumpScale: 0.09,
    roughness: 0.42,
    metalness: 0.36,
  });
  const keelMat = new THREE.MeshStandardMaterial({ color: "#5c1a1a", roughness: 0.65, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: "#d4a853",
    bumpMap: darkSteelTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.34,
    metalness: 0.68,
  });
  const cabinMat = new THREE.MeshStandardMaterial({
    color: secondary,
    bumpMap: darkSteelTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.44,
    metalness: 0.38,
  });
  const deckMat = isPirate
    ? new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.07, roughness: 0.76, metalness: 0.05 })
    : new THREE.MeshStandardMaterial({ map: darkSteelTex.map, bumpMap: darkSteelTex.bumpMap, bumpScale: 0.05, roughness: 0.52, metalness: 0.38 });
  const winMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissive: "#0284c7",
    emissiveMap: winTex,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.82,
  });
  const glowMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.85, roughness: 0.28, metalness: 0.4 });

  // 1. Authored Extruded Curved Warship Hull + Red Anti-Fouling Keel Line
  const hullGeo = createExtrudedHullGeometry(20.5, isShinobi ? 2.5 : 2.9, 2.35, isPirate);
  const hull = register(new THREE.Mesh(hullGeo, hullMat), 1.028);
  hull.position.set(0, 0.15, 0);
  root.add(hull);

  const keelGeo = createExtrudedHullGeometry(19.6, isShinobi ? 2.1 : 2.45, 0.75, isPirate);
  const keel = new THREE.Mesh(keelGeo, keelMat);
  keel.position.set(0, -0.35, 0);
  root.add(keel);

  // Raised Deck Insert + Gunwale Trim Rails
  const deckPlate = new THREE.Mesh(new RoundedBoxGeometry(isShinobi ? 4.2 : 4.9, 0.24, 15.8, 2, 0.08), deckMat);
  deckPlate.position.set(0, 2.52, -0.2);
  deckPlate.receiveShadow = true;
  root.add(deckPlate);

  // Brushed Brass Gunwale Trim Rails (replaces garish neon glow strips!)
  for (const sx of [-1, 1]) {
    const railX = sx * (isShinobi ? 2.25 : 2.6);
    const rail = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.46, 14.8, 2, 0.06), trimMat);
    rail.position.set(railX, 2.75, -0.4);
    root.add(rail);
    const waterlineStripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 14.0), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.65 }));
    waterlineStripe.position.set(railX + sx * 0.10, 1.35, 0.2);
    root.add(waterlineStripe);
  }

  // Sculpted Figurehead Emblem & Bow Bowsprit
  const bowsprit = register(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 4.6, 8), trimMat), 1.06);
  bowsprit.rotation.x = Math.PI * 0.38;
  bowsprit.position.set(0, 3.05, 11.8);
  root.add(bowsprit);

  const prow = register(new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), glowMat), 1.09);
  prow.position.set(0, 3.55, 13.4);
  root.add(prow);

  // VLS Vertical Launch Missile Deck Cells (visible modern detail!)
  const vlsBase = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.35, 2.8, 2, 0.06), trimMat);
  vlsBase.position.set(0, 2.72, 2.2);
  root.add(vlsBase);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.72), deckMat);
      hatch.position.set((c - 1) * 0.78, 2.94, 1.65 + r * 1.05);
      root.add(hatch);
    }
  }

  // 2. Stepped Command Bridge + Raised Hero Quarterdeck Pedestal (so Captain is 100% visible from behind!)
  const bridgeLow = register(new THREE.Mesh(new RoundedBoxGeometry(4.0, 2.1, 5.4, 2, 0.16), cabinMat), 1.03);
  bridgeLow.position.set(0, 3.55, -3.9);
  root.add(bridgeLow);

  const bridgeTop = register(new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.15, 3.6, 2, 0.14), hullMat), 1.03);
  bridgeTop.position.set(0, 4.95, -3.7);
  root.add(bridgeTop);

  // Brass Hero Command Platform Ring atop Stern Bridge
  const commandPad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.35, 16), trimMat);
  commandPad.position.set(0, 5.65, -3.6);
  root.add(commandPad);

  const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.58, 1.9), winMat);
  bridgeWin.position.set(0, 4.95, -2.6);
  root.add(bridgeWin);

  // Rotating Aegis Radar Dish offset slightly forward on mast
  const radarPivot = new THREE.Group();
  radarPivot.position.set(0, 9.6, 2.2);
  const radarStem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.85, 8), trimMat);
  const radarBar = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.28, 0.20, 2, 0.06), trimMat);
  radarBar.position.y = 0.45;
  radarPivot.add(radarStem, radarBar);
  root.add(radarPivot);

  // Forward Sleek Mast + High Furled-Bottom Crest Sail (positioned forward & compact so it NEVER blocks Captain or sightline!)
  const mast = register(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.30, 7.6, 10), trimMat), 1.05);
  mast.position.set(0, 6.0, 2.2);
  root.add(mast);

  const yardArm = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 5.4, 8), trimMat);
  yardArm.rotation.z = Math.PI / 2;
  yardArm.position.set(0, 8.6, 2.4);
  root.add(yardArm);

  const sailPivot = new THREE.Group();
  sailPivot.position.set(0, 6.7, 2.4);
  if (isShinobi) {
    for (const sx of [-1, 1]) {
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0);
      wingShape.lineTo(sx * 4.2, -0.9);
      wingShape.lineTo(sx * 3.3, -2.0);
      wingShape.lineTo(0, -1.1);
      wingShape.closePath();
      const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 });
      const wing = register(new THREE.Mesh(wingGeo, cabinMat), 1.05);
      wing.position.set(sx * 0.2, 0.5, -0.2);
      sailPivot.add(wing);
    }
  } else {
    const sailTex = getSailCrestTexture(heroDef.styleArchetype, primary, accent);
    const sailGeo = new THREE.PlaneGeometry(5.0, 3.6, 10, 8);
    const pos = sailGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, Math.cos((x / 2.5) * 1.15) * 0.95 * Math.cos((y / 1.8) * 0.72));
    }
    sailGeo.computeVertexNormals();
    const sail = new THREE.Mesh(sailGeo, new THREE.MeshStandardMaterial({
      map: sailTex,
      emissive: "#000000",
      emissiveIntensity: 0.0,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.0,
    }));
    sail.castShadow = true;
    sailPivot.add(sail);
  }
  root.add(sailPivot);

  // 3. Articulated Dual-Barrel Railgun / Naval Main Turret (with recoil barrels!)
  const turretPivot = new THREE.Group();
  turretPivot.position.set(0, 2.75, 6.8);
  const tHull = register(new THREE.Mesh(new RoundedBoxGeometry(2.3, 1.05, 2.6, 2, 0.22), cabinMat), 1.04);
  tHull.position.y = 0.52;
  turretPivot.add(tHull);
  const barrels = [];
  for (const bx of [-0.42, 0.42]) {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0.62, 1.2);
    const barrel = register(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 3.8, 10), hullMat), 1.06);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 1.7;
    const muzzleRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10), trimMat);
    muzzleRing.rotation.x = Math.PI / 2;
    muzzleRing.position.z = 3.5;
    bGroup.add(barrel, muzzleRing);
    turretPivot.add(bGroup);
    barrels.push(bGroup);
  }
  root.add(turretPivot);

  // 4. HEROIC-SCALE 3D ANIME CAPTAIN STANDING PROUDLY ON THE RAISED COMMAND QUARTERDECK!
  // 2.15x heroic anime proportions, completely unobstructed by sails, visible from chase camera at all times!
  const captainGroup = new THREE.Group();
  captainGroup.position.set(0, 5.82, -3.55);
  captainGroup.scale.setScalar(2.15);
  const skinMat = new THREE.MeshStandardMaterial({ color: "#fed7aa", roughness: 0.55 });
  const coatMat = new THREE.MeshStandardMaterial({ color: primary, roughness: 0.44, metalness: 0.08 });
  const bootsMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.65 });
  const capeMat = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.52, side: THREE.DoubleSide });

  // Legs
  for (const lx of [-0.22, 0.22]) {
    const leg = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.46, 6, 8), bootsMat), 1.07);
    leg.position.set(lx, 0.38, 0);
    captainGroup.add(leg);
  }
  // Torso, Broad Shoulders & Gold Belt
  const torso = register(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.36, 0.94, 10), coatMat), 1.06);
  torso.position.y = 1.08;
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 10), trimMat);
  sash.position.y = 0.78;
  for (const sx of [-0.52, 0.52]) {
    const pauldron = register(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), trimMat), 1.06);
    pauldron.position.set(sx, 1.44, 0);
    captainGroup.add(pauldron);
  }
  captainGroup.add(torso, sash);

  // Articulated Arms (Right arm holds hero signature weapon & swings when firing!)
  const leftArm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.52, 6, 8), coatMat), 1.07);
  leftArm.position.set(-0.56, 1.12, 0.08);
  leftArm.rotation.z = 0.30;
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.54, 1.38, 0.05);
  const rightArm = register(new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.56, 6, 8), coatMat), 1.07);
  rightArm.position.set(0.08, -0.1, 0.34);
  rightArm.rotation.x = Math.PI * 0.38;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 1.65), glowMat);
  blade.position.set(0.12, 0.04, 1.24);
  rightArmPivot.add(rightArm, blade);
  captainGroup.add(leftArm, rightArmPivot);

  // Flowing Heroic Cape (iconic silhouette visible from rear chase camera!)
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 1.48, -0.34);
  const capeGeo = new THREE.PlaneGeometry(1.42, 1.68, 4, 4);
  const capeMesh = register(new THREE.Mesh(capeGeo, capeMat), 1.04);
  capeMesh.position.set(0, -0.72, -0.26);
  capeMesh.rotation.x = 0.42;
  capePivot.add(capeMesh);
  captainGroup.add(capePivot);

  // Head + Stylized Eyes + Signature Headwear
  const head = register(new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), skinMat), 1.07);
  head.position.y = 1.92;
  captainGroup.add(head);
  for (const ex of [-0.15, 0.15]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshBasicMaterial({ color: "#0f172a" }));
    eye.position.set(ex, 1.94, 0.4);
    captainGroup.add(eye);
  }

  if (heroDef.hatType === "straw_hat") {
    const strawMat = new THREE.MeshStandardMaterial({ color: "#fbbf24", roughness: 0.68 });
    const brim = register(new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.08, 0.1, 18), strawMat), 1.05);
    brim.position.y = 2.22;
    const crown = register(new THREE.Mesh(new THREE.SphereGeometry(0.47, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), strawMat), 1.05);
    crown.position.y = 2.25;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.15, 16), new THREE.MeshBasicMaterial({ color: "#dc2626" }));
    ribbon.position.y = 2.31;
    captainGroup.add(brim, crown, ribbon);
  } else if (heroDef.hatType === "headband") {
    const hairMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.5 });
    for (let s = 0; s < 5; s++) {
      const spike = register(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 6), hairMat), 1.06);
      spike.position.set((s - 2) * 0.18, 2.32, -0.14);
      spike.rotation.z = (2 - s) * 0.32;
      spike.rotation.x = -0.35;
      captainGroup.add(spike);
    }
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.18, 16), new THREE.MeshStandardMaterial({ color: "#1e293b", metalness: 0.8 }));
    band.position.y = 2.08;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.1), glowMat);
    plate.position.set(0, 2.08, 0.44);
    captainGroup.add(band, plate);
  } else {
    const capDome = register(new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), new THREE.MeshStandardMaterial({ color: "#dc2626" })), 1.05);
    capDome.position.y = 2.12;
    const visor = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.1, 0.48, 2, 0.04), new THREE.MeshStandardMaterial({ color: "#b91c1c" }));
    visor.position.set(0, 2.12, 0.42);
    const starEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), new THREE.MeshBasicMaterial({ color: "#fde047" }));
    starEmblem.position.set(0, 2.34, 0.42);
    captainGroup.add(capDome, visor, starEmblem);
  }
  root.add(captainGroup);

  // 5. Twin Jet Thruster Nozzles + Animated Afterburner Cones + Shield Dome
  const thrusterGroup = new THREE.Group();
  for (const tx of [-1.05, 1.05]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.1, 10), trimMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(tx, 1.15, -10.3);
    root.add(nozzle);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.52, 4.4, 10),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(tx, 1.15, -12.8);
    thrusterGroup.add(cone);
  }
  root.add(thrusterGroup);

  const shieldSphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(10.2, 2),
    new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.22, wireframe: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  shieldSphere.position.set(0, 3.0, 0);
  shieldSphere.visible = false;
  root.add(shieldSphere);

  // Sleek Tapered V-Shaped Foam Wake Trail (replaces chunky geometric beads!)
  const wakeGroup = new THREE.Group();
  const wakeMat = new THREE.MeshBasicMaterial({
    color: "#e0f2fe",
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const side of [-1, 1]) {
    const vTrail = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 22), wakeMat);
    vTrail.rotation.x = -Math.PI / 2;
    vTrail.rotation.z = side * 0.22;
    vTrail.position.set(side * 3.8, 0.24, -18.5);
    wakeGroup.add(vTrail);
  }
  const centerWash = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 18), new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  centerWash.rotation.x = -Math.PI / 2;
  centerWash.position.set(0, 0.22, -17.5);
  wakeGroup.add(centerWash);
  root.add(wakeGroup);
  const wakeRing = wakeGroup;

  return {
    root,
    turretPivot,
    barrels,
    radarPivot,
    sailPivot,
    captainGroup,
    capePivot,
    rightArmPivot,
    thrusterFlame: thrusterGroup,
    shieldSphere,
    wakeRing,
    outlines,
    setStyleMode(isRealistic) {
      for (const o of outlines) o.visible = !isRealistic;
      hullMat.metalness = isRealistic ? 0.72 : 0.34;
      hullMat.roughness = isRealistic ? 0.30 : 0.48;
      trimMat.metalness = isRealistic ? 0.78 : 0.45;
    },
  };
}

// BOSS 1: Abyssal Kraken (Sculpted Bioluminescent Mantle + 8 Multi-Segment Curved Tube Tentacles!)
export function buildKrakenBoss3D() {
  const root = new THREE.Group();
  const outlines = [];
  const skinTex = getKrakenSkinTexture();
  const bodyMat = new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.36, metalness: 0.18 });
  const suckerMat = new THREE.MeshStandardMaterial({ color: "#f472b6", emissive: "#db2777", emissiveIntensity: 0.65, roughness: 0.4 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: "#fde047", emissive: "#f97316", emissiveIntensity: 2.6 });

  // Sculpted Mantle + Dorsal Fins
  const mantle = new THREE.Mesh(new THREE.SphereGeometry(8.8, 18, 16), bodyMat);
  mantle.scale.set(1.02, 1.55, 1.15);
  mantle.position.y = 8.4;
  mantle.castShadow = true;
  outlines.push(addOutline(mantle, 1.045));
  root.add(mantle);

  for (const fx of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(4.2, 10.5, 4), bodyMat);
    fin.position.set(fx * 6.8, 15.5, -1.5);
    fin.rotation.z = -fx * 0.78;
    outlines.push(addOutline(fin, 1.05));
    root.add(fin);
  }

  for (const ex of [-3.6, 3.6]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 12), eyeMat);
    eye.position.set(ex, 8.8, 7.6);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.5), new THREE.MeshBasicMaterial({ color: "#090d1a" }));
    pupil.position.set(ex, 8.8, 9.2);
    root.add(eye, pupil);
  }

  // 8 Curved Multi-Joint Tentacles via TubeGeometry + Glowing Suckers
  const tentacles = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const tPivot = new THREE.Group();
    tPivot.position.set(Math.cos(ang) * 9.8, 0.5, Math.sin(ang) * 9.8);
    tPivot.rotation.y = -ang;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(2.4, 5.5, 0),
      new THREE.Vector3(4.2, 12.2, 1.2),
      new THREE.Vector3(1.6, 17.8, 0.2),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 16, 1.45, 8, false);
    const pos = tubeGeo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const y = pos.getY(k);
      const shrink = THREE.MathUtils.clamp(1.0 - (y / 19.5) * 0.72, 0.24, 1.0);
      // Taper gently around curve spine
      const cx = curve.getPoint(THREE.MathUtils.clamp(y / 18, 0, 1)).x;
      pos.setX(k, cx + (pos.getX(k) - cx) * shrink);
    }
    tubeGeo.computeVertexNormals();
    const tentacle = new THREE.Mesh(tubeGeo, bodyMat);
    tentacle.castShadow = true;
    outlines.push(addOutline(tentacle, 1.05));
    tPivot.add(tentacle);

    // Bioluminescent suction rings along inner tentacle
    for (let s = 1; s <= 4; s++) {
      const pt = curve.getPoint(s * 0.2);
      const sucker = new THREE.Mesh(new THREE.SphereGeometry(0.55 - s * 0.06, 8, 8), suckerMat);
      sucker.position.set(pt.x - 0.85, pt.y, pt.z);
      tPivot.add(sucker);
    }

    root.add(tPivot);
    tentacles.push({ pivot: tPivot, phase: i * 0.85 });
  }

  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(14.5, 18.2, 36),
    new THREE.MeshBasicMaterial({ color: "#f0abfc", transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false })
  );
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.position.y = 0.35;
  root.add(foamRing);

  return {
    root,
    tentacles,
    outlines,
    setStyleMode(isRealistic) { for (const o of outlines) o.visible = !isRealistic; },
  };
}

// BOSS 2: Iron Dreadnought Modern Angled-Deck Supercarrier!
export function buildDreadnoughtBoss3D() {
  const root = new THREE.Group();
  const outlines = [];
  const register = (m, sc = 1.03) => { m.castShadow = true; m.receiveShadow = true; outlines.push(addOutline(m, sc)); return m; };

  const steel = getNavalSteelTextures("#334155");
  const deckTex = getFlightDeckTexture();
  const winTex = getBridgeWindowTexture();

  const hullMat = new THREE.MeshStandardMaterial({ map: steel.map, bumpMap: steel.bumpMap, bumpScale: 0.1, roughness: 0.38, metalness: 0.65 });
  const deckMat = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.62, metalness: 0.22 });
  const redGlow = new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#ef4444", emissiveIntensity: 2.3 });
  const winMat = new THREE.MeshStandardMaterial({ map: winTex, emissive: "#ef4444", emissiveIntensity: 1.1, roughness: 0.18, metalness: 0.8 });

  const hull = register(new THREE.Mesh(createExtrudedHullGeometry(38, 6.2, 4.2, false), hullMat), 1.022);
  hull.position.y = 0.2;
  root.add(hull);

  // Angled Flight Deck Overhang
  const flightDeck = register(new THREE.Mesh(new RoundedBoxGeometry(13.5, 0.75, 36.5, 2, 0.14), deckMat), 1.018);
  flightDeck.position.set(0, 4.75, -0.5);
  root.add(flightDeck);

  // Starboard Control Island Tower
  const island = register(new THREE.Mesh(new RoundedBoxGeometry(3.8, 7.2, 10.5, 2, 0.18), hullMat), 1.03);
  island.position.set(5.1, 8.6, -4.5);
  root.add(island);
  const islandWin = new THREE.Mesh(new THREE.BoxGeometry(3.92, 1.4, 5.2), winMat);
  islandWin.position.set(5.1, 10.6, -2.5);
  root.add(islandWin);

  // Rotating Phased-Array Radar Mast
  const radarPivot = new THREE.Group();
  radarPivot.position.set(5.1, 12.8, -5.0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 4.2, 8), hullMat);
  const dish = new THREE.Mesh(new RoundedBoxGeometry(5.2, 0.65, 0.4, 2, 0.08), redGlow);
  dish.position.y = 2.2;
  radarPivot.add(mast, dish);
  root.add(radarPivot);

  // 3 Parked Stealth Deck Fighters!
  for (const [fx, fz] of [[-3.5, 8.5], [-3.2, -2.5], [2.4, 11.5]]) {
    const jet = new THREE.Group();
    const fuse = new THREE.Mesh(new THREE.ConeGeometry(0.65, 4.6, 4), hullMat);
    fuse.rotation.x = Math.PI / 2;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 1.6), hullMat);
    wings.position.z = -0.5;
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), redGlow);
    canopy.position.set(0, 0.35, 0.6);
    jet.add(fuse, wings, canopy);
    jet.position.set(fx, 5.45, fz);
    jet.rotation.y = 0.25;
    root.add(jet);
  }

  // Twin Glowing Side Energy Conduits
  for (const sx of [-6.8, 6.8]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.5, 32), redGlow);
    strip.position.set(sx, 4.4, -0.5);
    root.add(strip);
  }

  return {
    root,
    radarPivot,
    outlines,
    setStyleMode(isRealistic) { for (const o of outlines) o.visible = !isRealistic; },
  };
}

// BOSS 3: Azure Sea Dragon Leviathan (Undulating 9-Segment Articulated Oriental/Cyber Dragon!)
export function buildLeviathanBoss3D() {
  const root = new THREE.Group();
  const outlines = [];
  const scaleTex = getDragonScaleTexture();
  const bodyMat = new THREE.MeshStandardMaterial({ map: scaleTex, roughness: 0.28, metalness: 0.45 });
  const finMat = new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: "#0ea5e9", emissiveIntensity: 2.2, roughness: 0.2 });
  const hornMat = new THREE.MeshStandardMaterial({ color: "#fde047", emissive: "#f59e0b", emissiveIntensity: 1.9, roughness: 0.25 });

  const segments = [];
  for (let i = 0; i < 9; i++) {
    const seg = new THREE.Group();
    const r = i === 0 ? 4.4 : Math.max(1.4, 3.8 - i * 0.28);
    const core = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), bodyMat);
    core.scale.set(0.95, 1.05, 1.45);
    core.castShadow = true;
    outlines.push(addOutline(core, 1.045));
    seg.add(core);

    // Dorsal glowing fin crest
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(r * 0.32, r * 1.4, 4), finMat);
    dorsal.position.y = r * 1.05;
    dorsal.rotation.x = -0.35;
    seg.add(dorsal);

    if (i === 0) {
      // Sculpted Dragon Snout, Glowing Eyes & Twin Golden Antler Horns
      const snout = new THREE.Mesh(new RoundedBoxGeometry(3.8, 2.6, 5.2, 2, 0.4), bodyMat);
      snout.position.set(0, -0.3, 4.4);
      outlines.push(addOutline(snout, 1.045));
      seg.add(snout);
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.82, 10, 10), hornMat);
        eye.position.set(side * 2.1, 1.1, 3.2);
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.55, 6.2, 6), hornMat);
        horn.position.set(side * 2.3, 4.2, -0.8);
        horn.rotation.z = -side * 0.42;
        horn.rotation.x = -0.45;
        const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.5, 6), finMat);
        whisker.position.set(side * 2.6, -0.5, 5.8);
        whisker.rotation.z = side * 1.1;
        seg.add(eye, horn, whisker);
      }
    }

    seg.position.set(0, 6.5, -i * 5.2 + 12);
    root.add(seg);
    segments.push({ group: seg, index: i });
  }

  return {
    root,
    segments,
    outlines,
    setStyleMode(isRealistic) { for (const o of outlines) o.visible = !isRealistic; },
  };
}

// AUTHORED TROPICAL ISLAND + INSTANCED PALM TREES + PORT PIER + ROTATING LIGHTHOUSE BEAM!
export function buildTropicalIsland3D(radius, height, portColor = null) {
  const g = new THREE.Group();
  const cliffTex = getIslandCliffTexture();
  const sandMat = new THREE.MeshStandardMaterial({ color: "#fde68a", roughness: 0.88 });
  const cliffMat = new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.82, metalness: 0.04 });
  const woodMat = new THREE.MeshStandardMaterial({ color: "#78350f", roughness: 0.85 });
  const frondMat = new THREE.MeshStandardMaterial({ color: "#16a34a", roughness: 0.65, side: THREE.DoubleSide });

  // Shoreline Foam Ring
  const foam = new THREE.Mesh(
    new THREE.RingGeometry(radius * 1.04, radius * 1.24, 36),
    new THREE.MeshBasicMaterial({ color: "#f0f9ff", transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false })
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = 0.25;
  g.add(foam);

  // Layered Beach Terrace
  const beach = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 1.09, 3.0, 14), sandMat);
  beach.position.y = 1.1;
  beach.receiveShadow = true;
  g.add(beach);

  // Sculpted Multi-Peak Faceted Volcanic / Tropical Rock Mass (not a single cone!)
  const mainPeakGeo = new THREE.ConeGeometry(radius * 0.68, height, 9, 3);
  const pos = mainPeakGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = Math.sin(x * 0.35 + y * 0.2) * Math.cos(z * 0.35) * 1.8;
    pos.setX(i, x + n * 0.45);
    pos.setZ(i, z + n * 0.45);
  }
  mainPeakGeo.computeVertexNormals();
  const peak = new THREE.Mesh(mainPeakGeo, cliffMat);
  peak.position.y = 2.4 + height * 0.44;
  peak.castShadow = true;
  peak.receiveShadow = true;
  addOutline(peak, 1.025);
  g.add(peak);

  const subPeak = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.36, 1), cliffMat);
  subPeak.position.set(-radius * 0.32, height * 0.28, radius * 0.25);
  subPeak.scale.set(1.1, 0.85, 1.0);
  subPeak.castShadow = true;
  g.add(subPeak);

  // Instanced Tropical Palm Trees (7 palms, 2 draw calls total!)
  const palmCount = 7;
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.46, 7.5, 6), woodMat, palmCount);
  const crownInst = new THREE.InstancedMesh(new THREE.ConeGeometry(3.2, 2.2, 6), frondMat, palmCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < palmCount; i++) {
    const a = (i / palmCount) * Math.PI * 2 + 0.4;
    const dist = radius * (0.58 + (i % 3) * 0.08);
    const px = Math.cos(a) * dist, pz = Math.sin(a) * dist;
    dummy.position.set(px, 5.4, pz);
    dummy.rotation.set(Math.sin(a) * 0.18, a, -Math.cos(a) * 0.18);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.16);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px + Math.cos(a) * 0.7, 9.2, pz + Math.sin(a) * 0.7);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
  }
  g.add(trunkInst, crownInst);

  let beaconBeam = null;
  if (portColor) {
    // Wooden Port Pier + Harbor Warehouse + Lighthouse with Sweeping Light Beam!
    const pier = new THREE.Mesh(new RoundedBoxGeometry(5.5, 0.8, 12.0, 2, 0.1), woodMat);
    pier.position.set(radius * 0.92, 1.4, 0);
    pier.rotation.y = Math.PI / 2;
    g.add(pier);

    const house = new THREE.Mesh(new RoundedBoxGeometry(6.2, 4.2, 4.8, 2, 0.12), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.7 }));
    house.position.set(radius * 0.52, 4.2, 5.2);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.8, 4), new THREE.MeshStandardMaterial({ color: portColor, roughness: 0.5 }));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(radius * 0.52, 7.6, 5.2);
    g.add(house, roof);

    const lh = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.4, 15.5, 10), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.5 }));
    lh.position.set(radius * 0.44, 9.5, -2.5);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 14), new THREE.MeshStandardMaterial({ color: portColor, emissive: portColor, emissiveIntensity: 2.6 }));
    lamp.position.set(radius * 0.44, 17.8, -2.5);
    g.add(lh, lamp);

    // Sweeping Volumetric Lighthouse Cone
    beaconBeam = new THREE.Group();
    beaconBeam.position.set(radius * 0.44, 17.8, -2.5);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(5.8, 34, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: portColor, transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    cone.rotation.z = Math.PI / 2;
    cone.position.x = 17;
    beaconBeam.add(cone);
    g.add(beaconBeam);
  }
  g.userData.beaconBeam = beaconBeam;
  return g;
}

// EMBOSSED "?" MYSTERY CRATE (Crisp "?" Texture on all 6 Faces + Rotating Energy Halo!)
export function buildMysteryItemBox3D() {
  const g = new THREE.Group();
  const qTex = getMysteryBoxTexture();
  const box = new THREE.Mesh(
    new RoundedBoxGeometry(4.4, 4.4, 4.4, 3, 0.32),
    new THREE.MeshStandardMaterial({
      map: qTex,
      emissive: "#f59e0b",
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.32,
    })
  );
  box.castShadow = true;
  addOutline(box, 1.06);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(3.5, 4.6, 28),
    new THREE.MeshBasicMaterial({ color: "#fef08a", side: THREE.DoubleSide, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -2.2;
  g.add(box, halo);
  return { group: g, box };
}

// SEA CURRENT BOOST ARCH (Torus + Inner Chevron Energy Disc!)
export function buildBoostRing3D() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(9.6, 0.92, 12, 32),
    new THREE.MeshStandardMaterial({ color: "#22d3ee", emissive: "#06b6d4", emissiveIntensity: 2.3, roughness: 0.2 })
  );
  const inner = new THREE.Mesh(
    new THREE.RingGeometry(6.8, 8.8, 28),
    new THREE.MeshBasicMaterial({ color: "#67e8f9", transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  g.add(ring, inner);
  g.position.y = 5.5;
  return g;
}
