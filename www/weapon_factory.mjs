import * as THREE from "three";

/**
 * Creates a beveled extruded mesh along Z for machined gun receivers, mags & stocks.
 */
function extrudedProfile(points, depth, bevelSize = 0.004) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function addPicatinnyRail(parent, zStart, zEnd, yPos, mat) {
  const len = Math.abs(zEnd - zStart);
  const railBase = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, len), mat);
  railBase.position.set(0, yPos, (zStart + zEnd) * 0.5);
  parent.add(railBase);
  const slots = Math.max(4, Math.floor(len / 0.018));
  const toothGeo = new THREE.BoxGeometry(0.032, 0.005, 0.008);
  for (let i = 0; i < slots; i++) {
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(0, yPos + 0.006, zStart + ((zEnd - zStart) * (i + 0.5)) / slots);
    parent.add(t);
  }
}

function buildGlovedArms(mats) {
  const arms = new THREE.Group();

  // Right firing hand + armored forearm + glowing tactical watch
  const armR = new THREE.Group();
  const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.056, 0.34, 12), mats.sleeveCamo);
  sleeveR.rotation.x = Math.PI * 0.44;
  sleeveR.rotation.z = -0.22;
  sleeveR.position.set(0.075, -0.14, 0.25);
  const gloveR = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.055, 6, 10), mats.gloveFabric);
  gloveR.rotation.x = Math.PI * 0.36;
  gloveR.position.set(0.015, -0.088, 0.095);
  armR.add(sleeveR, gloveR);

  // Left support hand gripping handguard + digital wristwatch
  const armL = new THREE.Group();
  const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.36, 12), mats.sleeveCamo);
  sleeveL.rotation.x = Math.PI * 0.42;
  sleeveL.rotation.z = 0.42;
  sleeveL.position.set(-0.14, -0.14, -0.02);
  const watchBand = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.026, 12), mats.polymer);
  watchBand.rotation.x = Math.PI * 0.42;
  watchBand.rotation.z = 0.42;
  watchBand.position.set(-0.085, -0.095, -0.14);
  const watchFace = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.008, 0.032),
    new THREE.MeshBasicMaterial({ color: "#38bdf8" })
  );
  watchFace.position.set(-0.072, -0.068, -0.145);
  watchFace.rotation.y = 0.4;
  const gloveL = new THREE.Mesh(new THREE.CapsuleGeometry(0.033, 0.058, 6, 10), mats.gloveFabric);
  gloveL.rotation.z = Math.PI * 0.4;
  gloveL.position.set(-0.022, -0.055, -0.23);
  armL.add(sleeveL, watchBand, watchFace, gloveL);

  arms.add(armR, armL);
  return { arms, armL };
}

function buildMuzzleFlashGroup() {
  const g = new THREE.Group();
  const matCore = new THREE.MeshBasicMaterial({ color: "#fff7cc", transparent: true, opacity: 0.95 });
  const matFlame = new THREE.MeshBasicMaterial({ color: "#ff9b30", transparent: true, opacity: 0.82 });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 1), matCore);
  g.add(core);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 4), matFlame);
    fin.rotation.z = (i * Math.PI) / 2 + 0.4;
    fin.rotation.x = Math.PI * 0.35;
    fin.position.z = -0.06;
    g.add(fin);
  }
  g.visible = false;
  return g;
}

/**
 * MK18 MOD-1 Tactical Carbine: beveled CNC receiver, M-LOK rail, holographic EOTech
 * sight with real glass window + glowing reticle dot, PEQ-15 green laser module.
 */
function buildMK18(mats) {
  const g = new THREE.Group();

  // Machined Upper + Lower Receiver (beveled extrusion)
  const recGeo = extrudedProfile([
    [-0.022, -0.036], [0.022, -0.036], [0.024, 0.012],
    [0.018, 0.038], [-0.018, 0.038], [-0.024, 0.012],
  ], 0.24, 0.004);
  const receiver = new THREE.Mesh(recGeo, mats.gunmetal);
  receiver.position.set(0, 0, 0.02);
  g.add(receiver);

  // Handguard (Flat Dark Earth anodized M-LOK rail!)
  const hgGeo = extrudedProfile([
    [-0.023, -0.026], [0.023, -0.026], [0.025, 0.024],
    [0.016, 0.034], [-0.016, 0.034], [-0.025, 0.024],
  ], 0.28, 0.003);
  const handguard = new THREE.Mesh(hgGeo, mats.gunFde);
  handguard.position.set(0, 0.003, -0.25);
  g.add(handguard);

  // Picatinny top rail teeth
  addPicatinnyRail(g, -0.37, 0.12, 0.041, mats.polymer);

  // Free-float Match Barrel + Suppressor / Compensator
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.44, 12), mats.darkSteel);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.01, -0.34);
  const comp = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.016, 0.075, 12), mats.gunmetal);
  comp.rotation.x = Math.PI / 2;
  comp.position.set(0, 0.01, -0.58);
  g.add(barrel, comp);

  // Curved STANAG 30-rd Magazine (animated during reload!)
  const magGroup = new THREE.Group();
  magGroup.position.set(0, -0.045, -0.055);
  const magMesh = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.145, 0.062), mats.gunFde);
  magMesh.position.y = -0.065;
  magMesh.rotation.x = 0.18;
  magGroup.add(magMesh);
  g.add(magGroup);

  // Pistol Grip & Angled Foregrip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.105, 0.048), mats.polymer);
  grip.position.set(0, -0.072, 0.085);
  grip.rotation.x = -0.34;
  const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.058, 0.042), mats.polymer);
  foregrip.position.set(0, -0.046, -0.24);
  foregrip.rotation.x = 0.25;
  g.add(grip, foregrip);

  // Buffer Tube & Stock
  const stock = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.22, 10), mats.polymer);
  stock.rotation.x = Math.PI / 2;
  stock.position.set(0, 0.008, 0.24);
  g.add(stock);

  // EOTech Holographic Sight with real glass lens + glowing red dot!
  const holo = new THREE.Group();
  holo.position.set(0, 0.058, -0.015);
  const hBase = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.018, 0.088), mats.polymer);
  const hHoodL = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.048, 0.062), mats.gunmetal);
  hHoodL.position.set(-0.022, 0.028, 0);
  const hHoodR = hHoodL.clone();
  hHoodR.position.x = 0.022;
  const hTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.007, 0.062), mats.gunmetal);
  hTop.position.set(0, 0.052, 0);
  const hGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.042), mats.opticGlass);
  hGlass.position.set(0, 0.028, 0);
  const redDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.0022, 10),
    new THREE.MeshBasicMaterial({ color: "#ff2d2d" })
  );
  redDot.position.set(0, 0.028, -0.001);
  const redRing = new THREE.Mesh(
    new THREE.RingGeometry(0.0075, 0.0088, 16),
    new THREE.MeshBasicMaterial({ color: "#ff2d2d", transparent: true, opacity: 0.78 })
  );
  redRing.position.set(0, 0.028, -0.001);
  holo.add(hBase, hHoodL, hHoodR, hTop, hGlass, redDot, redRing);
  g.add(holo);

  // Side PEQ-15 Tactical Laser Box + Faint Green Beam
  const peq = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.088), mats.gunFde);
  peq.position.set(0.032, 0.024, -0.30);
  const laserGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0.04, 0.026, -0.35),
    new THREE.Vector3(0.04, 0.026, -16),
  ]);
  const laser = new THREE.Line(
    laserGeo,
    new THREE.LineBasicMaterial({ color: "#22ff66", transparent: true, opacity: 0.28 })
  );
  g.add(peq, laser);

  // Bolt carrier (slides back on fire)
  const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.058), mats.chromeBarrel);
  bolt.position.set(0.024, 0.012, -0.01);
  g.add(bolt);

  const flash = buildMuzzleFlashGroup();
  flash.position.set(0, 0.01, -0.64);
  g.add(flash);

  const { arms } = buildGlovedArms(mats);
  g.add(arms);

  return {
    group: g,
    magGroup,
    bolt,
    flash,
    ejectionPort: new THREE.Vector3(0.035, 0.016, -0.01),
    hipPos: new THREE.Vector3(0.18, -0.175, -0.34),
    adsPos: new THREE.Vector3(0.0, -0.086, -0.25),
  };
}

/**
 * M24-SWS Precision Bolt-Action Sniper Rifle: fluted stainless barrel, ventilated muzzle brake,
 * animated bolt handle, 34mm variable optical scope with reflective sapphire glass.
 */
function buildM24(mats) {
  const g = new THREE.Group();

  // Tactical Chassis Stock
  const chassis = new THREE.Mesh(
    extrudedProfile([
      [-0.024, -0.032], [0.024, -0.032], [0.026, 0.018], [-0.026, 0.018],
    ], 0.46, 0.004),
    mats.gunFde
  );
  chassis.position.set(0, -0.005, -0.06);
  g.add(chassis);

  // Fluted Match-Grade Stainless Steel Barrel (Lathe profile)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, 0.62, 14), mats.chromeBarrel);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.014, -0.48);
  const brake = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.075), mats.gunmetal);
  brake.position.set(0, 0.014, -0.81);
  g.add(barrel, brake);

  // Precision Bolt Action Handle (lifts & pulls back after each shot!)
  const bolt = new THREE.Group();
  bolt.position.set(0.026, 0.018, 0.06);
  const boltStem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.042, 8), mats.chromeBarrel);
  boltStem.rotation.z = Math.PI * 0.42;
  boltStem.position.set(0.016, -0.006, 0);
  const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), mats.polymer);
  boltKnob.position.set(0.036, -0.014, 0);
  bolt.add(boltStem, boltKnob);
  g.add(bolt);

  // Detachable Box Magazine
  const magGroup = new THREE.Group();
  magGroup.position.set(0, -0.038, -0.05);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.078, 0.082), mats.polymer);
  mag.position.y = -0.03;
  magGroup.add(mag);
  g.add(magGroup);

  // 34mm Variable 6x Sniper Scope + Elevation Turrets + Reflective Lens
  const scope = new THREE.Group();
  scope.position.set(0, 0.068, -0.07);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.32, 16), mats.gunmetal);
  tube.rotation.x = Math.PI / 2;
  const bellFront = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.019, 0.095, 16), mats.gunmetal);
  bellFront.rotation.x = Math.PI / 2;
  bellFront.position.z = -0.19;
  const bellRear = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.021, 0.07, 16), mats.polymer);
  bellRear.rotation.x = Math.PI / 2;
  bellRear.position.z = 0.17;
  const turretTop = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 12), mats.darkSteel);
  turretTop.position.set(0, 0.025, 0);
  const lensRear = new THREE.Mesh(new THREE.CircleGeometry(0.021, 16), mats.opticGlass);
  lensRear.position.z = 0.206;
  const ringA = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.042, 0.022), mats.darkSteel);
  ringA.position.set(0, -0.024, -0.07);
  const ringB = ringA.clone();
  ringB.position.z = 0.06;
  scope.add(tube, bellFront, bellRear, turretTop, lensRear, ringA, ringB);
  g.add(scope);

  // Folded Bipod under forend
  for (const sx of [-0.026, 0.026]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 8), mats.darkSteel);
    leg.rotation.x = Math.PI / 2;
    leg.position.set(sx, -0.032, -0.34);
    g.add(leg);
  }

  const flash = buildMuzzleFlashGroup();
  flash.position.set(0, 0.014, -0.87);
  g.add(flash);

  const { arms } = buildGlovedArms(mats);
  g.add(arms);

  return {
    group: g,
    magGroup,
    bolt,
    flash,
    ejectionPort: new THREE.Vector3(0.036, 0.02, 0.03),
    hipPos: new THREE.Vector3(0.19, -0.18, -0.35),
    adsPos: new THREE.Vector3(0.0, -0.068, -0.18),
  };
}

/**
 * MP7A2-SD Suppressed Compact PDW: brushed titanium silencer, reflex optic, extended mag.
 */
function buildMP7(mats) {
  const g = new THREE.Group();

  const body = new THREE.Mesh(
    extrudedProfile([
      [-0.02, -0.034], [0.02, -0.034], [0.022, 0.034], [-0.022, 0.034],
    ], 0.30, 0.004),
    mats.polymer
  );
  body.position.set(0, 0.004, -0.06);
  g.add(body);

  addPicatinnyRail(g, -0.20, 0.08, 0.042, mats.darkSteel);

  // Brushed Titanium Cylindrical Suppressor
  const supp = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.24, 16), mats.gunmetal);
  supp.rotation.x = Math.PI / 2;
  supp.position.set(0, 0.008, -0.32);
  g.add(supp);

  // Compact Reflex Red-Dot Sight
  const reflex = new THREE.Group();
  reflex.position.set(0, 0.056, -0.02);
  const rFrame = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0035, 8, 18), mats.gunmetal);
  rFrame.position.y = 0.018;
  const rGlass = new THREE.Mesh(new THREE.CircleGeometry(0.016, 16), mats.opticGlass);
  rGlass.position.y = 0.018;
  const rDot = new THREE.Mesh(new THREE.CircleGeometry(0.002, 10), new THREE.MeshBasicMaterial({ color: "#22ff66" }));
  rDot.position.set(0, 0.018, -0.001);
  reflex.add(rFrame, rGlass, rDot);
  g.add(reflex);

  const magGroup = new THREE.Group();
  magGroup.position.set(0, -0.045, 0.025);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.17, 0.036), mats.darkSteel);
  mag.position.y = -0.075;
  mag.rotation.x = -0.14;
  magGroup.add(mag);
  g.add(magGroup);

  const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.085, 0.028), mats.polymer);
  foregrip.position.set(0, -0.068, -0.16);
  g.add(foregrip);

  const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.012, 0.04), mats.chromeBarrel);
  bolt.position.set(0.022, 0.014, -0.04);
  g.add(bolt);

  const flash = buildMuzzleFlashGroup();
  flash.scale.setScalar(0.42); // suppressed minimal flash
  flash.position.set(0, 0.008, -0.45);
  g.add(flash);

  const { arms } = buildGlovedArms(mats);
  g.add(arms);

  return {
    group: g,
    magGroup,
    bolt,
    flash,
    ejectionPort: new THREE.Vector3(0.03, 0.016, -0.04),
    hipPos: new THREE.Vector3(0.165, -0.165, -0.31),
    adsPos: new THREE.Vector3(0.0, -0.074, -0.22),
  };
}

export function createFpsWeaponRig(mats) {
  const root = new THREE.Group();
  const models = {
    mk18: buildMK18(mats),
    m24: buildM24(mats),
    mp7: buildMP7(mats),
  };
  for (const [id, m] of Object.entries(models)) {
    m.group.visible = id === "mk18";
    root.add(m.group);
  }
  return {
    root,
    models,
    activeId: "mk18",
    setActive(id) {
      this.activeId = id;
      for (const [k, m] of Object.entries(models)) {
        m.group.visible = k === id;
      }
      return models[id];
    },
    getActive() {
      return models[this.activeId];
    },
  };
}
