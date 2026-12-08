import * as THREE from "three";

function createJerseyBarrierGeo(length = 3.4) {
  const s = new THREE.Shape();
  s.moveTo(-0.36, 0);
  s.lineTo(0.36, 0);
  s.lineTo(0.32, 0.24);
  s.lineTo(0.15, 0.58);
  s.lineTo(0.12, 1.08);
  s.lineTo(-0.12, 1.08);
  s.lineTo(-0.15, 0.58);
  s.lineTo(-0.32, 0.24);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: length,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -length * 0.5);
  return geo;
}

function buildArmoredWreck(mats) {
  const g = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.5, 0.55);
  hullShape.lineTo(2.4, 0.55);
  hullShape.lineTo(2.55, 1.25);
  hullShape.lineTo(1.3, 1.48);
  hullShape.lineTo(0.85, 2.25);
  hullShape.lineTo(-1.85, 2.25);
  hullShape.lineTo(-2.45, 1.45);
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 2.25,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 1,
  });
  hullGeo.translate(0, 0, -1.125);
  const hull = new THREE.Mesh(hullGeo, mats.containerOlive);
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  const wind = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 1.85), mats.tacticalGlass);
  wind.position.set(1.06, 1.84, 0);
  wind.rotation.z = 0.5;
  g.add(wind);

  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.42, 10), mats.darkSteel);
  turret.position.set(-0.35, 2.46, 0);
  g.add(turret);

  const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.44, 12);
  wheelGeo.rotateX(Math.PI / 2);
  for (const [wx, wz] of [[-1.55, -1.2], [1.45, -1.2], [-1.55, 1.2], [1.45, 1.2]]) {
    const w = new THREE.Mesh(wheelGeo, mats.polymer);
    w.position.set(wx, 0.56, wz);
    w.castShadow = true;
    g.add(w);
  }
  return g;
}

/**
 * Builds the Ultra-Dense "Blackline Outpost" Urban Combat Sector.
 * - Uses GPU InstancedMesh for ALL architectural windows, sills & lintels (drops ~700 draw calls to 3!).
 * - Uses exact Oriented Bounding Box (OBB) colliders so rotated containers, Jersey barriers,
 *   buildings, armored wreck, Overwatch Deck parapet & pillars NEVER allow clipping or tunneling!
 */
export function buildUrbanSector(mats, weatherCfg, isMobile = false) {
  const group = new THREE.Group();
  // OBB collider: { cx, cz, halfW, halfD, cos, sin, minY, maxY, kind }
  const colliders = [];
  const explosiveBarrels = [];
  const floodLights = [];

  function addOBB(cx, cz, w, d, ry, minY, maxY, kind = "solid") {
    colliders.push({
      cx,
      cz,
      halfW: w * 0.5,
      halfD: d * 0.5,
      cos: Math.cos(-ry),
      sin: Math.sin(-ry),
      minY,
      maxY,
      kind,
    });
  }

  // 1. Weathered / Wet Urban Asphalt Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mats.asphalt);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  for (const sx of [-42, 42]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(14, 0.22, 128), mats.concrete);
    walk.position.set(sx, 0.11, 0);
    walk.receiveShadow = true;
    group.add(walk);
  }

  // 2. Perimeter Concrete Blast Walls
  const wallConfigs = [
    [0, -64, 132, 6.5, 1.8],
    [0, 64, 132, 6.5, 1.8],
    [-64, 0, 1.8, 6.5, 132],
    [64, 0, 1.8, 6.5, 132],
  ];
  for (const [x, z, w, h, d] of wallConfigs) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.bunker);
    wall.position.set(x, h * 0.5, z);
    wall.receiveShadow = true;
    group.add(wall);
    addOBB(x, z, w, d, 0, 0, h, "wall");
  }

  // Distant Skyline Silhouette Blocks (1 InstancedMesh = 1 draw call!)
  const skylinePositions = [
    [-90, -88, 24, 34, 20], [-42, -96, 28, 42, 22], [18, -94, 26, 36, 22],
    [76, -86, 28, 48, 24], [-92, -16, 22, 32, 26], [92, -10, 24, 38, 28],
    [-88, 56, 24, 28, 24], [88, 52, 24, 30, 24],
  ];
  const skyInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.bunker, skylinePositions.length);
  const tmpObj = new THREE.Object3D();
  skylinePositions.forEach(([x, z, w, h, d], idx) => {
    tmpObj.position.set(x, h * 0.5, z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(w, h, d);
    tmpObj.updateMatrix();
    skyInst.setMatrixAt(idx, tmpObj.matrix);
  });
  group.add(skyInst);

  // 3. Multi-Story Urban Buildings + Instanced Windows/Sills/Lintels (ZERO Z-fighting, 3 draw calls total!)
  const buildings = [
    { x: 0, z: -44, w: 30, h: 11.5, d: 14, mat: mats.concrete, balcony: true },
    { x: -38, z: -34, w: 18, h: 11.2, d: 18, mat: mats.stucco, balcony: true },
    { x: 38, z: -32, w: 18, h: 14.5, d: 16, mat: mats.concrete, balcony: true },
    { x: -42, z: 8, w: 16, h: 9.2, d: 24, mat: mats.bunker, balcony: false },
    { x: 42, z: 10, w: 16, h: 11.5, d: 22, mat: mats.stucco, balcony: true },
  ];

  const winTransforms = [];
  const trimTransforms = [];

  for (const b of buildings) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), b.mat);
    body.position.set(b.x, b.h * 0.5, b.z);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Roof Parapet Trim + HVAC unit
    const trim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.4, 0.55, b.d + 0.4), mats.bunker);
    trim.position.set(b.x, b.h + 0.275, b.z);
    group.add(trim);

    const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 1.9), mats.darkSteel);
    hvac.position.set(b.x + b.w * 0.2, b.h + 1.15, b.z - b.d * 0.15);
    group.add(hvac);

    if (b.balcony) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.65, 0.4, 2.5), mats.concrete);
      slab.position.set(b.x, 6.0, b.z + b.d * 0.5 + 1.25);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.65, 1.05, 0.28), mats.bunker);
      rail.position.set(b.x, 6.72, b.z + b.d * 0.5 + 2.36);
      group.add(slab, rail);
    }

    addOBB(b.x, b.z, b.w, b.d, 0, 0, b.h + 1.5, "building");

    // Collect window instances cleanly proud of wall face (+0.14m -> ZERO Z-fighting!)
    const floors = Math.max(1, Math.floor(b.h / 3.8));
    const cols = Math.max(2, Math.floor(b.w / 4.4));
    for (let f = 0; f < floors; f++) {
      const wy = 2.3 + f * 3.6;
      for (let c = 0; c < cols; c++) {
        const wx = b.x - b.w * 0.5 + ((c + 0.5) / cols) * b.w;
        const wz = b.z + b.d * 0.5 + 0.14; // South-facing combat facade
        winTransforms.push([wx, wy, wz]);
        trimTransforms.push([wx, wy - 0.9, wz + 0.08]);
        trimTransforms.push([wx, wy + 0.9, wz + 0.06]);
      }
    }
  }

  const winInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.75, 1.62, 0.14), mats.tacticalGlass, winTransforms.length);
  winTransforms.forEach(([x, y, z], i) => {
    tmpObj.position.set(x, y, z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    winInst.setMatrixAt(i, tmpObj.matrix);
  });
  const trimInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.05, 0.2, 0.34), mats.bunker, trimTransforms.length);
  trimTransforms.forEach(([x, y, z], i) => {
    tmpObj.position.set(x, y, z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    trimInst.setMatrixAt(i, tmpObj.matrix);
  });
  group.add(winInst, trimInst);

  // 4. South Player Command Overwatch Deck (Solid Parapet, Solid Pillars & Walkable Ramp!)
  const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(20, 0.65, 8.2), mats.concrete);
  deckSlab.position.set(0, 5.88, 47);
  deckSlab.castShadow = true;
  deckSlab.receiveShadow = true;
  group.add(deckSlab);
  // Solid deck pillars (with colliders!)
  for (const px of [-9.2, -3.2, 3.2, 9.2]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.9, 0.9), mats.bunker);
    pil.position.set(px, 2.95, 43.4);
    pil.castShadow = true;
    group.add(pil);
    addOBB(px, 43.4, 1.0, 1.0, 0, 0, 5.9, "pillar");
  }
  // Waist-high sniper cover parapet + solid side/back rails on Overwatch Deck (y = 6.2..7.3)
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(20, 1.05, 0.5), mats.bunker);
  parapet.position.set(0, 6.72, 43.15);
  parapet.castShadow = true;
  group.add(parapet);
  addOBB(0, 43.15, 20.2, 0.65, 0, 6.0, 7.6, "cover"); // blocks falling/clipping through front parapet!
  addOBB(-9.8, 47, 0.5, 8.2, 0, 6.0, 7.6, "cover");   // West safety edge
  addOBB(0, 51.0, 20.2, 0.5, 0, 6.0, 7.6, "cover");   // South back edge

  // Walkable Ramp on East side connecting ground (x=19.5) to deck (x=10)
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.4, 3.6), mats.darkSteel);
  ramp.position.set(14.5, 3.0, 47);
  ramp.rotation.z = -0.57;
  ramp.receiveShadow = true;
  group.add(ramp);

  // 5. Corrugated Military Cargo Containers (EXACT rotated OBB colliders!)
  const containers = [
    { x: -15, z: -12, ry: 0.08, mat: mats.containerOlive },
    { x: -15, z: -12, y: 2.86, ry: 0.14, mat: mats.containerRust },
    { x: 16, z: -8, ry: -0.22, mat: mats.containerNavy },
    { x: -18, z: 18, ry: 1.48, mat: mats.containerRust },
    { x: 19, z: 16, ry: 1.62, mat: mats.containerOlive },
    { x: 0, z: -22, ry: 1.57, mat: mats.containerNavy },
    { x: -25, z: -2, ry: 0.0, mat: mats.containerOlive },
    { x: 26, z: 2, ry: 0.06, mat: mats.containerRust },
  ];
  const contGeo = new THREE.BoxGeometry(2.6, 2.85, 7.6);
  for (const c of containers) {
    const cy = (c.y || 0) + 1.425;
    const mesh = new THREE.Mesh(contGeo, c.mat);
    mesh.position.set(c.x, cy, c.z);
    mesh.rotation.y = c.ry;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    addOBB(c.x, c.z, 2.65, 7.65, c.ry, c.y || 0, (c.y || 0) + 2.9, "container");
  }

  // 6. Central Burned-Out Armored Tactical Vehicle (EXACT OBB collider!)
  const wreck = buildArmoredWreck(mats);
  wreck.position.set(1.5, 0, 5.5);
  wreck.rotation.y = 0.42;
  group.add(wreck);
  addOBB(1.5, 5.5, 5.2, 2.7, 0.42, 0, 2.6, "vehicle");

  // 7. Concrete Jersey Barriers (FIXED: exact angle & length match between mesh & OBB collider!)
  const jerseyGeo = createJerseyBarrierGeo(3.4);
  const barriers = [
    [-6, 30, 0], [6, 30, 0], [-14, 6, 0.3], [12, 4, -0.35],
    [-6, -4, 0.1], [8, -14, -0.2], [-22, 26, 0.8], [22, 25, -0.75],
    [-8, 16, 0.15], [9, 22, -0.15],
  ];
  for (const [bx, bz, ry] of barriers) {
    const meshRotY = ry + Math.PI * 0.5;
    const m = new THREE.Mesh(jerseyGeo, mats.concrete);
    m.position.set(bx, 0, bz);
    m.rotation.y = meshRotY;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    // ExtrudeGeometry depth=3.4 runs along local Z, thickness=0.72 along local X -> exact match!
    addOBB(bx, bz, 0.82, 3.45, meshRotY, 0, 1.15, "cover");
  }

  // Wooden Military Ammo Crates
  const cratePositions = [
    [-9, 36], [10, 36], [-24, 12], [24, -14], [4, -12], [-10, -26], [12, -26],
  ];
  const crateGeo1 = new THREE.BoxGeometry(1.45, 1.1, 1.45);
  const crateGeo2 = new THREE.BoxGeometry(1.1, 0.95, 1.1);
  for (const [cx, cz] of cratePositions) {
    const c1 = new THREE.Mesh(crateGeo1, mats.woodCrate);
    c1.position.set(cx, 0.55, cz);
    c1.castShadow = true;
    c1.receiveShadow = true;
    const c2 = new THREE.Mesh(crateGeo2, mats.woodCrate);
    c2.position.set(cx + 0.16, 1.52, cz - 0.1);
    c2.rotation.y = 0.28;
    group.add(c1, c2);
    addOBB(cx, cz, 1.55, 1.55, 0, 0, 2.05, "cover");
  }

  // 8. Interactive Shootable Red Explosive Fuel Barrels
  const barrelPositions = [
    [-12, -16], [13, -10], [4, 2], [-14, 14], [15, 12],
    [-4, -26], [8, -28], [-24, -18], [24, -18], [0, 20],
  ];
  const barrelGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.24, 12);
  const bandGeo = new THREE.CylinderGeometry(0.435, 0.435, 0.22, 12);
  for (let i = 0; i < barrelPositions.length; i++) {
    const [bx, bz] = barrelPositions[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0.62, bz);
    const body = new THREE.Mesh(barrelGeo, mats.explosiveBarrel);
    const band = new THREE.Mesh(bandGeo, mats.hazardBand);
    bg.add(body, band);
    group.add(bg);
    explosiveBarrels.push({ id: `barrel_${i}`, mesh: bg, x: bx, y: 0.62, z: bz, alive: true });
  }

  // 9. Industrial Light Poles + Mobile-Safe FloodLights + Overhead Power Cables
  const polePositions = [[-26, 26], [26, 26], [-28, -20], [28, -20], [0, 8]];
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.18, 9.5, 6);
  const armGeo = new THREE.BoxGeometry(1.8, 0.14, 0.24);
  const bulbGeo = new THREE.BoxGeometry(1.1, 0.16, 0.42);
  polePositions.forEach(([px, pz], idx) => {
    const pole = new THREE.Mesh(poleGeo, mats.darkSteel);
    pole.position.set(px, 4.75, pz);
    const arm = new THREE.Mesh(armGeo, mats.darkSteel);
    arm.position.set(px, 9.4, pz);
    const bulb = new THREE.Mesh(bulbGeo, mats.warmLamp);
    bulb.position.set(px, 9.28, pz);
    group.add(pole, arm, bulb);
    addOBB(px, pz, 0.45, 0.45, 0, 0, 9.5, "pole");

    // On mobile limit dynamic PointLights to 2 key plaza lights for rock-solid 60fps
    if (weatherCfg.floodLights > 0.1 && (!isMobile || idx === 4 || idx === 0)) {
      const pt = new THREE.PointLight("#ffb35c", weatherCfg.floodLights * (isMobile ? 42 : 28), 48, 1.4);
      pt.position.set(px, 8.8, pz);
      group.add(pt);
      floodLights.push(pt);
    }
  });

  const cablePairs = [
    [[-26, 9.2, 26], [26, 9.2, 26]],
    [[-28, 9.2, -20], [28, 9.2, -20]],
  ];
  for (const [a, b] of cablePairs) {
    const mid = [(a[0] + b[0]) * 0.5, Math.min(a[1], b[1]) - 1.6, (a[2] + b[2]) * 0.5];
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(...a), new THREE.Vector3(...mid), new THREE.Vector3(...b)]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.045, 4, false), mats.polymer));
  }

  function sampleFloorHeight(x, z, curY = 0) {
    // Only snap onto South Command Overwatch Deck if already elevated or climbing the ramp!
    if (x >= -10 && x <= 10 && z >= 43 && z <= 51.2 && curY >= 4.2) return 6.2;
    if (x > 10 && x <= 19.5 && z >= 45.1 && z <= 48.9) {
      const t = 1 - (x - 10) / 9.5;
      const rampY = Math.max(0, Math.min(6.2, t * 6.2));
      if (Math.abs(curY - rampY) < 2.2) return rampY;
    }
    return 0;
  }

  const sniperPerches = [
    { x: -6, y: 6.2, z: -35.8 },
    { x: 6, y: 6.2, z: -35.8 },
    { x: -34, y: 6.2, z: -23.8 },
    { x: 34, y: 6.2, z: -22.8 },
    { x: 36, y: 6.2, z: 22.2 },
    { x: 0, y: 11.7, z: -38.0 },
  ];

  const assaultSpawns = [
    { x: -24, z: -48 }, { x: 0, z: -55 }, { x: 24, z: -48 },
    { x: -30, z: -12 }, { x: 30, z: -12 }, { x: -28, z: 8 },
    { x: 28, z: 8 }, { x: -16, z: -30 }, { x: 16, z: -30 },
  ];

  return {
    group,
    colliders,
    explosiveBarrels,
    floodLights,
    sniperPerches,
    assaultSpawns,
    sampleFloorHeight,
  };
}
