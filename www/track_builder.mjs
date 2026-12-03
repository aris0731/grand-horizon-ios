// Apex Touge: Neon Drift — 3D Minimalist Low-Poly Mountain Touge Track Builder (Art of Rally × Thronefall Aesthetic)
// Builds closed Catmull-Rom spline road ribbons, red/white apex curbs, metallic guardrails,
// curvature-detected hairpin chevron signs, instanced faceted alpine/autumn trees, Torii gates, and streetlamps!
import * as THREE from "three";

const SAMPLES = 320;

function makeRoadTexture(roadHex, wet = false) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = roadHex;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle asphalt micro-grain
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256, y = (i * 137) % 512;
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(x, y, 2, 2);
  }
  // Crisp outer white boundary lines
  ctx.fillStyle = "rgba(248,250,252,0.82)";
  ctx.fillRect(10, 0, 6, 512);
  ctx.fillRect(240, 0, 6, 512);

  // Dashed touge golden-amber centerline
  ctx.fillStyle = wet ? "rgba(56, 189, 248, 0.85)" : "rgba(251, 191, 36, 0.88)";
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(124, y, 8, 52);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCurbTexture() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const ctx = c.getContext("2d");
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#dc2626" : "#f8fafc";
    ctx.fillRect(0, i * 64, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChevronTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 64;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 10;
  for (let x = 22; x <= 94; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x - 10, 12);
    ctx.lineTo(x + 12, 32);
    ctx.lineTo(x - 10, 52);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRibbonGeometry(points, rights, offsetL, offsetR, yOffset, uvRepeatV) {
  const n = points.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const p = points[idx];
    const r = rights[idx];
    const lx = p.x + r.x * offsetL;
    const ly = p.y + yOffset;
    const lz = p.z + r.z * offsetL;
    const rx = p.x + r.x * offsetR;
    const ry = p.y + yOffset;
    const rz = p.z + r.z * offsetR;
    positions.push(lx, ly, lz, rx, ry, rz);
    const v = (i / n) * uvRepeatV;
    uvs.push(0, v, 1, v);
  }

  for (let i = 0; i < n; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, c, b, b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildGuardrailWall(points, rights, sideSign, halfW, height = 1.25) {
  const n = points.length;
  const positions = [];
  const indices = [];
  const offset = sideSign * (halfW + 1.05);

  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const p = points[idx];
    const r = rights[idx];
    const bx = p.x + r.x * offset;
    const by = p.y + 0.25;
    const bz = p.z + r.z * offset;
    positions.push(bx, by, bz, bx, by + height, bz);
  }
  for (let i = 0; i < n; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildTougeTrack(trackDef) {
  const root = new THREE.Group();
  const halfW = (trackDef.roadWidth || 15.5) * 0.5;

  const ctrlPts = trackDef.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(ctrlPts, true, "centripetal", 0.5);
  const totalLen = curve.getLength();
  const points = curve.getSpacedPoints(SAMPLES);
  points.pop(); // closed loop: keep exact SAMPLES unique vertices

  const tangents = [];
  const rights = [];
  const curvatures = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < SAMPLES; i++) {
    const prev = points[(i - 1 + SAMPLES) % SAMPLES];
    const next = points[(i + 1) % SAMPLES];
    const tan = new THREE.Vector3().subVectors(next, prev).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    tangents.push(tan);
    rights.push(right);
  }
  for (let i = 0; i < SAMPLES; i++) {
    const tPrev = tangents[(i - 2 + SAMPLES) % SAMPLES];
    const tNext = tangents[(i + 2) % SAMPLES];
    // Signed curvature (+ = right turn, - = left turn)
    const crossY = tPrev.z * tNext.x - tPrev.x * tNext.z;
    curvatures.push(crossY);
  }

  // 1. Wide Stylized Low-Poly Valley Floor / Coastal Water
  const groundGeo = new THREE.PlaneGeometry(1800, 1800, 32, 32);
  groundGeo.rotateX(-Math.PI / 2);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gx = gPos.getX(i), gz = gPos.getZ(i);
    if (trackDef.mood !== "coastal") {
      const distCenter = Math.hypot(gx - 80, gz);
      const hill = Math.max(0, (distCenter - 320) * 0.08) + Math.sin(gx * 0.015) * Math.cos(gz * 0.015) * 3.5;
      gPos.setY(i, -4.5 + hill);
    } else {
      gPos.setY(i, -4.2);
    }
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({
    color: trackDef.groundColor,
    roughness: trackDef.mood === "coastal" ? 0.25 : 0.92,
    metalness: trackDef.mood === "coastal" ? 0.35 : 0.02,
    flatShading: true,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  root.add(ground);

  // 2. Road Sub-Embankment (Elevated Highway / Mountain Cliff Skirt so road never floats!)
  const skirtGeo = buildRibbonGeometry(points, rights, -(halfW + 3.2), halfW + 3.2, -1.6, 1);
  const skirtMat = new THREE.MeshStandardMaterial({ color: "#1e2430", roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  root.add(new THREE.Mesh(skirtGeo, skirtMat));

  // 3. Asphalt Track Ribbon (Crisp markings + wet reflection on Midnight Rain!)
  const roadTex = makeRoadTexture(trackDef.roadColor, trackDef.wet);
  const roadGeo = buildRibbonGeometry(points, rights, -halfW, halfW, 0.02, Math.round(totalLen / 18));
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: trackDef.wet ? 0.20 : 0.72,
    metalness: trackDef.wet ? 0.42 : 0.08,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // 4. Red & White Apex Curbs along both road shoulders
  const curbTex = makeCurbTexture();
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.75 });
  root.add(new THREE.Mesh(buildRibbonGeometry(points, rights, -(halfW + 1.0), -halfW, 0.06, Math.round(totalLen / 6)), curbMat));
  root.add(new THREE.Mesh(buildRibbonGeometry(points, rights, halfW, halfW + 1.0, 0.06, Math.round(totalLen / 6)), curbMat));

  // 5. Sleek Metallic Touge Guardrails
  const railMat = new THREE.MeshStandardMaterial({
    color: trackDef.wet ? "#94a3b8" : "#cbd5e1",
    roughness: 0.38,
    metalness: 0.65,
    side: THREE.DoubleSide,
  });
  root.add(new THREE.Mesh(buildGuardrailWall(points, rights, -1, halfW, 1.05), railMat));
  root.add(new THREE.Mesh(buildGuardrailWall(points, rights, 1, halfW, 1.05), railMat));

  // 6. Start / Finish Archway at index 0
  const startP = points[0], startT = tangents[0], startR = rights[0];
  const archGroup = new THREE.Group();
  archGroup.position.copy(startP);
  archGroup.rotation.y = Math.atan2(startT.x, startT.z);
  const pillarMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4, flatShading: true });
  const neonMat = new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#ef4444", emissiveIntensity: 1.8 });
  for (const sx of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.5, 1.1), pillarMat);
    pil.position.set(sx * (halfW + 1.4), 4.25, 0);
    pil.castShadow = true;
    archGroup.add(pil);
  }
  const cross = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 4.2, 1.6, 1.4), new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.5 }));
  cross.position.set(0, 8.4, 0);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 2.4, 0.42, 1.5), neonMat);
  strip.position.set(0, 7.9, 0);
  archGroup.add(cross, strip);
  root.add(archGroup);

  // 7. Curvature-Detected Hairpin Chevron Signs + Crimson Torii Gates + Midnight Street Lamps
  const chevTex = makeChevronTexture();
  const chevMat = new THREE.MeshStandardMaterial({ map: chevTex, emissive: "#f59e0b", emissiveIntensity: 0.45, roughness: 0.4 });
  const lampPostMat = new THREE.MeshStandardMaterial({ color: "#334155", metalness: 0.7, roughness: 0.4 });
  const lampGlowMat = new THREE.MeshStandardMaterial({ color: "#fef08a", emissive: "#fbbf24", emissiveIntensity: 2.2 });
  const toriiMat = new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.5, flatShading: true });

  for (let i = 0; i < SAMPLES; i += 4) {
    const curv = curvatures[i];
    const p = points[i], t = tangents[i], r = rights[i];
    // Hairpin Chevron Sign on outer shoulder!
    if (Math.abs(curv) > 0.055) {
      const side = curv > 0 ? -1 : 1;
      const sign = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 0.18), chevMat);
      sign.position.set(p.x + r.x * side * (halfW + 2.2), p.y + 2.2, p.z + r.z * side * (halfW + 2.2));
      sign.lookAt(p.x - t.x * 12, p.y + 2.2, p.z - t.z * 12);
      root.add(sign);
    }

    // Japanese Streetlamps every 12 segments
    if (i % 12 === 0 && i > 0) {
      const side = (i / 12) % 2 === 0 ? 1 : -1;
      const lx = p.x + r.x * side * (halfW + 2.3);
      const lz = p.z + r.z * side * (halfW + 2.3);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 7.6, 6), lampPostMat);
      pole.position.set(lx, p.y + 3.8, lz);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.5), lampGlowMat);
      bulb.position.set(lx - r.x * side * 1.1, p.y + 7.5, lz - r.z * side * 1.1);
      root.add(pole, bulb);
    }

    // Crimson Torii Gates spanning the road on Shrine track!
    if (trackDef.hasTorii && i % 40 === 20) {
      const tg = new THREE.Group();
      tg.position.copy(p);
      tg.rotation.y = Math.atan2(t.x, t.z);
      for (const sx of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 10.5, 7), toriiMat);
        col.position.set(sx * (halfW + 1.9), 5.25, 0);
        tg.add(col);
      }
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 8.5, 1.1, 1.2), toriiMat);
      topBar.position.set(0, 10.2, 0);
      const subBar = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 5.2, 0.65, 0.8), toriiMat);
      subBar.position.set(0, 8.2, 0);
      tg.add(topBar, subBar);
      root.add(tg);
    }
  }

  // 8. Instanced Minimalist Low-Poly Alpine / Autumn Trees (Art of Rally / Thronefall vibe — 3 draw calls total!)
  const treeCandidates = [];
  for (let i = 0; i < SAMPLES; i += 2) {
    const p = points[i], r = rights[i];
    for (const side of [-1, 1]) {
      const distOut = halfW + 7 + ((i * 19 + (side > 0 ? 7 : 3)) % 28);
      const tx = p.x + r.x * side * distOut;
      const tz = p.z + r.z * side * distOut;
      // Verify tree doesn't overlap ANY other road segment!
      let clear = true;
      for (let k = 0; k < SAMPLES; k += 4) {
        if (Math.hypot(tx - points[k].x, tz - points[k].z) < halfW + 5.2) { clear = false; break; }
      }
      if (clear) treeCandidates.push({ x: tx, y: p.y - 0.6, z: tz, sc: 0.85 + ((i * 13) % 7) * 0.14, colIdx: i % trackDef.foliageColors.length });
    }
  }

  if (treeCandidates.length > 0 && trackDef.mood !== "coastal") {
    const count = treeCandidates.length;
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.32, 0.52, 4.2, 5),
      new THREE.MeshStandardMaterial({ color: "#4a3222", roughness: 0.9, flatShading: true }),
      count
    );
    const crown1Inst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(3.2, 6.2, 6),
      new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82, flatShading: true }),
      count
    );
    const crown2Inst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.3, 4.8, 6),
      new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82, flatShading: true }),
      count
    );
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const tr = treeCandidates[i];
      dummy.position.set(tr.x, tr.y + 2.0 * tr.sc, tr.z);
      dummy.rotation.set(0, i * 1.1, 0);
      dummy.scale.setScalar(tr.sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tr.x, tr.y + 6.2 * tr.sc, tr.z);
      dummy.updateMatrix();
      crown1Inst.setMatrixAt(i, dummy.matrix);
      col.set(trackDef.foliageColors[tr.colIdx]);
      crown1Inst.setColorAt(i, col);

      dummy.position.set(tr.x, tr.y + 9.2 * tr.sc, tr.z);
      dummy.updateMatrix();
      crown2Inst.setMatrixAt(i, dummy.matrix);
      col.offsetHSL(0, 0, 0.06);
      crown2Inst.setColorAt(i, col);
    }
    root.add(trunkInst, crown1Inst, crown2Inst);
  }

  // 9. Distant Faceted Mountain Silhouette Ring (Thronefall / Monument Valley horizon framing!)
  const peakMat = new THREE.MeshStandardMaterial({
    color: trackDef.mood === "midnight" ? "#0f172a" : trackDef.mood === "shrine" ? "#3b1d36" : "#27374d",
    roughness: 0.92,
    flatShading: true,
  });
  for (let m = 0; m < 18; m++) {
    const a = (m / 18) * Math.PI * 2;
    const dist = 500 + (m % 3) * 90;
    const h = 85 + (m % 4) * 38;
    const r = 75 + (m % 3) * 28;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), peakMat);
    peak.position.set(80 + Math.cos(a) * dist, h * 0.42 - 12, Math.sin(a) * dist);
    peak.rotation.y = m * 0.7;
    root.add(peak);
  }

  return {
    root,
    def: trackDef,
    points,
    tangents,
    rights,
    curvatures,
    halfW,
    totalLen,
    samples: SAMPLES,
  };
}

/**
 * Fast spline projection around hintIdx (checks local window +-24, falls back to full scan).
 */
export function projectOntoTrack(track, x, z, hintIdx = -1) {
  const pts = track.points;
  const n = pts.length;
  let bestIdx = 0;
  let bestD2 = Infinity;

  if (hintIdx >= 0) {
    for (let o = -22; o <= 22; o++) {
      const i = (hintIdx + o + n) % n;
      const dx = x - pts[i].x, dz = z - pts[i].z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
    }
  }
  if (bestD2 > 1800 || hintIdx < 0) {
    for (let i = 0; i < n; i++) {
      const dx = x - pts[i].x, dz = z - pts[i].z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; bestIdx = i; }
    }
  }

  const p = pts[bestIdx];
  const r = track.rights[bestIdx];
  const t = track.tangents[bestIdx];
  const lateral = (x - p.x) * r.x + (z - p.z) * r.z;
  return {
    idx: bestIdx,
    progress: bestIdx / n,
    point: p,
    tangent: t,
    right: r,
    lateral,
    curvature: track.curvatures[bestIdx],
  };
}
