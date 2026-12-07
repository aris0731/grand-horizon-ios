import * as THREE from "three";

/**
 * Anatomically proportioned tactical enemy operators & combat strike drone.
 * Uses smooth capsules, curved ballistic FAST helmets, NVG goggles, armor plate carriers,
 * knee pads, articulated joints, and authentic optical sniper scope-glint telegraphs!
 */
export function createTacticalEnemy(typeId, mats) {
  if (typeId === "drone") return createStrikeDrone(mats);

  const isHeavy = typeId === "heavy";
  const isSniper = typeId === "sniper";
  const root = new THREE.Group();
  const sc = isHeavy ? 1.14 : 1.0;
  root.scale.setScalar(sc);

  const matUniform = new THREE.MeshStandardMaterial({
    color: isHeavy ? "#24282e" : isSniper ? "#4d5243" : "#353c45",
    roughness: 0.88,
    metalness: 0.05,
  });
  const matArmor = new THREE.MeshStandardMaterial({
    color: isHeavy ? "#181b20" : "#2b2f2a",
    roughness: 0.62,
    metalness: 0.25,
    envMapIntensity: 0.85,
  });
  const matHelmet = new THREE.MeshStandardMaterial({
    color: isHeavy ? "#1e2228" : "#3b4238",
    roughness: 0.55,
    metalness: 0.22,
    envMapIntensity: 0.9,
  });
  const matMask = new THREE.MeshStandardMaterial({ color: "#1c1f24", roughness: 0.85 });
  const matGoggle = new THREE.MeshStandardMaterial({
    color: isHeavy ? "#ff6b35" : isSniper ? "#38bdf8" : "#d97706",
    emissive: isHeavy ? "#ff4500" : isSniper ? "#0284c7" : "#b45309",
    emissiveIntensity: 0.85,
    roughness: 0.15,
    metalness: 0.4,
  });

  // Pelvis & Articulated Legs with Knee Pads & Combat Boots
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.18, 10), matUniform);
  pelvis.position.y = 0.9;
  root.add(pelvis);

  const makeLeg = (sx) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.125, 0.84, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.28, 6, 10), matUniform);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.08), matArmor);
    kneePad.position.set(0, -0.4, 0.07);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 6, 10), matUniform);
    shin.position.y = -0.58;
    shin.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.24), matMask);
    boot.position.set(0, -0.77, 0.04);
    leg.add(thigh, kneePad, shin, boot);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  root.add(leftLeg, rightLeg);

  // Upper Torso + Plate Carrier + Magazine Pouches + Shoulder Pauldrons
  const torso = new THREE.Group();
  torso.position.y = 0.98;
  root.add(torso);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.20, 0.28, 6, 12), matUniform);
  chest.scale.set(1.08, 1.0, 0.72);
  chest.position.y = 0.24;
  chest.castShadow = true;
  torso.add(chest);

  const plateFront = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.29), matArmor);
  plateFront.position.set(0, 0.25, 0.02);
  plateFront.castShadow = true;
  torso.add(plateFront);

  // 3 Magazine Pouches on chest
  for (const px of [-0.09, 0, 0.09]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.13, 0.06), matUniform);
    pouch.position.set(px, 0.14, 0.18);
    torso.add(pouch);
  }

  // Tactical Backpack + Radio Antenna
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.16), matArmor);
  pack.position.set(0, 0.26, -0.2);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.42, 6), mats.darkSteel);
  antenna.position.set(0.1, 0.56, -0.22);
  torso.add(pack, antenna);

  if (isHeavy) {
    // Heavy ballistic shoulder pauldrons & neck collar
    for (const sx of [-0.28, 0.28]) {
      const paul = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), matArmor);
      paul.scale.set(0.85, 1.1, 1.0);
      paul.position.set(sx, 0.4, 0);
      torso.add(paul);
    }
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.12, 10), matArmor);
    collar.position.y = 0.49;
    torso.add(collar);
  }

  // Head + Balaclava + Ops-Core FAST Helmet + Ballistic Goggles + NVG Shroud
  const head = new THREE.Group();
  head.position.y = 0.58;
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), matMask);
  skull.scale.set(0.92, 1.05, 0.98);
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    matHelmet
  );
  helmet.position.y = 0.03;
  helmet.castShadow = true;
  const goggle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.068, 0.09), matGoggle);
  goggle.position.set(0, 0.015, 0.095);
  const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 0.065), mats.darkSteel);
  nvgMount.position.set(0, 0.11, 0.13);
  head.add(skull, helmet, goggle, nvgMount);

  // Articulated Arms + Held Detailed Rifle
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.26, 0.42, 0);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.42, 6, 8), matUniform);
  armL.position.y = -0.22;
  leftArm.add(armL);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.26, 0.42, 0);
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.42, 6, 8), matUniform);
  armR.position.y = -0.22;
  rightArm.add(armR);

  const gun = new THREE.Group();
  gun.position.set(-0.08, -0.32, 0.32);
  const gunRec = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, isSniper ? 0.85 : 0.62), mats.gunmetal);
  const gunBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.02, isSniper ? 0.52 : 0.34, 8),
    mats.darkSteel
  );
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.02, isSniper ? 0.62 : 0.42);
  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    new THREE.MeshBasicMaterial({ color: "#ffb84d" })
  );
  muzzleFlash.position.set(0, 0.02, isSniper ? 0.92 : 0.62);
  muzzleFlash.visible = false;
  gun.add(gunRec, gunBarrel, muzzleFlash);

  // Authentic Sniper Scope Glint Telegraph (bright star flash before sniper shoots!)
  let sniperGlint = null;
  if (isSniper) {
    sniperGlint = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshBasicMaterial({ color: "#ffedd5", transparent: true, opacity: 0.92 })
    );
    sniperGlint.position.set(0, 0.08, 0.25);
    sniperGlint.visible = false;
    gun.add(sniperGlint);
  }

  rightArm.add(gun);
  torso.add(rightArm);

  // Subtle diegetic health bar (only visible after taking damage or when UAV active)
  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.08),
    new THREE.MeshBasicMaterial({ color: "#0b0f17", transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  hpBg.position.set(0, 2.02, 0);
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.81, 0.048),
    new THREE.MeshBasicMaterial({ color: isHeavy ? "#f59e0b" : "#ef4444", side: THREE.DoubleSide })
  );
  hpFill.position.z = 0.005;
  hpBg.add(hpFill);
  hpBg.visible = false;
  root.add(hpBg);

  return {
    root,
    torso,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    muzzleFlash,
    sniperGlint,
    hpBg,
    hpFill,
    isDrone: false,
  };
}

function createStrikeDrone(mats) {
  const root = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.16, 12), mats.gunmetal);
  const cameraPod = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mats.tacticalGlass);
  cameraPod.position.set(0, -0.1, 0.12);
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshBasicMaterial({ color: "#ff2d2d" })
  );
  eye.position.set(0, -0.1, 0.2);
  root.add(hub, cameraPod, eye);

  const rotors = [];
  for (const [ax, az] of [[-0.42, -0.38], [0.42, -0.38], [-0.42, 0.38], [0.42, 0.38]]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.05), mats.darkSteel);
    arm.position.set(ax * 0.5, 0.02, az * 0.5);
    arm.rotation.y = Math.atan2(ax, az);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 14), mats.polymer);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(ax, 0.05, az);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.01, 0.04), mats.chromeBarrel);
    blade.position.set(ax, 0.06, az);
    root.add(arm, guard, blade);
    rotors.push(blade);
  }

  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: "#ffb84d" })
  );
  muzzleFlash.position.set(0, -0.12, 0.32);
  muzzleFlash.visible = false;
  root.add(muzzleFlash);

  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.08),
    new THREE.MeshBasicMaterial({ color: "#0b0f17", transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  hpBg.position.set(0, 0.52, 0);
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.81, 0.048),
    new THREE.MeshBasicMaterial({ color: "#38bdf8", side: THREE.DoubleSide })
  );
  hpFill.position.z = 0.005;
  hpBg.add(hpFill);
  hpBg.visible = false;
  root.add(hpBg);

  return { root, rotors, muzzleFlash, sniperGlint: null, hpBg, hpFill, isDrone: true };
}

export function animateEnemyRig(rig, { speed, aiming, time }) {
  if (rig.isDrone) {
    for (const r of rig.rotors) r.rotation.y += 0.65;
    return;
  }
  const amp = Math.min(1, speed / 4.8) * 0.65;
  const ph = time * 9.5;
  rig.leftLeg.rotation.x = Math.sin(ph) * amp;
  rig.rightLeg.rotation.x = -Math.sin(ph) * amp;
  rig.rightArm.rotation.x = aiming ? -1.48 : -1.15;
  rig.leftArm.rotation.x = aiming ? -1.38 : -0.92 + Math.sin(ph) * amp * 0.3;
}
