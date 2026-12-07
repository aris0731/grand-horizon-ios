import * as THREE from "three";

function createJerseyBarrierGeo(length = 3.2) {
  const s = new THREE.Shape();
  s.moveTo(-0.34, 0);
  s.lineTo(0.34, 0);
  s.lineTo(0.30, 0.24);
  s.lineTo(0.14, 0.56);
  s.lineTo(0.11, 1.05);
  s.lineTo(-0.11, 1.05);
  s.lineTo(-0.14, 0.56);
  s.lineTo(-0.30, 0.24);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: length,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 1,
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
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 2,
  });
  hullGeo.translate(0, 0, -1.125);
  const hull = new THREE.Mesh(hullGeo, mats.containerOlive);
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  // Armored Slit Windows
  const wind = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 1.85), mats.tacticalGlass);
  wind.position.set(1.06, 1.84, 0);
  wind.rotation.z = 0.5;
  g.add(wind);

  // Roof Turret Shield Ring
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.42, 12), mats.darkSteel);
  turret.position.set(-0.35, 2.46, 0);
  g.add(turret);

  // 4 Heavy Off-Road Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.44, 16);
  wheelGeo.rotateX(Math.PI / 2);
  for (const [wx, wz] of [[-1.55, -1.2], [1.45, -1.2], [-1.55, 1.2], [1.45, 1.2]]) {
    const w = new THREE.Mesh(wheelGeo, mats.polymer);
    w.position.set(wx, 0.56, wz);
    w.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.48, 10), mats.darkSteel);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.56, wz);
    g.add(w, hub);
  }
  return g;
}

function buildUrbanBuilding(w, h, d, mats, wallMat, hasBalcony = false) {
  const g = new THREE.Group();

  // Main Concrete / Stucco Structure
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Roof Parapet Walls & Coping Trim (architectural depth!)
  const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.52, d + 0.36), mats.bunker);
  trim.position.y = h + 0.26;
  g.add(trim);

  // Rooftop HVAC Units & Satellite Dish
  const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.25, 1.8), mats.darkSteel);
  hvac.position.set(w * 0.22, h + 1.1, -d * 0.18);
  hvac.castShadow = true;
  g.add(hvac);

  const dishMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), mats.darkSteel);
  dishMast.position.set(-w * 0.28, h + 1.3, d * 0.22);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), mats.chromeBarrel);
  dish.position.set(-w * 0.28, h + 2.35, d * 0.22);
  dish.rotation.x = Math.PI * 0.72;
  g.add(dishMast, dish);

  // Recessed Dark Reflective Windows with Concrete Lintels & Sills
  const floors = Math.max(1, Math.floor(h / 3.8));
  const cols = Math.max(2, Math.floor(w / 4.2));
  for (let f = 0; f < floors; f++) {
    const wy = 2.3 + f * 3.6;
    for (let c = 0; c < cols; c++) {
      const wx = -w * 0.5 + ((c + 0.5) / cols) * w;
      for (const side of [-1, 1]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.65, 0.16), mats.tacticalGlass);
        win.position.set(wx, wy, side * (d * 0.5 + 0.04));
        const sill = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.18, 0.38), mats.bunker);
        sill.position.set(wx, wy - 0.88, side * (d * 0.5 + 0.12));
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.22, 0.34), mats.bunker);
        lintel.position.set(wx, wy + 0.9, side * (d * 0.5 + 0.1));
        g.add(win, sill, lintel);
      }
    }
  }

  if (hasBalcony) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 0.35, 2.4), mats.concrete);
    slab.position.set(0, 6.0, d * 0.5 + 1.2);
    slab.castShadow = true;
    slab.receiveShadow = true;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 1.05, 0.22), mats.bunker);
    rail.position.set(0, 6.65, d * 0.5 + 2.28);
    g.add(slab, rail);
  }

  return g;
}

/**
 * Builds the Ultra-Dense "Blackline Outpost" Urban Combat Sector (136m x 136m).
 * Returns world group, solid colliders, climbable deck zones, sniper perches,
 * enemy spawn lanes, explosive fuel barrels, and dynamic floodlights.
 */
export function buildUrbanSector(mats, weatherCfg) {
  const group = new THREE.Group();
  const colliders = []; // { minX, maxX, minZ, maxZ, minY, maxY, kind }
  const explosiveBarrels = [];
  const floodLights = [];

  function addCol(cx, cz, w, d, minY, maxY, kind = "solid") {
    colliders.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
      minY,
      maxY,
      kind,
    });
  }

  // 1. Wet / Weathered Urban Asphalt Plaza Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mats.asphalt);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Raised Concrete Sidewalks along East & West Buildings
  for (const sx of [-42, 42]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(14, 0.24, 128), mats.concrete);
    walk.position.set(sx, 0.12, 0);
    walk.receiveShadow = true;
    group.add(walk);
  }

  // 2. Perimeter Concrete Blast Walls + Distant Skyline Silhouette Blocks
  const wallConfigs = [
    [0, -64, 132, 6.5, 1.6],
    [0, 64, 132, 6.5, 1.6],
    [-64, 0, 1.6, 6.5, 132],
    [64, 0, 1.6, 6.5, 132],
  ];
  for (const [x, z, w, h, d] of wallConfigs) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.bunker);
    wall.position.set(x, h * 0.5, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    addCol(x, z, w, d, 0, h, "wall");
  }

  // Distant atmospheric city backdrop silhouettes outside perimeter
  const skylinePositions = [
    [-90, -88, 24, 34, 20], [-42, -96, 28, 42, 22], [18, -94, 26, 36, 22],
    [76, -86, 28, 48, 24], [-92, -16, 22, 32, 26], [92, -10, 24, 38, 28],
    [-88, 56, 24, 28, 24], [88, 52, 24, 30, 24],
  ];
  for (const [x, z, w, h, d] of skylinePositions) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.bunker);
    b.position.set(x, h * 0.5, z);
    group.add(b);
  }

  // 3. Multi-Story Urban Buildings Framing the Combat Zone (with Sniper Balconies!)
  const buildings = [
    // North Command Headquarters (main enemy stronghold + sniper balcony)
    { x: 0, z: -44, w: 30, h: 11.5, d: 14, mat: mats.concrete, balcony: true },
    // North-West Barracks
    { x: -38, z: -34, w: 18, h: 11.2, d: 18, mat: mats.stucco, balcony: true },
    // North-East Telecom Tower Block
    { x: 38, z: -32, w: 18, h: 14.5, d: 16, mat: mats.concrete, balcony: true },
    // Mid-West Warehouse
    { x: -42, z: 8, w: 16, h: 9.2, d: 24, mat: mats.bunker, balcony: false },
    // Mid-East Apartment Block
    { x: 42, z: 10, w: 16, h: 11.5, d: 22, mat: mats.stucco, balcony: true },
  ];

  for (const b of buildings) {
    const mesh = buildUrbanBuilding(b.w, b.h, b.d, mats, b.mat, b.balcony);
    mesh.position.set(b.x, 0, b.z);
    group.add(mesh);
    addCol(b.x, b.z, b.w, b.d, 0, b.h + 1, "building");
  }

  // 4. South Player Command Overwatch Deck (2nd Floor Sniper Nest + Walkable Ramp!)
  const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(20, 0.6, 8), mats.concrete);
  deckSlab.position.set(0, 5.9, 47);
  deckSlab.castShadow = true;
  deckSlab.receiveShadow = true;
  group.add(deckSlab);
  // Concrete pillars supporting deck
  for (const px of [-9.2, -3.2, 3.2, 9.2]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5.9, 0.8), mats.bunker);
    pil.position.set(px, 2.95, 43.5);
    pil.castShadow = true;
    group.add(pil);
  }
  // Waist-high sniper cover parapet along front edge of Overwatch Deck
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(20, 1.05, 0.45), mats.bunker);
  parapet.position.set(0, 6.72, 43.2);
  parapet.castShadow = true;
  group.add(parapet);
  // Walkable Ramp on East side connecting ground (x=18, z=47) up to deck (x=10, z=47)
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.4, 3.4), mats.darkSteel);
  ramp.position.set(14.5, 3.0, 47);
  ramp.rotation.z = -0.58;
  ramp.receiveShadow = true;
  group.add(ramp);

  // 5. Corrugated Military Cargo Containers (40ft tactical corridors & sightlines)
  const containers = [
    { x: -15, z: -12, ry: 0.08, mat: mats.containerOlive },
    { x: -15, z: -12, y: 2.9, ry: 0.14, mat: mats.containerRust }, // Stacked 2-high!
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

    const rot90 = Math.abs(Math.sin(c.ry)) > 0.7;
    const cw = rot90 ? 7.6 : 2.6;
    const cd = rot90 ? 2.6 : 7.6;
    addCol(c.x, c.z, cw, cd, c.y || 0, (c.y || 0) + 2.9, "container");
  }

  // 6. Central Burned-Out Armored Tactical Vehicle (MRAP Wreck)
  const wreck = buildArmoredWreck(mats);
  wreck.position.set(1.5, 0, 5.5);
  wreck.rotation.y = 0.42;
  group.add(wreck);
  addCol(1.5, 5.5, 5.2, 3.0, 0, 2.6, "vehicle");

  // 7. Concrete Jersey Barriers & Sandbag Bunkers (Waist-High Tactical Cover!)
  const jerseyGeo = createJerseyBarrierGeo(3.4);
  const barriers = [
    [-6, 30, 0], [6, 30, 0], [-14, 6, 0.3], [12, 4, -0.35],
    [-6, -4, 0.1], [8, -14, -0.2], [-22, 26, 0.8], [22, 25, -0.75],
    [-8, 16, 0.15], [9, 22, -0.15],
  ];
  for (const [bx, bz, ry] of barriers) {
    const m = new THREE.Mesh(jerseyGeo, mats.concrete);
    m.position.set(bx, 0, bz);
    m.rotation.y = ry + Math.PI * 0.5;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    addCol(bx, bz, 3.3, 0.85, 0, 1.08, "cover");
  }

  // Wooden Military Ammo Crates & Sandbag Clusters
  const cratePositions = [
    [-9, 36], [10, 36], [-24, 12], [24, -14], [4, -12], [-10, -26], [12, -26],
  ];
  for (const [cx, cz] of cratePositions) {
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.4), mats.woodCrate);
    c1.position.set(cx, 0.55, cz);
    c1.castShadow = true;
    c1.receiveShadow = true;
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 1.1), mats.woodCrate);
    c2.position.set(cx + 0.18, 1.52, cz - 0.12);
    c2.rotation.y = 0.28;
    c2.castShadow = true;
    group.add(c1, c2);
    addCol(cx, cz, 1.6, 1.6, 0, 2.0, "cover");
  }

  // 8. Interactive Shootable Red Explosive Fuel Barrels!
  const barrelPositions = [
    [-12, -16], [13, -10], [4, 2], [-14, 14], [15, 12],
    [-4, -26], [8, -28], [-24, -18], [24, -18], [0, 20],
  ];
  const barrelGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.24, 14);
  const bandGeo = new THREE.CylinderGeometry(0.435, 0.435, 0.22, 14);
  for (let i = 0; i < barrelPositions.length; i++) {
    const [bx, bz] = barrelPositions[i];
    const bg = new THREE.Group();
    bg.position.set(bx, 0.62, bz);
    const body = new THREE.Mesh(barrelGeo, mats.explosiveBarrel);
    body.castShadow = true;
    body.receiveShadow = true;
    const band = new THREE.Mesh(bandGeo, mats.hazardBand);
    bg.add(body, band);
    group.add(bg);
    explosiveBarrels.push({
      id: `barrel_${i}`,
      mesh: bg,
      x: bx,
      y: 0.62,
      z: bz,
      alive: true,
    });
  }

  // 9. Industrial Streetlight Towers + Real Warm PointLights + Overhead Power Cables!
  const polePositions = [
    [-26, 26], [26, 26], [-28, -20], [28, -20], [0, 8],
  ];
  for (const [px, pz] of polePositions) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 9.5, 8), mats.darkSteel);
    pole.position.set(px, 4.75, pz);
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.24), mats.darkSteel);
    arm.position.set(px, 9.4, pz);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.42), mats.warmLamp);
    bulb.position.set(px, 9.28, pz);
    group.add(pole, arm, bulb);

    if (weatherCfg.floodLights > 0.1) {
      const pt = new THREE.PointLight("#ffb35c", weatherCfg.floodLights * 28, 36, 1.5);
      pt.position.set(px, 8.8, pz);
      group.add(pt);
      floodLights.push(pt);
    }
  }

  // Sagging Overhead Power Cables connecting poles (authentic urban visual framing!)
  const cablePairs = [
    [[-26, 9.2, 26], [26, 9.2, 26]],
    [[-28, 9.2, -20], [28, 9.2, -20]],
    [[-26, 9.2, 26], [-28, 9.2, -20]],
    [[26, 9.2, 26], [28, 9.2, -20]],
  ];
  for (const [a, b] of cablePairs) {
    const mid = [(a[0] + b[0]) * 0.5, Math.min(a[1], b[1]) - 1.8, (a[2] + b[2]) * 0.5];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...a),
      new THREE.Vector3(...mid),
      new THREE.Vector3(...b),
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.045, 5, false), mats.polymer);
    group.add(cable);
  }

  // Elevation helper: handles ground + climbable South Overwatch Deck & East Ramp!
  function sampleFloorHeight(x, z) {
    // On top of South Command Overwatch Deck
    if (x >= -10 && x <= 10 && z >= 43 && z <= 51.2) return 6.2;
    // On East steel ramp (x from 10 to 19.5)
    if (x > 10 && x <= 19.5 && z >= 45 && z <= 49) {
      const t = 1 - (x - 10) / 9.5;
      return Math.max(0, Math.min(6.2, t * 6.2));
    }
    return 0;
  }

  // High-elevation Rooftop & Balcony Sniper Perches
  const sniperPerches = [
    { x: -6, y: 6.2, z: -35.8 },
    { x: 6, y: 6.2, z: -35.8 },
    { x: -34, y: 6.2, z: -23.8 },
    { x: 34, y: 6.2, z: -22.8 },
    { x: 36, y: 6.2, z: 22.2 },
    { x: 0, y: 11.7, z: -38.0 },
  ];

  // Ground Assault Spawn Lanes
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
