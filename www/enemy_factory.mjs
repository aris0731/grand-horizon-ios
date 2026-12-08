import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

let soldierAsset = null;
let soldierLoadPromise = null;

/**
 * Preloads the real sculpted skeletal Soldier.glb model (Mixamo / Three.js MIT)
 * with Idle, Walk, and Run motion-capture animations.
 */
export function preloadSoldierAsset() {
  if (soldierAsset) return Promise.resolve(soldierAsset);
  if (soldierLoadPromise) return soldierLoadPromise;

  const loader = new GLTFLoader();
  soldierLoadPromise = new Promise((resolve) => {
    loader.load(
      "./assets/models/Soldier.glb",
      (gltf) => {
        // Compute natural height so every soldier stands exactly 1.92m tall on the ground!
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const h = Math.max(0.1, box.max.y - box.min.y);
        soldierAsset = {
          scene: gltf.scene,
          animations: gltf.animations || [],
          normScale: 1.92 / h,
          yOffset: -box.min.y * (1.92 / h),
        };
        resolve(soldierAsset);
      },
      undefined,
      (err) => {
        console.warn("Soldier.glb load failed, using fallback rig:", err);
        resolve(null);
      }
    );
  });
  return soldierLoadPromise;
}

/**
 * Injects a subtle AAA Tactical Fresnel Rim-Light Shader onto the soldier's PBR skin/gear
 * (like CoD / Apex / Valorant enemy visibility) so characters are ALWAYS crystal clear
 * and unmistakably readable against dark concrete, dusk fog, or rain-night!
 */
function applyTacticalRimShader(mat, rimHex, rimStrength = 0.85, tintHex = null) {
  const cloned = mat.clone();
  if (tintHex) cloned.color.multiply(new THREE.Color(tintHex));
  cloned.envMapIntensity = 1.15;
  cloned.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: new THREE.Color(rimHex) };
    shader.uniforms.uRimPower = { value: 2.3 };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.fragmentShader =
      "uniform vec3 uRimColor;\nuniform float uRimPower;\nuniform float uRimStrength;\n" +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         float tacFres = pow(max(0.0001, 1.0 - saturate(dot(normalize(vNormal + vec3(1e-5)), normalize(vViewPosition + vec3(1e-5))))), uRimPower);
         totalEmissiveRadiance += uRimColor * tacFres * uRimStrength;`
      );
  };
  cloned.customProgramCacheKey = () => `tac-rim-${rimHex}`;
  return cloned;
}

/**
 * Creates a real skeletal-animated Soldier.glb enemy (Rifleman, Sniper, or Heavy Juggernaut)
 * OR a detailed quad-rotor Strike Drone!
 */
export function createTacticalEnemy(typeId, mats) {
  if (typeId === "drone") return createStrikeDrone(mats);

  const isHeavy = typeId === "heavy";
  const isSniper = typeId === "sniper";
  const root = new THREE.Group();

  const rimColor = isHeavy ? "#ff9f1c" : isSniper ? "#38bdf8" : "#ff4d3d";
  const tintColor = isHeavy ? "#d8b48e" : isSniper ? "#bdd6c6" : "#f5ece4";
  const scaleMult = isHeavy ? 1.16 : 1.0;

  let mixer = null;
  let actions = null;
  let activeClip = "";

  if (soldierAsset) {
    const model = SkeletonUtils.clone(soldierAsset.scene);
    // Mixamo Soldier faces -Z by default -> rotate 180 deg to face +Z toward player!
    model.rotation.y = Math.PI;
    model.scale.setScalar(soldierAsset.normScale * scaleMult);
    model.position.y = soldierAsset.yOffset * scaleMult;

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material = applyTacticalRimShader(
            child.material,
            rimColor,
            isHeavy ? 1.15 : 0.9,
            tintColor
          );
        }
      }
    });
    root.add(model);

    // Setup real motion-capture AnimationMixer (Idle / Walk / Run)
    mixer = new THREE.AnimationMixer(model);
    const clips = soldierAsset.animations;
    const findClip = (name) => clips.find((c) => c.name.toLowerCase() === name) || clips[0];
    const idleClip = findClip("idle");
    const walkClip = findClip("walk");
    const runClip = findClip("run");

    actions = {
      idle: idleClip ? mixer.clipAction(idleClip) : null,
      walk: walkClip ? mixer.clipAction(walkClip) : null,
      run: runClip ? mixer.clipAction(runClip) : null,
    };
    const startKey = isSniper ? "idle" : "run";
    if (actions[startKey]) {
      actions[startKey].play();
      activeClip = startKey;
    }
  } else {
    // Safety fallback if GLB ever fails to load
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28 * scaleMult, 1.15 * scaleMult, 6, 10),
      applyTacticalRimShader(mats.darkSteel, rimColor, 1.0)
    );
    body.position.y = 0.95 * scaleMult;
    body.castShadow = true;
    root.add(body);
  }

  // Visible held tactical rifle + bright muzzle flash at chest/shoulder height
  const gunGroup = new THREE.Group();
  gunGroup.position.set(0.22 * scaleMult, 1.32 * scaleMult, 0.34 * scaleMult);
  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, isSniper ? 0.9 : 0.62), mats.gunmetal);
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.02, isSniper ? 0.52 : 0.32, 8),
    mats.chromeBarrel
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, isSniper ? 0.6 : 0.42);
  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: "#ffc247" })
  );
  muzzleFlash.position.set(0, 0.02, isSniper ? 0.92 : 0.64);
  muzzleFlash.visible = false;
  gunGroup.add(gunBody, barrel, muzzleFlash);

  let sniperGlint = null;
  if (isSniper) {
    sniperGlint = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95 })
    );
    sniperGlint.position.set(0, 0.1, 0.25);
    sniperGlint.visible = false;
    gunGroup.add(sniperGlint);
  }
  root.add(gunGroup);

  // Crisp High-Visibility Tactical Overhead Chevron + Health Bar (Always readable at combat range!)
  const markerGroup = new THREE.Group();
  markerGroup.position.set(0, (isHeavy ? 2.48 : 2.22), 0);

  const diamond = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 4),
    new THREE.MeshBasicMaterial({ color: rimColor, side: THREE.DoubleSide })
  );
  diamond.position.y = 0.16;
  markerGroup.add(diamond);

  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.1),
    new THREE.MeshBasicMaterial({ color: "#080c12", transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.062),
    new THREE.MeshBasicMaterial({ color: rimColor, side: THREE.DoubleSide })
  );
  hpFill.position.z = 0.005;
  hpBg.add(hpFill);
  markerGroup.add(hpBg);
  root.add(markerGroup);

  return {
    root,
    mixer,
    actions,
    activeClip,
    muzzleFlash,
    sniperGlint,
    hpBg: markerGroup,
    hpFill,
    isDrone: false,
    setAnim(nextKey) {
      if (!actions || !actions[nextKey] || this.activeClip === nextKey) return;
      const prev = actions[this.activeClip];
      const next = actions[nextKey];
      next.reset().setEffectiveWeight(1).play();
      if (prev) prev.crossFadeTo(next, 0.22, false);
      this.activeClip = nextKey;
    },
  };
}

function createStrikeDrone(mats) {
  const root = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.18, 12), mats.gunmetal);
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 10, 10),
    new THREE.MeshBasicMaterial({ color: "#ff2d2d" })
  );
  eye.position.set(0, -0.08, 0.24);
  root.add(hub, eye);

  const rotors = [];
  for (const [ax, az] of [[-0.46, -0.4], [0.46, -0.4], [-0.46, 0.4], [0.46, 0.4]]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.045, 0.055), mats.darkSteel);
    arm.position.set(ax * 0.5, 0.02, az * 0.5);
    arm.rotation.y = Math.atan2(ax, az);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 6, 14), mats.polymer);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(ax, 0.05, az);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.012, 0.045), mats.chromeBarrel);
    blade.position.set(ax, 0.06, az);
    root.add(arm, guard, blade);
    rotors.push(blade);
  }

  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: "#ffc247" })
  );
  muzzleFlash.position.set(0, -0.12, 0.36);
  muzzleFlash.visible = false;
  root.add(muzzleFlash);

  const markerGroup = new THREE.Group();
  markerGroup.position.set(0, 0.62, 0);
  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.1),
    new THREE.MeshBasicMaterial({ color: "#080c12", transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.062),
    new THREE.MeshBasicMaterial({ color: "#38bdf8", side: THREE.DoubleSide })
  );
  hpFill.position.z = 0.005;
  hpBg.add(hpFill);
  markerGroup.add(hpBg);
  root.add(markerGroup);

  return {
    root,
    rotors,
    mixer: null,
    muzzleFlash,
    sniperGlint: null,
    hpBg: markerGroup,
    hpFill,
    isDrone: true,
    setAnim() {},
  };
}

export function animateEnemyRig(rig, { speed, dt }) {
  if (rig.isDrone) {
    for (const r of rig.rotors) r.rotation.y += 0.65;
    return;
  }
  if (rig.mixer) {
    if (speed > 3.2) rig.setAnim("run");
    else if (speed > 0.4) rig.setAnim("walk");
    else rig.setAnim("idle");
    rig.mixer.update(dt);
  }
}
