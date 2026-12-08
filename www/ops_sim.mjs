// Blackline Ops: Close Quarters — Pure Headless Tactical Combat Rules, Killstreaks, Armor Plates & Atomic Save
export const SAVE_VERSION = 1;

export function computeBallisticDamage(weapon, dist, isHeadshot = false, armorRemaining = 0) {
  const falloffStart = weapon.range * 0.6;
  let falloff = 1.0;
  if (dist > falloffStart) {
    const t = Math.min(1, (dist - falloffStart) / Math.max(1, weapon.range - falloffStart));
    falloff = 1.0 - t * 0.35;
  }
  const mult = isHeadshot ? weapon.headshotMult : 1.0;
  const raw = Math.round(weapon.damage * falloff * mult);
  if (isHeadshot) {
    // Headshots pierce body plate armor
    return { armorDmg: 0, hpDmg: raw, total: raw };
  }
  const armorAbsorb = Math.min(armorRemaining, Math.round(raw * 0.65));
  const hpDmg = Math.max(1, raw - Math.round(armorAbsorb * 0.72));
  return { armorDmg: armorAbsorb, hpDmg, total: raw };
}

export function evaluateKillstreaks(streakCount) {
  return {
    uavReady: streakCount >= 3,
    airstrikeReady: streakCount >= 6,
  };
}

export function gradeMissionPerformance({ victory, kills, headshots, accuracy, damageTaken }) {
  if (!victory) return { rank: "B", title: "任務中止" };
  const hsRate = kills > 0 ? headshots / kills : 0;
  const score = kills * 120 + headshots * 90 + Math.round(accuracy * 300) - Math.round(damageTaken * 0.4);
  if (score >= 2200 || (hsRate >= 0.4 && damageTaken < 160)) return { rank: "S", title: "幽靈特勤 · 零失誤" };
  if (score >= 1500) return { rank: "A", title: "王牌狙擊突擊" };
  return { rank: "B", title: "戰區肅清完成" };
}

export class OpsProfile {
  constructor(data, saved = null) {
    this.data = data;
    this.missionId = saved?.missionId ?? "sweep";
    this.weatherId = saved?.weatherId ?? "golden";
    this.autoFire = saved?.autoFire ?? false;
    this.xp = saved?.xp ?? 0;
    this.totalKills = saved?.totalKills ?? 0;
    this.totalHeadshots = saved?.totalHeadshots ?? 0;
    this.missionsCleared = saved?.missionsCleared ?? 0;
    this.bestScore = saved?.bestScore ?? 0;
  }

  getOperatorRank() {
    const level = Math.floor(this.xp / 600) + 1;
    const callsign =
      level >= 15 ? "SHADOW COMMANDER" :
      level >= 10 ? "TIER-1 OPERATOR" :
      level >= 6 ? "VETERAN RECON" :
      level >= 3 ? "TACTICAL BREACHER" : "FIELD SPECIALIST";
    return { level, callsign };
  }

  recordOp({ victory, score, kills, headshots }) {
    this.totalKills += kills;
    this.totalHeadshots += headshots;
    if (victory) this.missionsCleared++;
    if (score > this.bestScore) this.bestScore = score;
    const gainedXp = Math.round(score * 0.45 + (victory ? 320 : 100));
    this.xp += gainedXp;
    return { gainedXp };
  }

  toSaveObject() {
    return {
      missionId: this.missionId,
      weatherId: this.weatherId,
      autoFire: this.autoFire,
      xp: this.xp,
      totalKills: this.totalKills,
      totalHeadshots: this.totalHeadshots,
      missionsCleared: this.missionsCleared,
      bestScore: this.bestScore,
    };
  }
}

export class OpsSaveSerializer {
  static serialize(obj) {
    return JSON.stringify({ version: SAVE_VERSION, updatedAtUtc: new Date().toISOString(), profile: obj });
  }
  static deserialize(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.version !== "number") throw new Error("Invalid save");
    if (parsed.version > SAVE_VERSION) throw new Error(`NewerSaveError: v${parsed.version}`);
    if (!parsed.profile || typeof parsed.profile.xp !== "number") throw new Error("Invalid profile");
    return parsed;
  }
}
