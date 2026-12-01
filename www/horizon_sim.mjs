// Grand Horizon: Azure Awakening — Pure Headless Progression, 12-Stage Campaign, Crew System, Trade Economy & Atomic Save
// Backward-compatible with v1 saves (auto-migrates cleanly to v2!).

export const SAVE_VERSION = 2;
export const ARMOR_K = 100;

export function computeDamage(baseDmg, armor, pierce = 0, mult = 1) {
  const effArmor = Math.max(0, (armor || 0) * (1 - Math.max(0, Math.min(0.85, pierce || 0))));
  const raw = baseDmg * Math.max(0.1, mult || 1);
  return Math.max(1, Math.round(raw * (ARMOR_K / (ARMOR_K + effArmor))));
}

export class HorizonProfile {
  constructor(data, saved = null) {
    this.data = data;
    this.gold = saved?.gold ?? 500;
    this.gems = saved?.gems ?? 20;
    this.heroId = saved?.heroId ?? "luya_redsail";
    this.visualStyle = saved?.visualStyle ?? "anime"; // anime | realistic
    this.weather = saved?.weather ?? "clear";         // clear | sunset | storm
    this.lang = saved?.lang ?? "zh";                  // zh | en | ja
    this.reducedMotion = saved?.reducedMotion ?? false;
    this.upgrades = saved?.upgrades
      ? { ...saved.upgrades }
      : Object.fromEntries(data.upgrades.map((u) => [u.id, 0]));
    this.cargo = saved?.cargo ? { ...saved.cargo } : { spice: 0, pearl: 0, steel: 0 };
    this.bossesDefeated = saved?.bossesDefeated ? [...saved.bossesDefeated] : [];
    this.arenaWins = saved?.arenaWins ?? 0;
    this.fleetWins = saved?.fleetWins ?? 0;
    // v2 Commercial Expansions: 12-Stage Campaign Stars + Recruitable Crew Officers
    this.campaignStars = saved?.campaignStars ? { ...saved.campaignStars } : {};
    this.ownedCrew = saved?.ownedCrew ? [...saved.ownedCrew] : ["nav_mina"];
    this.activeCrewId = saved?.activeCrewId ?? "nav_mina";
  }

  getHero(id = this.heroId) {
    return this.data.heroes.find((h) => h.id === id) || this.data.heroes[0];
  }

  getActiveCrew() {
    const roster = this.data.crewRoster || [];
    return roster.find((c) => c.id === this.activeCrewId) || roster[0] || null;
  }

  isStageUnlocked(stageId) {
    const stages = this.data.campaignStages || [];
    const idx = stages.findIndex((s) => s.id === stageId);
    if (idx <= 0) return true;
    const prev = stages[idx - 1];
    return (this.campaignStars[prev.id] || 0) > 0;
  }

  recordStageClear(stageId, hpRatio) {
    const stars = hpRatio >= 0.7 ? 3 : hpRatio >= 0.35 ? 2 : 1;
    const prev = this.campaignStars[stageId] || 0;
    const isFirstClear = prev === 0;
    this.campaignStars[stageId] = Math.max(prev, stars);
    return { stars, isFirstClear };
  }

  getTotalStars() {
    return Object.values(this.campaignStars).reduce((a, b) => a + b, 0);
  }

  recruitOrEquipCrew(crewId) {
    const roster = this.data.crewRoster || [];
    const def = roster.find((c) => c.id === crewId);
    if (!def) return { ok: false, error: "找不到該船員" };
    if (!this.ownedCrew.includes(crewId)) {
      if (this.gold < def.cost) return { ok: false, error: `金幣不足（需 ${def.cost}）` };
      this.gold -= def.cost;
      this.ownedCrew.push(crewId);
    }
    this.activeCrewId = crewId;
    return { ok: true, crew: def };
  }

  getEffectiveHeroStats(id = this.heroId) {
    const h = this.getHero(id);
    const hull = this.upgrades.hull || 0;
    const fire = this.upgrades.firepower || 0;
    const aegis = this.upgrades.aegis || 0;
    const tavern = this.upgrades.tavern || 0;
    const crew = this.getActiveCrew();
    const cb = crew?.bonus || {};

    return {
      hero: h,
      crew,
      maxHp: Math.round(h.maxHp * (1 + hull * 0.12)),
      armor: h.armor + hull * 4,
      speed: h.speed * (1 + hull * 0.05 + (cb.speedMult || 0)),
      turnRate: h.turnRate * (1 + (cb.turnMult || 0)),
      cannonDmg: Math.round(h.cannonDmg * (1 + fire * 0.12 + (cb.dmgMult || 0))),
      cannonCd: Math.max(0.6, h.cannonCd * (1 + (cb.cdMult || 0))),
      vlsDmg: Math.round(h.vlsDmg * (1 + fire * 0.12 + (cb.dmgMult || 0))),
      vlsCd: Math.max(2.0, h.vlsCd * (1 + (cb.cdMult || 0))),
      ultMult: 1 + fire * 0.15 + (cb.dmgMult || 0) * 0.5,
      ciwsChance: Math.min(0.92, h.ciwsChance + aegis * 0.05 + (cb.ciwsBonus || 0)),
      startShield: aegis * 80 + (cb.shieldBonus || 0),
      ultGainMult: 1 + tavern * 0.15 + (cb.ultGainMult || 0),
      goldMult: 1 + tavern * 0.12 + (cb.goldMult || 0),
    };
  }

  buyUpgrade(id) {
    const def = this.data.upgrades.find((u) => u.id === id);
    if (!def) return { ok: false, error: "找不到升級項目" };
    const cur = this.upgrades[id] || 0;
    if (cur >= def.maxLevel) return { ok: false, error: "已達最高階 Lv.5" };
    const cost = def.costs[cur];
    if (this.gold < cost) return { ok: false, error: `金幣不足（需 ${cost}）` };
    this.gold -= cost;
    this.upgrades[id] = cur + 1;
    return { ok: true, newLevel: cur + 1 };
  }

  buyTradeGood(portId, goodId, qty = 1) {
    const port = this.data.ports.find((p) => p.id === portId);
    if (!port) return { ok: false, error: "無效港口" };
    const price = port.buy[goodId];
    const total = price * qty;
    if (this.gold < total) return { ok: false, error: "金幣不足" };
    this.gold -= total;
    this.cargo[goodId] = (this.cargo[goodId] || 0) + qty;
    return { ok: true, total };
  }

  sellTradeGood(portId, goodId, qty = 1) {
    const port = this.data.ports.find((p) => p.id === portId);
    if (!port) return { ok: false, error: "無效港口" };
    if ((this.cargo[goodId] || 0) < qty) return { ok: false, error: "貨艙數量不足" };
    const total = port.sell[goodId] * qty;
    this.cargo[goodId] -= qty;
    this.gold += total;
    return { ok: true, total };
  }

  toSaveObject() {
    return {
      gold: this.gold,
      gems: this.gems,
      heroId: this.heroId,
      visualStyle: this.visualStyle,
      weather: this.weather,
      lang: this.lang,
      reducedMotion: this.reducedMotion,
      upgrades: { ...this.upgrades },
      cargo: { ...this.cargo },
      bossesDefeated: [...this.bossesDefeated],
      arenaWins: this.arenaWins,
      fleetWins: this.fleetWins,
      campaignStars: { ...this.campaignStars },
      ownedCrew: [...this.ownedCrew],
      activeCrewId: this.activeCrewId,
    };
  }
}

export class HorizonSaveSerializer {
  static serialize(obj) {
    return JSON.stringify({ version: SAVE_VERSION, updatedAtUtc: new Date().toISOString(), profile: obj }, null, 2);
  }

  static deserialize(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.version !== "number") throw new Error("Invalid save");
    if (parsed.version > SAVE_VERSION) throw new Error(`NewerSaveError: v${parsed.version}`);
    if (!parsed.profile || typeof parsed.profile.gold !== "number") throw new Error("Invalid profile");
    return parsed;
  }
}
