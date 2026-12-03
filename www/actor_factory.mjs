import * as THREE from "three";

/**
 * High-visibility articulated Low-Poly Soldier Rig.
 * Clear bold silhouette + backpack + armored vest + glowing visor + held weapon + deployable parachute.
 */
export function createSoldierRig({ suit = "#3f6212", vest = "#1e293b", visor = "#f59e0b", isPlayer = false }) {
  const root = new THREE.Group();

  const matSuit = new THREE.MeshStandardMaterial({ color: suit, roughness: 0.65, flatShading: true });
  const matVest = new THREE.MeshStandardMaterial({ color: vest, roughness: 0.55, metalness: 0.2, flatShading: true });
  const matSkin = new THREE.MeshStandardMaterial({ color: "#e8be96", roughness: 0.72, flatShading: true });
  const matVisor = new THREE.MeshStandardMaterial({
    color: visor,
    emissive: visor,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  const matBoot = new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.85, flatShading: true });
  const matGun = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.42, metalness: 0.45, flatShading: true });

  // Torso & Tactical Vest
  const torso = new THREE.Group();
  torso.position.y = 1.05;
  root.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.4), matSuit);
  chest.castShadow = true;
  torso.add(chest);

  const armor = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.54, 0.46), matVest);
  armor.position.y = 0.04;
  armor.castShadow = true;
  torso.add(armor);

  // Distinct backpack for clear silhouette from behind (TPS) & overhead (TOP)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.24), matVest);
  pack.position.set(0, 0.06, -0.31);
  torso.add(pack);

  // High-contrast shoulder beacon strip so characters pop cleanly against terrain
  const shoulderStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.1, 0.48),
    new THREE.MeshStandardMaterial({
      color: isPlayer ? "#38bdf8" : visor,
      emissive: isPlayer ? "#0284c7" : visor,
      emissiveIntensity: 0.4,
      roughness: 0.3,
    })
  );
  shoulderStrip.position.y = 0.29;
  torso.add(shoulderStrip);

  // Head + Helmet + Glowing Tactical Visor
  const head = new THREE.Group();
  head.position.y = 0.56;
  torso.add(head);

  const face = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), matSkin);
  head.add(face);

  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.46), matVest);
  helmet.position.y = 0.12;
  helmet.castShadow = true;
  head.add(helmet);

  const visorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.12), matVisor);
  visorMesh.position.set(0, 0.04, 0.18);
  head.add(visorMesh);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.18, 0.72, 0);
  const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.26), matSuit);
  legLMesh.position.y = -0.36;
  legLMesh.castShadow = true;
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.34), matBoot);
  bootL.position.set(0, -0.64, 0.04);
  leftLeg.add(legLMesh, bootL);
  root.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.18, 0.72, 0);
  const legRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.26), matSuit);
  legRMesh.position.y = -0.36;
  legRMesh.castShadow = true;
  const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.34), matBoot);
  bootR.position.set(0, -0.64, 0.04);
  rightLeg.add(legRMesh, bootR);
  root.add(rightLeg);

  // Arms + Held Weapon
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.44, 0.26, 0.05);
  const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.58, 0.22), matSuit);
  armLMesh.position.y = -0.22;
  leftArm.add(armLMesh);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.44, 0.26, 0.05);
  const armRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.58, 0.22), matSuit);
  armRMesh.position.y = -0.22;
  rightArm.add(armRMesh);

  const gunGroup = new THREE.Group();
  gunGroup.position.set(-0.08, -0.32, 0.38);
  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.78), matGun);
  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 6), matGun);
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.03, 0.48);
  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: "#fde047" })
  );
  muzzleFlash.position.set(0, 0.03, 0.74);
  muzzleFlash.visible = false;
  gunGroup.add(gunBody, gunBarrel, muzzleFlash);
  rightArm.add(gunGroup);
  torso.add(rightArm);

  // Deployable Parachute Canopy
  const chuteGroup = new THREE.Group();
  chuteGroup.position.y = 2.4;
  chuteGroup.visible = false;
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.46),
    new THREE.MeshStandardMaterial({
      color: isPlayer ? "#f97316" : "#e2e8f0",
      roughness: 0.6,
      side: THREE.DoubleSide,
      flatShading: true,
    })
  );
  canopy.position.y = 1.6;
  chuteGroup.add(canopy);
  const lineMat = new THREE.LineBasicMaterial({ color: "#e2e8f0" });
  for (const [lx, lz] of [[-1.7, -0.6], [1.7, -0.6], [-1.7, 0.6], [1.7, 0.6]]) {
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -0.6, 0),
      new THREE.Vector3(lx, 1.8, lz),
    ]);
    chuteGroup.add(new THREE.Line(lineGeo, lineMat));
  }
  root.add(chuteGroup);

  // Overhead Enemy Marker & Health Bar (crisp 3D bar for enemies only)
  let hpBarBg = null;
  let hpBarFill = null;
  if (!isPlayer) {
    hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.14),
      new THREE.MeshBasicMaterial({ color: "#090d16", side: THREE.DoubleSide })
    );
    hpBarBg.position.set(0, 2.38, 0);
    hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.08, 0.09),
      new THREE.MeshBasicMaterial({ color: "#ef4444", side: THREE.DoubleSide })
    );
    hpBarFill.position.z = 0.01;
    hpBarBg.add(hpBarFill);
    root.add(hpBarBg);
  }

  return {
    root,
    torso,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    gunGroup,
    muzzleFlash,
    chuteGroup,
    hpBarBg,
    hpBarFill,
    matSuit,
    matVest,
    matVisor,
  };
}

export function animateSoldierRig(rig, { speed, aiming, parachuting, recoil, time }) {
  rig.chuteGroup.visible = parachuting;
  if (parachuting) {
    rig.leftLeg.rotation.x = 0.25 + Math.sin(time * 4) * 0.1;
    rig.rightLeg.rotation.x = -0.2 - Math.sin(time * 4) * 0.1;
    rig.leftArm.rotation.x = -2.4;
    rig.rightArm.rotation.x = -2.4;
    rig.torso.rotation.x = 0.08;
    return;
  }

  const walkAmp = Math.min(1, speed / 8.5) * 0.72;
  const phase = time * 11.5;
  rig.leftLeg.rotation.x = Math.sin(phase) * walkAmp;
  rig.rightLeg.rotation.x = -Math.sin(phase) * walkAmp;

  rig.rightArm.rotation.x = aiming ? -1.48 - recoil * 2.2 : -1.18 - recoil * 1.8;
  rig.leftArm.rotation.x = aiming ? -1.35 : -0.92 + Math.sin(phase) * walkAmp * 0.35;
  rig.torso.rotation.x = speed > 6 ? 0.09 : 0;
}

/**
 * First-Person Viewmodel attached to camera in FPS mode.
 */
export function createFpsViewmodel() {
  const root = new THREE.Group();
  const gun = new THREE.Group();
  root.add(gun);

  const matBody = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.42, metalness: 0.45, flatShading: true });
  const matAccent = new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.38, metalness: 0.3, flatShading: true });
  const matGlove = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.8, flatShading: true });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.56), matBody);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.38), matAccent);
  rail.position.set(0, 0.085, -0.04);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.42, 6), matBody);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, -0.42);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.1), matBody);
  mag.position.set(0, -0.14, -0.06);
  mag.rotation.x = 0.22;

  const handR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.18), matGlove);
  handR.position.set(0.04, -0.12, 0.18);
  const handL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.18), matGlove);
  handL.position.set(-0.08, -0.08, -0.16);

  const flash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshBasicMaterial({ color: "#fde047" })
  );
  flash.position.set(0, 0.02, -0.66);
  flash.visible = false;

  gun.add(receiver, rail, barrel, mag, handR, handL, flash);
  gun.position.set(0.28, -0.24, -0.52);

  return {
    root,
    gun,
    flash,
    matBody,
    matAccent,
  };
}

/**
 * C-130 Tactical Transport Plane for Skydiving Drop & Supply Drop Runs.
 */
export function createTransportPlane() {
  const g = new THREE.Group();
  const matHull = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.65, metalness: 0.25, flatShading: true });
  const matStripe = new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.5, flatShading: true });
  const matDark = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.4, flatShading: true });

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.8, 22), matHull);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.2, 6), matHull);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 13.5;

  const wing = new THREE.Mesh(new THREE.BoxGeometry(28, 0.7, 4.4), matHull);
  wing.position.set(0, 1.3, 1.5);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(28.2, 0.76, 1.1), matStripe);
  stripe.position.set(0, 1.3, 1.5);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.7, 6.2, 4.2), matHull);
  tailFin.position.set(0, 4.2, -9.2);
  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.5, 2.6), matHull);
  tailWing.position.set(0, 1.8, -9.8);

  const props = [];
  for (const px of [-9.5, -5.2, 5.2, 9.5]) {
    const eng = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 2.8), matDark);
    eng.position.set(px, 1.0, 3.2);
    g.add(eng);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.14), matStripe);
    blade.position.set(px, 1.0, 4.7);
    g.add(blade);
    props.push(blade);
  }

  g.add(body, nose, wing, stripe, tailFin, tailWing);
  return { group: g, props };
}

/**
 * Drivable 4x4 Tactical Buggy / SUV.
 */
export function createVehicleMesh(mapId) {
  const g = new THREE.Group();
  const bodyHex = mapId === "scifi" ? "#0284c7" : mapId === "cartoon" ? "#f97316" : "#4d5e3a";
  const matBody = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.55, metalness: 0.25, flatShading: true });
  const matCage = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.5, metalness: 0.5, flatShading: true });
  const matTire = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.9, flatShading: true });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.85, 4.4), matBody);
  chassis.position.y = 0.95;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 1.45), matBody);
  hood.position.set(0, 1.42, 1.35);
  g.add(hood);

  // Roll cage
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 2.0), matCage);
  roof.position.set(0, 2.25, -0.2);
  g.add(roof);
  for (const [px, pz] of [[-0.92, 0.72], [0.92, 0.72], [-0.92, -1.12], [0.92, -1.12]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), matCage);
    post.position.set(px, 1.75, pz);
    g.add(post);
  }

  // Headlights & Taillights
  const hlMat = new THREE.MeshBasicMaterial({ color: "#fef08a" });
  const tlMat = new THREE.MeshBasicMaterial({ color: "#ef4444" });
  for (const sx of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.12), hlMat);
    hl.position.set(sx, 1.1, 2.22);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.12), tlMat);
    tl.position.set(sx, 1.1, -2.22);
    g.add(tl);
  }

  // 4 Chunky Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.42, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [wx, wz] of [[-1.25, 1.45], [1.25, 1.45], [-1.25, -1.45], [1.25, -1.45]]) {
    const w = new THREE.Mesh(wheelGeo, matTire);
    w.position.set(wx, 0.56, wz);
    w.castShadow = true;
    g.add(w);
    wheels.push(w);
  }

  return { group: g, wheels };
}

/**
 * Red-Smoke Legendary Supply Drop Crate.
 */
export function createAirdropCrate() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.9, 2.1),
    new THREE.MeshStandardMaterial({ color: "#dc2626", roughness: 0.5, metalness: 0.2, flatShading: true })
  );
  box.position.y = 0.95;
  box.castShadow = true;
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(2.22, 0.35, 2.22),
    new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.4, metalness: 0.35, flatShading: true })
  );
  trim.position.y = 1.72;
  const smoke = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.35, 36, 8, 1, true),
    new THREE.MeshBasicMaterial({
      color: "#ef4444",
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  smoke.position.y = 19.5;

  const chute = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45),
    new THREE.MeshStandardMaterial({ color: "#f8fafc", side: THREE.DoubleSide, flatShading: true })
  );
  chute.position.y = 4.6;

  g.add(box, trim, smoke, chute);
  return { group: g, smoke, chute };
}
