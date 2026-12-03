// Apex Touge: Neon Drift — Pure Headless Progression, Drift Scoring, Ghost Serialization & Atomic Save
export const SAVE_VERSION = 1;

export function computeDriftMultiplier(comboSec) {
  return Math.min(5.0, Math.round((1.0 + Math.floor(comboSec / 1.4) * 0.5) * 10) / 10);
}

export function getDriftTier(nitroCharge) {
  if (nitroCharge >= 99) return { tier: 3, name: "APEX OVERDRIVE", color: "#ef4444", dur: 3.4, mult: 1.42 };
  if (nitroCharge >= 66) return { tier: 2, name: "SUPER BOOST", color: "#f97316", dur: 2.2, mult: 1.28 };
  if (nitroCharge >= 33) return { tier: 1, name: "MINI BOOST", color: "#38bdf8", dur: 1.25, mult: 1.18 };
  return { tier: 0, name: "", color: "#64748b", dur: 0, mult: 1.0 };
}

export function gradeRaceStars({ mode, track, position, driftScore, elapsedSec }) {
  if (mode === "battle") {
    return position === 1 ? 3 : position === 2 ? 2 : position === 3 ? 1 : 0;
  }
  if (mode === "drift") {
    const [s1, s2, s3] = track.driftTarget;
    return driftScore >= s3 ? 3 : driftScore >= s2 ? 2 : driftScore >= s1 ? 1 : 0;
  }
  // Time trial
  const [t1, t2, t3] = track.timeTargetSec;
  return elapsedSec <= t3 ? 3 : elapsedSec <= t2 ? 2 : elapsedSec <= t1 ? 1 : 0;
}

/**
 * Quantizes Ghost Car polyline samples into compact integer arrays [tMs, x10, y10, z10, yaw100]
 * so localStorage stores full 2-lap ghosts per track in < 4 KB!
 */
export function compressGhostSamples(samples) {
  return samples.map((s) => [
    Math.round(s.t * 1000),
    Math.round(s.x * 10),
    Math.round(s.y * 10),
    Math.round(s.z * 10),
    Math.round(s.yaw * 100),
  ]);
}

export function sampleGhostAtTime(compressed, timeSec) {
  if (!compressed || compressed.length < 2) return null;
  const tMs = timeSec * 1000;
  let hi = 1;
  while (hi < compressed.length - 1 && compressed[hi][0] < tMs) hi++;
  const a = compressed[hi - 1];
  const b = compressed[hi];
  const span = Math.max(1, b[0] - a[0]);
  const f = Math.max(0, Math.min(1, (tMs - a[0]) / span));
  let dyaw = (b[4] - a[4]) / 100;
  while (dyaw > Math.PI) dyaw -= Math.PI * 2;
  while (dyaw < -Math.PI) dyaw += Math.PI * 2;
  return {
    x: (a[1] + (b[1] - a[1]) * f) / 10,
    y: (a[2] + (b[2] - a[2]) * f) / 10,
    z: (a[3] + (b[3] - a[3]) * f) / 10,
    yaw: a[4] / 100 + dyaw * f,
  };
}

export class TougeProfile {
  constructor(data, saved = null) {
    this.data = data;
    this.credits = saved?.credits ?? 500;
    this.carId = saved?.carId ?? "ae860_panda";
    this.ownedCars = saved?.ownedCars ? [...saved.ownedCars] : ["ae860_panda"];
    this.paintId = saved?.paintId ?? "stock";
    this.upgrades = saved?.upgrades
      ? { ...saved.upgrades }
      : Object.fromEntries(data.upgrades.map((u) => [u.id, 0]));
    this.trackStars = saved?.trackStars ? { ...saved.trackStars } : {};
    this.bestTimes = saved?.bestTimes ? { ...saved.bestTimes } : {};
    this.bestDrifts = saved?.bestDrifts ? { ...saved.bestDrifts } : {};
    this.ghosts = saved?.ghosts ? { ...saved.ghosts } : {};
    this.autoAccel = saved?.autoAccel ?? true;
  }

  getCar(id = this.carId) {
    return this.data.cars.find((c) => c.id === id) || this.data.cars[0];
  }

  getActivePaintHex() {
    const p = this.data.paintLiveries.find((x) => x.id === this.paintId);
    return p?.color || this.getCar().primaryColor;
  }

  getEffectiveCarStats(id = this.carId) {
    const car = this.getCar(id);
    const u = this.upgrades;
    return {
      car,
      paintHex: this.getActivePaintHex(),
      topSpeed: car.topSpeed * (1 + (u.engine || 0) * 0.05),
      accel: car.accel * (1 + (u.turbo || 0) * 0.07),
      handling: car.handling * (1 + (u.tires || 0) * 0.06),
      driftCharge: car.driftCharge * (1 + (u.nitro || 0) * 0.10),
      nitroPower: car.nitroPower * (1 + (u.nitro || 0) * 0.05),
    };
  }

  buyOrSelectCar(carId) {
    const car = this.data.cars.find((c) => c.id === carId);
    if (!car) return { ok: false, error: "找不到車款" };
    if (!this.ownedCars.includes(carId)) {
      if (this.credits < car.cost) return { ok: false, error: `信用點不足（需 ${car.cost}）` };
      this.credits -= car.cost;
      this.ownedCars.push(carId);
    }
    this.carId = carId;
    return { ok: true, car };
  }

  buyUpgrade(id) {
    const def = this.data.upgrades.find((u) => u.id === id);
    if (!def) return { ok: false, error: "找不到改裝項目" };
    const cur = this.upgrades[id] || 0;
    if (cur >= def.maxLevel) return { ok: false, error: "已達最高階" };
    const cost = def.costs[cur];
    if (this.credits < cost) return { ok: false, error: `信用點不足（需 ${cost}）` };
    this.credits -= cost;
    this.upgrades[id] = cur + 1;
    return { ok: true, newLevel: cur + 1 };
  }

  recordFinish({ trackId, mode, stars, elapsedSec, driftScore, ghostSamples }) {
    const key = `${trackId}_${mode}`;
    this.trackStars[key] = Math.max(this.trackStars[key] || 0, stars);
    let isNewRecord = false;
    if (elapsedSec > 0 && (!this.bestTimes[trackId] || elapsedSec < this.bestTimes[trackId])) {
      this.bestTimes[trackId] = Math.round(elapsedSec * 100) / 100;
      if (ghostSamples && ghostSamples.length > 5) {
        this.ghosts[trackId] = compressGhostSamples(ghostSamples);
      }
      isNewRecord = true;
    }
    if (driftScore > (this.bestDrifts[trackId] || 0)) {
      this.bestDrifts[trackId] = Math.round(driftScore);
    }
    return { isNewRecord };
  }

  getTotalStars() {
    return Object.values(this.trackStars).reduce((a, b) => a + b, 0);
  }

  toSaveObject() {
    return {
      credits: this.credits,
      carId: this.carId,
      ownedCars: [...this.ownedCars],
      paintId: this.paintId,
      upgrades: { ...this.upgrades },
      trackStars: { ...this.trackStars },
      bestTimes: { ...this.bestTimes },
      bestDrifts: { ...this.bestDrifts },
      ghosts: { ...this.ghosts },
      autoAccel: this.autoAccel,
    };
  }
}

export class TougeSaveSerializer {
  static serialize(obj) {
    return JSON.stringify({ version: SAVE_VERSION, updatedAtUtc: new Date().toISOString(), profile: obj });
  }
  static deserialize(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.version !== "number") throw new Error("Invalid save");
    if (parsed.version > SAVE_VERSION) throw new Error(`NewerSaveError: v${parsed.version}`);
    if (!parsed.profile || typeof parsed.profile.credits !== "number") throw new Error("Invalid profile");
    return parsed;
  }
}
