// Apex Touge: Neon Drift — 5 Iconic Minimalist Low-Poly Faceted Sports Cars + Ghost Car Builder
// Crisp flatShading sculptural silhouettes, steering front wheels, glowing brake LEDs,
// headlight road cones, and 3-tier animated nitro exhaust flames!
import * as THREE from "three";

export function buildLowPolyCar3D(carDef, paintHex = null, isGhost = false) {
  const root = new THREE.Group();
  const bodyColor = paintHex || carDef.primaryColor;
  const isPanda = carDef.id === "ae860_panda" && !paintHex;

  const bodyMat = isGhost
    ? new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.34, wireframe: false, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.28, metalness: 0.45, flatShading: true });

  const trimMat = isGhost
    ? new THREE.MeshBasicMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.45, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color: carDef.secondaryColor, roughness: 0.55, metalness: 0.3, flatShading: true });

  const glassMat = isGhost
    ? new THREE.MeshBasicMaterial({ color: "#bae6fd", transparent: true, opacity: 0.4, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.12, metalness: 0.88, flatShading: true });

  const wheelMat = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: carDef.accentColor || "#e2e8f0", roughness: 0.3, metalness: 0.8 });

  const tailMat = new THREE.MeshStandardMaterial({
    color: "#ef4444",
    emissive: "#ef4444",
    emissiveIntensity: isGhost ? 0.5 : 2.1,
    roughness: 0.2,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: "#fef9c3",
    emissive: "#fef08a",
    emissiveIntensity: isGhost ? 0.3 : 1.9,
  });

  const chassis = new THREE.Group();
  root.add(chassis);

  // 1. Sculpted Wedge Lower Body (Extruded 2D side-profile for authentic sports car silhouette!)
  const style = carDef.bodyStyle || "coupe";
  const length = style === "supercar" || style === "prototype" ? 4.85 : 4.55;
  const width = style === "supercar" || style === "prototype" ? 2.12 : 1.96;

  // Lower splitter / bumper skirt (Classic Panda black lower trim on AE-860!)
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.36, length + 0.06), isPanda ? trimMat : trimMat);
  skirt.position.set(0, 0.42, 0);
  if (!isGhost) { skirt.castShadow = true; skirt.receiveShadow = true; }
  chassis.add(skirt);

  // Main upper body mass
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(width, 0.52, length), bodyMat);
  mainBody.position.set(0, 0.80, 0);
  if (!isGhost) { mainBody.castShadow = true; mainBody.receiveShadow = true; }
  chassis.add(mainBody);

  // Sloped Hood Nose Wedge (+Z is forward)
  const noseGeo = new THREE.BoxGeometry(width * 0.94, 0.34, 1.45);
  const nose = new THREE.Mesh(noseGeo, bodyMat);
  nose.position.set(0, 0.84, length * 0.32);
  nose.rotation.x = 0.14;
  if (!isGhost) nose.castShadow = true;
  chassis.add(nose);

  // Cabin Greenhouse (fastback / mid-engine silhouette)
  const cabLen = style === "supercar" || style === "prototype" ? 1.85 : 2.15;
  const cabH = style === "supercar" || style === "prototype" ? 0.56 : 0.68;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.82, cabH, cabLen), glassMat);
  cabin.position.set(0, 1.05 + cabH * 0.42, style === "supercar" ? 0.05 : -0.25);
  if (!isGhost) cabin.castShadow = true;
  chassis.add(cabin);

  // Roof Cap matching body paint
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, 0.12, cabLen * 0.72), bodyMat);
  roof.position.set(0, 1.05 + cabH * 0.88, style === "supercar" ? 0.02 : -0.25);
  chassis.add(roof);

  // Signature Rear Wing / GT Spoiler
  if (style !== "coupe") {
    const wingH = style === "prototype" ? 0.62 : 0.44;
    for (const sx of [-0.68, 0.68]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, wingH, 0.24), trimMat);
      strut.position.set(sx, 1.08 + wingH * 0.45, -length * 0.44);
      chassis.add(strut);
    }
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.10, 0.42), trimMat);
    wingBlade.position.set(0, 1.10 + wingH, -length * 0.46);
    wingBlade.rotation.x = -0.14;
    chassis.add(wingBlade);
  } else {
    // Subtle ducktail lip for AE-860 Panda Coupe
    const lip = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.14, 0.28), trimMat);
    lip.position.set(0, 1.12, -length * 0.46);
    chassis.add(lip);
  }

  // Glowing Twin Headlights + Crisp Iconic LED Taillight Bar
  for (const sx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.12), headMat);
    hl.position.set(sx, 0.78, length * 0.5 + 0.02);
    chassis.add(hl);
  }
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.20, 0.12), tailMat);
  tailBar.position.set(0, 0.86, -length * 0.5 - 0.02);
  chassis.add(tailBar);

  // Headlight Road Ground Beams (looks extraordinary on Twilight & Midnight Rain!)
  const headBeams = new THREE.Group();
  if (!isGhost) {
    const beamMat = new THREE.MeshBasicMaterial({
      color: "#fef9c3",
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const sx of [-0.62, 0.62]) {
      const cone = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 13.5), beamMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(sx, 0.12, length * 0.5 + 6.8);
      headBeams.add(cone);
    }
    root.add(headBeams);
  }

  // 2. 4 Wheels with Front Steering Pivots!
  const frontWheels = [];
  const allWheels = [];
  const wGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.34, 12);
  wGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 6);
  rimGeo.rotateZ(Math.PI / 2);

  for (const [wx, wz, isFront] of [
    [-width * 0.50, length * 0.31, true],
    [width * 0.50, length * 0.31, true],
    [-width * 0.51, -length * 0.31, false],
    [width * 0.51, -length * 0.31, false],
  ]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.39, wz);
    const spin = new THREE.Group();
    spin.add(new THREE.Mesh(wGeo, wheelMat), new THREE.Mesh(rimGeo, rimMat));
    pivot.add(spin);
    root.add(pivot);
    allWheels.push(spin);
    if (isFront) frontWheels.push(pivot);
  }

  // 3. Twin Exhaust Nitro Flames (Hidden at rest, flares bright blue/orange/red on Boost!)
  const nitroFlames = new THREE.Group();
  const flameMat = new THREE.MeshBasicMaterial({
    color: "#38bdf8",
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (const ex of [-0.52, 0.52]) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.3, 6), flameMat);
    f.rotation.x = -Math.PI / 2;
    f.position.set(ex, 0.44, -length * 0.5 - 1.15);
    nitroFlames.add(f);
  }
  nitroFlames.visible = false;
  chassis.add(nitroFlames);

  return {
    root,
    chassis,
    frontWheels,
    allWheels,
    tailMat,
    headBeams,
    nitroFlames,
    flameMat,
    setPaint(hex) { if (!isGhost) bodyMat.color.set(hex); },
  };
}
