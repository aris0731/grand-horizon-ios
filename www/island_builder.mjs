import * as THREE from "three";

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Deterministic terrain height function shared across terrain mesh, buildings,
 * players, AI bots, vehicles, loot, and projectiles.
 */
export function createHeightSampler(mapCfg) {
  const half = mapCfg.size * 0.5;
  const coastR = half * 0.86;
  const pois = mapCfg.pois;
  const isScifi = mapCfg.id === "scifi";
  const isCartoon = mapCfg.id === "cartoon";

  function rawHeight(x, z) {
    const r = Math.hypot(x, z);
    const edgeT = Math.max(0, Math.min(1, (r - coastR * 0.68) / (coastR * 0.34)));
    const coastMask = 1 - edgeT * edgeT * (3 - 2 * edgeT);

    let h =
      Math.sin(x * 0.014 + 0.5) * Math.cos(z * 0.013 - 0.3) * 11.5 +
      Math.sin((x + z) * 0.025) * 4.5 +
      Math.cos(x * 0.041 - z * 0.037) * 1.9 +
      7.5;

    if (isScifi) {
      // Stepped tactical plateaus & central arena bowl
      const step = Math.round(h / 4.2) * 4.2;
      h = h * 0.45 + step * 0.55;
    } else if (isCartoon) {
      // Gentle vibrant rolling island hills
      h = h * 0.85 + Math.sin(x * 0.009) * 3.5 + 1.5;
    } else {
      // Military ridge near radar hill (center)
      const centerRidge = Math.exp(-(r * r) / (115 * 115)) * 10.5;
      h += centerRidge;
    }

    const landH = h * coastMask - (1 - coastMask) * 4.8;
    return Math.max(-4.5, landH);
  }

  // Precompute flat plateau elevation for each POI so buildings never float
  const poiHeights = pois.map((p) => ({
    ...p,
    baseY: Math.max(2.2, rawHeight(p.x, p.z)),
  }));

  return function sampleHeight(x, z) {
    let h = rawHeight(x, z);
    for (let i = 0; i < poiHeights.length; i++) {
      const p = poiHeights[i];
      const d = Math.hypot(x - p.x, z - p.z);
      const flatR = p.radius * 0.72;
      const blendR = p.radius * 1.25;
      if (d < blendR) {
        const t = d <= flatR ? 1 : 1 - (d - flatR) / (blendR - flatR);
        const smooth = t * t * (3 - 2 * t);
        h = h * (1 - smooth) + p.baseY * smooth;
      }
    }
    return h;
  };
}

export function buildIslandWorld(mapCfg) {
  const group = new THREE.Group();
  const sampleHeight = createHeightSampler(mapCfg);
  const colliders = []; // { minX, maxX, minZ, maxZ, maxY, minY, kind }
  const lootAnchors = [];
  const vehicleAnchors = [];
  const rng = makeRng(mapCfg.id === "military" ? 101 : mapCfg.id === "scifi" ? 202 : 303);

  const size = mapCfg.size;
  const segs = 104;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(mapCfg.sandColor);
  const cLow = new THREE.Color(mapCfg.groundLow);
  const cMid = new THREE.Color(mapCfg.groundMid);
  const cHigh = new THREE.Color(mapCfg.groundHigh);
  const cRoad = new THREE.Color(mapCfg.roadColor);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = sampleHeight(x, z);
    pos.setY(i, y);

    // Subtle road ring around r ~ 155m for tactical vehicle travel
    const r = Math.hypot(x, z);
    const onRingRoad = Math.abs(r - 158) < 6.2 && y > 1.2;
    const onCrossRoad = (Math.abs(x) < 5.0 || Math.abs(z) < 5.0) && r < 205 && y > 1.2;

    if (onRingRoad || onCrossRoad) {
      tmp.copy(cRoad);
    } else if (y < 1.35) {
      tmp.copy(cSand);
    } else if (y < 9.5) {
      tmp.copy(cLow).lerp(cMid, (y - 1.35) / 8.15);
    } else {
      tmp.copy(cMid).lerp(cHigh, Math.min(1, (y - 9.5) / 14));
    }
    const jitter = (hash2(x * 0.17, z * 0.17) - 0.5) * 0.05;
    colors[i * 3] = Math.max(0, Math.min(1, tmp.r + jitter));
    colors[i * 3 + 1] = Math.max(0, Math.min(1, tmp.g + jitter));
    colors[i * 3 + 2] = Math.max(0, Math.min(1, tmp.b + jitter));
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04,
      flatShading: true,
    })
  );
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Sparkling Low-Poly Ocean surrounding the island
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size * 3.2, size * 3.2),
    new THREE.MeshStandardMaterial({
      color: mapCfg.waterColor,
      roughness: 0.25,
      metalness: 0.18,
    })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.8;
  group.add(waterMesh);

  // Materials for POI buildings & cover structures
  const matPrimary = new THREE.MeshStandardMaterial({
    color: mapCfg.buildingPrimary,
    roughness: 0.78,
    metalness: mapCfg.id === "scifi" ? 0.28 : 0.08,
    flatShading: true,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    color: mapCfg.buildingAccent,
    roughness: 0.55,
    metalness: mapCfg.id === "scifi" ? 0.35 : 0.15,
    flatShading: true,
  });
  const matRoof = new THREE.MeshStandardMaterial({
    color: mapCfg.roofColor,
    roughness: 0.72,
    metalness: 0.12,
    flatShading: true,
  });
  const matWindow = new THREE.MeshStandardMaterial({
    color: mapCfg.id === "scifi" ? "#38bdf8" : "#1e293b",
    emissive: mapCfg.id === "scifi" ? "#0284c7" : "#000000",
    emissiveIntensity: mapCfg.id === "scifi" ? 0.65 : 0,
    roughness: 0.25,
  });
  const matContainerA = new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.65, flatShading: true });
  const matContainerB = new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.65, flatShading: true });
  const matContainerC = new THREE.MeshStandardMaterial({ color: "#ca8a04", roughness: 0.65, flatShading: true });

  function addBoxCollider(cx, cz, w, d, baseY, h, kind = "building") {
    colliders.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
      minY: baseY,
      maxY: baseY + h,
      kind,
    });
  }

  // Build each POI compound (crisp, distinctive silhouette + solid cover + loot points around entrances)
  for (const poi of mapCfg.pois) {
    const count = poi.buildings || 5;
    const baseY = sampleHeight(poi.x, poi.z);

    // Center landmark monument per POI
    if (mapCfg.id === "scifi") {
      // Glowing Sci-Fi Energy Pylon / Geodesic Dome
      const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(7.2, 1), matPrimary);
      dome.scale.set(1, 0.62, 1);
      dome.position.set(poi.x, baseY + 2.6, poi.z);
      dome.castShadow = true;
      dome.receiveShadow = true;
      group.add(dome);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.45, 6, 16), matWindow);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(poi.x, baseY + 4.8, poi.z);
      group.add(ring);
      addBoxCollider(poi.x, poi.z, 11.5, 11.5, baseY, 7.2, "building");
    } else if (mapCfg.id === "cartoon") {
      // Vibrant Coastal Tower / Pavilion
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.4, 13, 8), matPrimary);
      tower.position.set(poi.x, baseY + 6.5, poi.z);
      tower.castShadow = true;
      tower.receiveShadow = true;
      group.add(tower);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(4.6, 4.5, 8), matRoof);
      cap.position.set(poi.x, baseY + 15.2, poi.z);
      cap.castShadow = true;
      group.add(cap);
      addBoxCollider(poi.x, poi.z, 7.6, 7.6, baseY, 15, "building");
    } else {
      // Military Watchtower / Radar Dish
      const base = new THREE.Mesh(new THREE.BoxGeometry(6.2, 11.5, 6.2), matAccent);
      base.position.set(poi.x, baseY + 5.75, poi.z);
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);
      const dish = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.2, 10), matPrimary);
      dish.position.set(poi.x, baseY + 13.0, poi.z);
      dish.rotation.x = Math.PI * 0.72;
      group.add(dish);
      addBoxCollider(poi.x, poi.z, 6.4, 6.4, baseY, 12.5, "building");
    }

    // Surrounding compound buildings & shipping containers
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const dist = 16 + rng() * (poi.radius * 0.52);
      const bx = poi.x + Math.cos(ang) * dist;
      const bz = poi.z + Math.sin(ang) * dist;
      const by = sampleHeight(bx, bz);
      if (by < 1.2) continue;

      const isContainer = i % 3 === 2;
      if (isContainer) {
        const w = 8.4;
        const d = 3.4;
        const h = 3.4;
        const cMat = i % 2 === 0 ? matContainerA : i % 3 === 0 ? matContainerB : matContainerC;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cMat);
        mesh.position.set(bx, by + h * 0.5, bz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        addBoxCollider(bx, bz, w, d, by, h, "cover");
      } else {
        const w = 9 + Math.floor(rng() * 6);
        const d = 8 + Math.floor(rng() * 5);
        const h = 5.4 + Math.floor(rng() * 2) * 3.2;

        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matPrimary);
        body.position.set(bx, by + h * 0.5, bz);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        // Roof trim or pitched roof
        if (mapCfg.id === "cartoon") {
          const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 3.6, 4), matRoof);
          roof.rotation.y = Math.PI / 4;
          roof.position.set(bx, by + h + 1.8, bz);
          roof.castShadow = true;
          group.add(roof);
        } else {
          const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.7, d + 0.6), matRoof);
          roof.position.set(bx, by + h + 0.35, bz);
          group.add(roof);
        }

        // Crisp dark window band
        const winBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 1.15, d + 0.14), matWindow);
        winBand.position.set(bx, by + h * 0.58, bz);
        group.add(winBand);

        addBoxCollider(bx, bz, w, d, by, h + 1.2, "building");
      }

      // Drop loot anchor right beside building entrance
      const lx = bx + Math.cos(ang + 1.4) * 7.8;
      const lz = bz + Math.sin(ang + 1.4) * 7.8;
      lootAnchors.push({ x: lx, z: lz, y: sampleHeight(lx, lz), poiId: poi.id });
    }

    // Add extra loot anchors & a roadside vehicle anchor near each POI
    for (let k = 0; k < 4; k++) {
      const a = rng() * Math.PI * 2;
      const r = 10 + rng() * (poi.radius * 0.72);
      const lx = poi.x + Math.cos(a) * r;
      const lz = poi.z + Math.sin(a) * r;
      if (sampleHeight(lx, lz) > 1.5) {
        lootAnchors.push({ x: lx, z: lz, y: sampleHeight(lx, lz), poiId: poi.id });
      }
    }
    const va = Math.atan2(poi.z, poi.x) + 0.28;
    const vx = Math.cos(va) * 158;
    const vz = Math.sin(va) * 158;
    vehicleAnchors.push({ x: vx, z: vz, y: sampleHeight(vx, vz), yaw: va + Math.PI * 0.5 });
  }

  // Extra ring-road vehicle anchors for 40 & 60 player scales
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.15;
    const vx = Math.cos(a) * 158;
    const vz = Math.sin(a) * 158;
    if (sampleHeight(vx, vz) > 1.2) {
      vehicleAnchors.push({ x: vx, z: vz, y: sampleHeight(vx, vz), yaw: a + Math.PI * 0.5 });
    }
  }

  // Helper: check point not inside building collider
  function hitsBuilding(x, z, pad = 2.5) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) {
        return true;
      }
    }
    return false;
  }

  // GPU-Instanced Low-Poly Trees (170 trees in 2 draw calls!)
  const treeCount = 170;
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.52, 3.6, 6);
  const foliageGeo =
    mapCfg.id === "scifi"
      ? new THREE.OctahedronGeometry(2.6, 0)
      : mapCfg.id === "cartoon"
        ? new THREE.DodecahedronGeometry(2.8, 0)
        : new THREE.ConeGeometry(2.7, 7.6, 6);

  const trunkInst = new THREE.InstancedMesh(
    trunkGeo,
    new THREE.MeshStandardMaterial({ color: mapCfg.treeTrunk, roughness: 0.9, flatShading: true }),
    treeCount
  );
  const foliageInst = new THREE.InstancedMesh(
    foliageGeo,
    new THREE.MeshStandardMaterial({ color: mapCfg.treeColor, roughness: 0.78, flatShading: true }),
    treeCount
  );
  foliageInst.castShadow = true;
  foliageInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let tPlaced = 0;
  for (let attempt = 0; attempt < 900 && tPlaced < treeCount; attempt++) {
    const a = rng() * Math.PI * 2;
    const r = 24 + Math.sqrt(rng()) * (size * 0.41);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = sampleHeight(x, z);
    if (y < 2.2) continue;
    if (Math.abs(r - 158) < 9.5) continue; // keep ring road clear for vehicles
    if (hitsBuilding(x, z, 5.5)) continue;

    const sc = 0.8 + rng() * 0.65;
    dummy.position.set(x, y + 1.8 * sc, z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(tPlaced, dummy.matrix);

    dummy.position.set(x, y + (mapCfg.id === "military" ? 5.6 : 4.6) * sc, z);
    dummy.updateMatrix();
    foliageInst.setMatrixAt(tPlaced, dummy.matrix);

    colliders.push({
      minX: x - 0.8 * sc,
      maxX: x + 0.8 * sc,
      minZ: z - 0.8 * sc,
      maxZ: z + 0.8 * sc,
      minY: y,
      maxY: y + 6 * sc,
      kind: "tree",
    });
    tPlaced++;
  }
  trunkInst.count = tPlaced;
  foliageInst.count = tPlaced;
  group.add(trunkInst, foliageInst);

  // GPU-Instanced Low-Poly Cover Boulders (75 rocks in 1 draw call!)
  const rockCount = 75;
  const rockInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(2.4, 0),
    new THREE.MeshStandardMaterial({ color: mapCfg.rockColor, roughness: 0.88, flatShading: true }),
    rockCount
  );
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;

  let rPlaced = 0;
  for (let attempt = 0; attempt < 400 && rPlaced < rockCount; attempt++) {
    const a = rng() * Math.PI * 2;
    const r = 18 + Math.sqrt(rng()) * (size * 0.42);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = sampleHeight(x, z);
    if (y < 1.0 || Math.abs(r - 158) < 9.0 || hitsBuilding(x, z, 4.5)) continue;

    const sx = 0.9 + rng() * 1.1;
    const sy = 0.65 + rng() * 0.75;
    const sz = 0.9 + rng() * 1.1;
    dummy.position.set(x, y + sy * 1.1, z);
    dummy.rotation.set(rng() * 0.6, rng() * Math.PI * 2, rng() * 0.6);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rockInst.setMatrixAt(rPlaced, dummy.matrix);

    const rad = Math.max(sx, sz) * 1.85;
    colliders.push({
      minX: x - rad,
      maxX: x + rad,
      minZ: z - rad,
      maxZ: z + rad,
      minY: y,
      maxY: y + sy * 2.4,
      kind: "rock",
    });
    rPlaced++;
  }
  rockInst.count = rPlaced;
  group.add(rockInst);

  return {
    group,
    sampleHeight,
    colliders,
    lootAnchors,
    vehicleAnchors,
  };
}
