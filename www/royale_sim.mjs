// Apex Island: Royale — Pure Headless Battle Royale Rules, Storm Controller, Damage/Armor Math & Save Profile
export const SAVE_VERSION = 1;

export function getEffectiveWeaponDamage(weapon, rarityDef, dist, isHeadshot = false) {
  const base = weapon.damage * (rarityDef?.dmgMult ?? 1.0);
  const falloffStart = weapon.range * 0.55;
  let falloff = 1.0;
  if (dist > falloffStart) {
    const t = Math.min(1, (dist - falloffStart) / Math.max(1, weapon.range - falloffStart));
    falloff = 1.0 - t * 0.42;
  }
  return Math.max(1, Math.round(base * falloff * (isHeadshot ? 1.65 : 1.0)));
}

export function applyCombatDamage({ hp, shield, armorLevel = 0 }, rawDamage, ignoreShield = false) {
  let rem = Math.max(0, rawDamage);
  let nextShield = shield;
  let nextHp = hp;
  if (!ignoreShield && nextShield > 0) {
    const mitigation = armorLevel >= 3 ? 0.72 : armorLevel === 2 ? 0.82 : armorLevel === 1 ? 0.90 : 1.0;
    const absorbed = Math.min(nextShield, rem * mitigation);
    nextShield = Math.max(0, nextShield - absorbed);
    const shieldFrac = absorbed / Math.max(0.001, rem * mitigation);
    rem = rem * (1 - shieldFrac);
  }
  if (rem > 0) {
    const hpMit = !ignoreShield && armorLevel > 0 ? 1 - armorLevel * 0.06 : 1.0;
    nextHp = Math.max(0, nextHp - rem * hpMit);
  }
  return {
    hp: Math.round(nextHp * 10) / 10,
    shield: Math.round(nextShield * 10) / 10,
    eliminated: nextHp <= 0.01,
  };
}

export function computeMatchRewards({ rank, totalCombatants, kills, damage }) {
  const placementPts = rank === 1 ? 350 : rank <= 3 ? 210 : rank <= 10 ? 120 : 50;
  const killPts = kills * 45;
  const dmgPts = Math.floor(damage / 15);
  const credits = placementPts + killPts + dmgPts;
  const xp = Math.round(credits * 1.4 + (totalCombatants - rank) * 4);
  return { credits, xp, isVictory: rank === 1 };
}

export class StormController {
  constructor(phases, initialRadius, speedMult = 1.0, seed = 1337) {
    this.phases = phases;
    this.initialRadius = initialRadius;
    this.speedMult = speedMult;
    this.rngState = seed >>> 0;

    this.phaseIndex = 0;
    this.state = "waiting"; // "waiting" | "shrinking" | "closed"
    this.timer = this._scaled(phases[0].waitSec);

    this.curX = 0;
    this.curZ = 0;
    this.curRadius = initialRadius;

    this.startX = 0;
    this.startZ = 0;
    this.startRadius = initialRadius;

    this.nextX = 0;
    this.nextZ = 0;
    this.nextRadius = initialRadius * phases[0].radiusRatio;
    this._pickNextCenter();
  }

  _rand() {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  _scaled(sec) {
    return Math.max(6, Math.round((sec / this.speedMult) * 10) / 10);
  }

  _pickNextCenter() {
    const maxOffset = Math.max(0, (this.curRadius - this.nextRadius) * 0.62);
    const angle = this._rand() * Math.PI * 2;
    const dist = this._rand() * maxOffset;
    this.nextX = this.curX + Math.cos(angle) * dist;
    this.nextZ = this.curZ + Math.sin(angle) * dist;
  }

  get currentDps() {
    const idx = Math.min(this.phaseIndex, this.phases.length - 1);
    return this.phases[idx].dps;
  }

  isOutside(x, z) {
    const d = Math.hypot(x - this.curX, z - this.curZ);
    return d > this.curRadius;
  }

  update(dt) {
    if (this.state === "closed") return;
    const phase = this.phases[this.phaseIndex];
    this.timer -= dt;
    if (this.state === "waiting") {
      if (this.timer <= 0) {
        this.state = "shrinking";
        this.startX = this.curX;
        this.startZ = this.curZ;
        this.startRadius = this.curRadius;
        this.shrinkDuration = this._scaled(phase.shrinkSec);
        this.timer = this.shrinkDuration;
      }
    } else if (this.state === "shrinking") {
      const f = Math.max(0, Math.min(1, 1 - this.timer / Math.max(0.1, this.shrinkDuration)));
      this.curX = this.startX + (this.nextX - this.startX) * f;
      this.curZ = this.startZ + (this.nextZ - this.startZ) * f;
      this.curRadius = this.startRadius + (this.nextRadius - this.startRadius) * f;

      if (this.timer <= 0) {
        this.curX = this.nextX;
        this.curZ = this.nextZ;
        this.curRadius = this.nextRadius;
        this.phaseIndex++;
        if (this.phaseIndex >= this.phases.length) {
          this.state = "closed";
          this.timer = 0;
        } else {
          const nextPhase = this.phases[this.phaseIndex];
          this.state = "waiting";
          this.timer = this._scaled(nextPhase.waitSec);
          this.nextRadius = this.initialRadius * nextPhase.radiusRatio;
          this._pickNextCenter();
        }
      }
    }
  }
}

export class RoyaleProfile {
  constructor(data, saved = null) {
    this.data = data;
    this.credits = saved?.credits ?? 500;
    this.xp = saved?.xp ?? 0;
    this.wins = saved?.wins ?? 0;
    this.matches = saved?.matches ?? 0;
    this.totalKills = saved?.totalKills ?? 0;
    this.bestKills = saved?.bestKills ?? 0;
    this.skinId = saved?.skinId ?? "ranger";
    this.ownedSkins = saved?.ownedSkins ? [...saved.ownedSkins] : ["ranger", "cobalt"];
    this.cameraMode = saved?.cameraMode ?? "tps";
    this.mapId = saved?.mapId ?? "military";
    this.scaleId = saved?.scaleId ?? "classic40";
    this.autoFire = saved?.autoFire ?? true;
  }

  getRankTitle() {
    const lvl = Math.floor(this.xp / 500) + 1;
    const tier =
      lvl >= 20 ? "傳奇戰神" :
      lvl >= 14 ? "王牌指揮官" :
      lvl >= 9 ? "精英特勤" :
      lvl >= 5 ? "資深游騎兵" : "空降新兵";
    return { level: lvl, title: tier };
  }

  buyOrSelectSkin(skinId) {
    const skin = this.data.skins.find((s) => s.id === skinId);
    if (!skin) return { ok: false, error: "找不到造型" };
    if (!this.ownedSkins.includes(skinId)) {
      if (this.credits < skin.cost) return { ok: false, error: `戰幣不足（需 ${skin.cost}）` };
      this.credits -= skin.cost;
      this.ownedSkins.push(skinId);
    }
    this.skinId = skinId;
    return { ok: true, skin };
  }

  recordMatch({ rank, totalCombatants, kills, damage }) {
    const rew = computeMatchRewards({ rank, totalCombatants, kills, damage });
    this.matches++;
    this.credits += rew.credits;
    this.xp += rew.xp;
    this.totalKills += kills;
    if (kills > this.bestKills) this.bestKills = kills;
    if (rew.isVictory) this.wins++;
    return rew;
  }

  toSaveObject() {
    return {
      credits: this.credits,
      xp: this.xp,
      wins: this.wins,
      matches: this.matches,
      totalKills: this.totalKills,
      bestKills: this.bestKills,
      skinId: this.skinId,
      ownedSkins: [...this.ownedSkins],
      cameraMode: this.cameraMode,
      mapId: this.mapId,
      scaleId: this.scaleId,
      autoFire: this.autoFire,
    };
  }
}

export class RoyaleSaveSerializer {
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
