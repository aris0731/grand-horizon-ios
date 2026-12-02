import { HorizonProfile, HorizonSaveSerializer } from "./horizon_sim.mjs";
import { HorizonAudio } from "./horizon_audio.mjs";
import { GrandHorizon3D } from "./world_3d.mjs";

const SAVE_KEY = "grand_horizon_save_v1";
const $ = (s) => document.querySelector(s);

const I18N = {
  zh: {
    brand: "大航海紀元：蒼藍覺醒",
    sub: "GRAND HORIZON · 蒼藍海域冒險",
    tabCampaign: "主線戰役",
    tabModes: "自由航行",
    tabHeroes: "船長選擇",
    tabUpgrades: "船塢改裝",
    styleAnime: "動漫風 (V)",
    styleReal: "寫實風 (V)",
    langLabel: "繁中",
    weatherLabels: { clear: "晴空", sunset: "落日", storm: "暴風雨" },
    acts: ["第一章：蒼藍群島（Boss：深淵克拉肯）", "第二章：黑鐵海峽（Boss：黑鐵超航母）", "第三章：龍怒深淵（終戰：蒼穹海龍王）"],
  },
  en: {
    brand: "Grand Horizon: Azure Awakening",
    sub: "GRAND HORIZON · NAVAL ACTION",
    tabCampaign: "Campaign",
    tabModes: "Free Modes",
    tabHeroes: "Captains",
    tabUpgrades: "Shipyard",
    styleAnime: "Anime (V)",
    styleReal: "Realistic (V)",
    langLabel: "EN",
    weatherLabels: { clear: "Clear", sunset: "Sunset", storm: "Storm" },
    acts: ["Act I: Azure Archipelago (Abyssal Kraken)", "Act II: Iron Blockade (Dreadnought Carrier)", "Act III: Tempest Abyss (Azure Leviathan)"],
  },
  ja: {
    brand: "グランドホライズン：蒼藍の覚醒",
    sub: "GRAND HORIZON · 蒼藍の海域",
    tabCampaign: "キャンペーン",
    tabModes: "フリー航行",
    tabHeroes: "船長選択",
    tabUpgrades: "造船所",
    styleAnime: "アニメ (V)",
    styleReal: "リアル (V)",
    langLabel: "日本語",
    weatherLabels: { clear: "晴天", sunset: "夕焼け", storm: "嵐" },
    acts: ["第1章：蒼藍諸島（深淵クラーケン）", "第2章：黒鉄海峡（超空母要塞）", "第3章：龍怒深淵（蒼穹海龍王）"],
  },
};

const WEATHERS = ["clear", "sunset", "storm"];
const LANGS = ["zh", "en", "ja"];

const audio = new HorizonAudio();
let data = null;
let profile = null;
let world = null;
let activeTab = "campaign";
let nearPort = null;
let settingsOpen = false;
let alertTimer = null;

function t() { return I18N[profile?.lang] || I18N.zh; }

function toast(msg) {
  const d = document.createElement("div");
  d.className = "toast"; d.textContent = msg;
  $("#toast-container").appendChild(d);
  setTimeout(() => d.remove(), 2600);
}

// Single crisp ephemeral banner (max 1 line, auto-clears after 1.8s — ZERO stacked message spam!)
function showBriefAlert(msg) {
  const el = $("#alert-banner");
  if (!el || !msg) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  if (alertTimer) clearTimeout(alertTimer);
  alertTimer = setTimeout(() => el.classList.add("hidden"), 1850);
}

function save() {
  try {
    const raw = HorizonSaveSerializer.serialize(profile.toSaveObject());
    const prev = localStorage.getItem(SAVE_KEY);
    if (prev) localStorage.setItem(SAVE_KEY + ".bak", prev);
    localStorage.setItem(SAVE_KEY, raw);
  } catch {}
}

function load() {
  for (const k of [SAVE_KEY, SAVE_KEY + ".bak"]) {
    const raw = localStorage.getItem(k);
    if (!raw) continue;
    try { return new HorizonProfile(data, HorizonSaveSerializer.deserialize(raw).profile); } catch {}
  }
  return new HorizonProfile(data);
}

function triggerCutInBanner(heroDef) {
  const el = $("#cutin-overlay");
  $("#cutin-img").src = heroDef.cutInArt;
  $("#cutin-hero-tag").textContent = `${heroDef.name} · ULTIMATE OVERDRIVE`;
  $("#cutin-ult-name").textContent = heroDef.ultName;
  $("#cutin-shout").textContent = heroDef.ultShout;
  el.classList.remove("hidden");
  el.style.animation = "none";
  void el.offsetWidth;
  el.style.animation = "";
  setTimeout(() => el.classList.add("hidden"), 1500);
}

function updateTop() {
  const L = t();
  $("#brand-title").textContent = L.brand;
  $("#brand-sub").textContent = L.sub;
  $("#tab-campaign").textContent = L.tabCampaign;
  $("#tab-modes").textContent = L.tabModes;
  $("#tab-heroes").textContent = L.tabHeroes;
  $("#tab-upgrades").textContent = L.tabUpgrades;

  $("#res-gold").textContent = profile.gold;
  $("#res-gems").textContent = profile.gems;
  const maxStars = (data.campaignStages?.length || 12) * 3;
  $("#res-stars").textContent = `${profile.getTotalStars()}/${maxStars}`;

  const isReal = profile.visualStyle === "realistic";
  $("#btn-style-toggle").textContent = isReal ? L.styleReal : L.styleAnime;
  $("#btn-play-style").textContent = isReal ? "寫實" : "動漫";
  $("#btn-weather-toggle").textContent = L.weatherLabels[profile.weather] || L.weatherLabels.clear;
  $("#btn-lang-toggle").textContent = L.langLabel;
}

function renderHub() {
  updateTop();
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === activeTab));
  const box = $("#hub-content");
  box.innerHTML = "";
  const hero = profile.getHero();
  const crew = profile.getActiveCrew();
  const L = t();

  if (activeTab === "campaign") {
    box.innerHTML = `
      <div class="row">
        <div>
          <h3>主線戰役（★ ${profile.getTotalStars()}/36）</h3>
          <p class="muted">旗艦：<strong>${hero.name}・${hero.shipName}</strong> ｜ 副官：<strong>${crew ? crew.name : "無"}</strong></p>
        </div>
      </div>
    `;
    for (let act = 1; act <= 3; act++) {
      const hdr = document.createElement("div");
      hdr.className = "act-header";
      hdr.textContent = L.acts[act - 1];
      box.appendChild(hdr);

      const grid = document.createElement("div");
      grid.className = "grid";
      for (const st of data.campaignStages.filter((s) => s.act === act)) {
        const unlocked = profile.isStageUnlocked(st.id);
        const stars = profile.campaignStars[st.id] || 0;
        const c = document.createElement("div");
        c.className = `card ${st.bossId ? "boss-stage" : ""} ${!unlocked ? "locked" : ""}`;
        const starStr = "★".repeat(stars) + "☆".repeat(3 - stars);
        c.innerHTML = `
          <div class="row">
            <strong>${st.name}</strong>
            <span class="badge">${L.weatherLabels[st.weather] || st.weather}</span>
          </div>
          <div class="muted">${st.desc}</div>
          <div class="row">
            <span style="color:#f5d07a; font-size:13px;">${starStr}</span>
            <span class="muted">金幣 ${st.rewardGold} · 晶石 ${st.rewardGems}</span>
          </div>
          <button class="btn btn-sm ${st.bossId ? "btn-accent" : "btn-primary"}" type="button" ${!unlocked ? "disabled" : ""}>
            ${unlocked ? (st.bossId ? "挑戰 Boss" : "出擊") : "尚未解鎖"}
          </button>
        `;
        if (unlocked) {
          c.querySelector("button").addEventListener("click", () => startPlay("campaign", { stage: st }));
        }
        grid.appendChild(c);
      }
      box.appendChild(grid);
    }
  } else if (activeTab === "modes") {
    box.innerHTML = `
      <div class="row">
        <div>
          <h3>自由玩法（目前出戰：${hero.name}・${hero.shipName}）</h3>
          <p class="muted">滑動海面可旋轉檢視戰艦與甲板船長，按 V 鍵隨時切換動漫與寫實畫風。</p>
        </div>
      </div>
      <div class="grid">
        <div class="card">
          <strong>開放海域・貿易與巨獸討伐</strong>
          <p class="muted">在 4 座貿易港低買高賣，挑戰 3 大傳說級海怪與重甲航母。</p>
          <select id="boss-pick" class="input-field">
            ${data.bosses.map((b) => `<option value="${b.id}">${b.name}</option>`).join("")}
          </select>
          <button class="btn btn-accent" id="go-open-sea" type="button">啟航探索</button>
        </div>

        <div class="card">
          <strong>道具競技場大亂鬥</strong>
          <p class="muted">問號道具箱、彩虹星衝撞與縮圈風暴；可單機打 AI 或區網對戰。</p>
          <input id="lan-room-input" class="input-field" placeholder="留空打離線 AI，或輸入房號如 AZURE-01" />
          <button class="btn btn-primary" id="go-party-arena" type="button">進入亂鬥</button>
        </div>

        <div class="card">
          <strong>3v3 艦隊制海對決</strong>
          <p class="muted">爭奪 A/B/C 三大戰略海域，善用 VLS 飛彈與神盾攔截。</p>
          <div class="muted">制海勝場：<strong>${profile.fleetWins}</strong> · 亂鬥勝場：<strong>${profile.arenaWins}</strong></div>
          <button class="btn btn-primary" id="go-fleet-clash" type="button">展開對決</button>
        </div>
      </div>
    `;
    $("#go-open-sea").addEventListener("click", () => startPlay("open_sea", { bossId: $("#boss-pick").value, weather: profile.weather }));
    $("#go-party-arena").addEventListener("click", () => {
      const room = $("#lan-room-input").value.trim();
      startPlay("party_arena", { lanRoom: room || null, weather: profile.weather });
    });
    $("#go-fleet-clash").addEventListener("click", () => startPlay("fleet_clash", { weather: profile.weather }));
  } else if (activeTab === "heroes") {
    box.innerHTML = `<h3>選擇出戰船長（3D 甲板登場 ＋ 專屬必殺技）</h3><div class="grid" id="hero-grid"></div>`;
    for (const h of data.heroes) {
      const sel = h.id === profile.heroId;
      const c = document.createElement("div");
      c.className = `card ${sel ? "selected" : ""}`;
      c.innerHTML = `
        <img src="${h.cutInArt}" alt="${h.name}" class="hero-thumb" />
        <strong>${h.name} · ${h.title}</strong>
        <div class="muted">旗艦：<strong>${h.shipName}</strong></div>
        <div style="font-size:12px; color:#f5d07a;">必殺【${h.ultName}】</div>
        <div class="muted">${h.ultDesc}</div>
        <button class="btn btn-sm ${sel ? "" : "btn-accent"}" type="button" ${sel ? "disabled" : ""}>${sel ? "目前出戰" : "切換船長"}</button>
      `;
      c.querySelector("button").addEventListener("click", () => {
        profile.heroId = h.id;
        audio.itemBox();
        save();
        world.showHeroShowcase(profile.getEffectiveHeroStats());
        renderHub();
      });
      $("#hero-grid").appendChild(c);
    }
  } else if (activeTab === "upgrades") {
    box.innerHTML = `
      <h3>船塢改裝與貨艙</h3>
      <p class="muted">貨艙：香料 <strong>${profile.cargo.spice}</strong> · 珍珠 <strong>${profile.cargo.pearl}</strong> · 晶鋼 <strong>${profile.cargo.steel}</strong></p>
      <div class="grid" id="up-grid"></div>
      <div class="act-header" style="margin-top:14px;">船員招募與指派（隨行 1 名副官）</div>
      <div class="grid" id="crew-grid"></div>
    `;
    for (const u of data.upgrades) {
      const lvl = profile.upgrades[u.id] || 0;
      const cost = lvl < u.maxLevel ? u.costs[lvl] : null;
      const c = document.createElement("div");
      c.className = "card";
      c.innerHTML = `
        <div class="row"><strong>${u.name}</strong><span class="badge">Lv.${lvl}/${u.maxLevel}</span></div>
        <div class="muted">${u.desc}</div>
        <button class="btn btn-sm ${cost ? "btn-accent" : ""}" type="button" ${!cost ? "disabled" : ""}>${cost ? `強化（${cost} 金幣）` : "已滿階"}</button>
      `;
      c.querySelector("button").addEventListener("click", () => {
        const res = profile.buyUpgrade(u.id);
        if (!res.ok) { toast(res.error); return; }
        audio.itemBox(); save(); toast(`${u.name} 升至 Lv.${res.newLevel}`); renderHub();
      });
      $("#up-grid").appendChild(c);
    }
    for (const cr of data.crewRoster || []) {
      const owned = profile.ownedCrew.includes(cr.id);
      const active = profile.activeCrewId === cr.id;
      const c = document.createElement("div");
      c.className = `card ${active ? "selected" : ""}`;
      c.innerHTML = `
        <div class="row"><strong>${cr.name}</strong><span class="badge">${cr.role}</span></div>
        <div class="muted">${cr.desc}</div>
        <button class="btn btn-sm ${active ? "" : owned ? "btn-primary" : "btn-accent"}" type="button" ${active ? "disabled" : ""}>
          ${active ? "隨行中" : owned ? "指派隨行" : `招募（${cr.cost} 金幣）`}
        </button>
      `;
      c.querySelector("button").addEventListener("click", () => {
        const r = profile.recruitOrEquipCrew(cr.id);
        if (!r.ok) { toast(r.error); return; }
        audio.itemBox(); save(); toast(`已指派 ${cr.name}`); renderHub();
      });
      $("#crew-grid").appendChild(c);
    }
  }
}

function startPlay(mode, opts) {
  const stats = profile.getEffectiveHeroStats();
  $("#hub-layer").classList.add("hidden");
  $("#play-layer").classList.remove("hidden");
  $("#alert-banner").classList.add("hidden");
  $("#hud-hero-avatar").src = stats.hero.cutInArt;

  const titles = {
    campaign: opts.stage?.name || "主線戰役",
    open_sea: "開放海域",
    party_arena: "道具大亂鬥",
    fleet_clash: "3v3 艦隊對決",
  };
  $("#hud-mode-label").textContent = titles[mode] || mode;
  $("#lbl-ult").textContent = stats.hero.ultName.slice(0, 4);
  world.startMode({ mode, heroStats: stats, ...opts, playerName: stats.hero.name });
}

function updatePlayHud(snap) {
  if (!snap) return;
  $("#hud-hp-text").textContent = `${snap.hp}/${snap.maxHp}${snap.shield > 0 ? ` +${snap.shield}` : ""}`;
  $("#hud-hp-bar").style.width = `${Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100))}%`;
  $("#hud-ult-text").textContent = snap.ult >= 100 ? "OVERDRIVE READY" : `OVERDRIVE ${snap.ult}%`;
  $("#hud-ult-bar").style.width = `${snap.ult}%`;
  $("#hud-speed").textContent = `${snap.speed} KT`;
  $("#hud-enemies-left").textContent = `敵艦 ${snap.enemiesLeft}`;

  const comboEl = $("#hud-combo");
  if (snap.combo >= 2) {
    comboEl.classList.remove("hidden");
    comboEl.textContent = `${snap.combo} HIT`;
  } else comboEl.classList.add("hidden");

  if (snap.scores) {
    $("#hud-dom-score").classList.remove("hidden");
    $("#hud-dom-score").textContent = `${snap.scores.ally}:${snap.scores.enemy}`;
  } else $("#hud-dom-score").classList.add("hidden");

  if (snap.arenaTimer != null) {
    $("#hud-arena-time").classList.remove("hidden");
    const m = String(Math.floor(snap.arenaTimer / 60)).padStart(2, "0");
    const s = String(snap.arenaTimer % 60).padStart(2, "0");
    $("#hud-arena-time").textContent = `${m}:${s}`;
  } else $("#hud-arena-time").classList.add("hidden");

  // Boss Phase Bar
  const bossWrap = $("#boss-bar-wrap");
  if (snap.boss) {
    bossWrap.classList.remove("hidden");
    $("#boss-bar-name").textContent = snap.boss.name;
    $("#boss-bar-hp").textContent = `${snap.boss.hp} / ${snap.boss.maxHp}`;
    $("#boss-bar-fill").style.width = `${Math.max(0, Math.min(100, (snap.boss.hp / snap.boss.maxHp) * 100))}%`;
    const ph = $("#boss-bar-phase");
    ph.textContent = snap.boss.enraged ? "PHASE 2 狂暴" : "PHASE 1";
    ph.classList.toggle("enraged", !!snap.boss.enraged);
  } else {
    bossWrap.classList.add("hidden");
  }

  // Target Lock & 3D Direction Arrow
  const ind = $("#enemy-indicator");
  if (snap.target) {
    $("#hud-target-name").textContent = snap.target.name.replace(/^.*?・/, "");
    $("#hud-target-bar").style.width = `${Math.max(0, Math.min(100, (snap.target.hp / snap.target.maxHp) * 100))}%`;
    $("#hud-target-dist").textContent = `${snap.target.dist}m`;
    if (snap.target.screen && ind) {
      const s = snap.target.screen;
      ind.classList.remove("hidden");
      ind.classList.toggle("onscreen", !s.offscreen);
      ind.style.left = `${s.x}px`;
      ind.style.top = `${s.y}px`;
      const arrow = s.offscreen
        ? (Math.abs(Math.cos(s.angle)) > Math.abs(Math.sin(s.angle))
            ? (Math.cos(s.angle) > 0 ? "▶" : "◀")
            : (Math.sin(s.angle) > 0 ? "▼" : "▲"))
        : "◎";
      ind.textContent = `${arrow} ${snap.target.dist}m`;
    }
  } else {
    $("#hud-target-name").textContent = "自由航行";
    $("#hud-target-dist").textContent = "--";
    if (ind) ind.classList.add("hidden");
  }

  // Action Button Cooldowns & Circular Ultimate Progress Ring
  $("#cd-cannon").textContent = snap.cd.cannon > 0.08 ? `${snap.cd.cannon.toFixed(1)}s` : "";
  $("#cd-vls").textContent = snap.cd.vls > 0.08 ? `${snap.cd.vls.toFixed(1)}s` : "";
  $("#cd-dash").textContent = snap.cd.dash > 0.08 ? `${snap.cd.dash.toFixed(1)}s` : "";

  const deg = Math.round((snap.ult / 100) * 360);
  const ring = $("#ult-ring-progress");
  if (ring) ring.style.background = `conic-gradient(#f5d07a 0deg, #f5d07a ${deg}deg, rgba(255,255,255,0.16) ${deg}deg)`;
  const ultBtn = $("#btn-ult");
  if (snap.ult >= 100) { ultBtn.classList.add("ready"); $("#cd-ult").textContent = "施放"; }
  else { ultBtn.classList.remove("ready"); $("#cd-ult").textContent = `${snap.ult}%`; }
}

// Smooth Virtual Analog Joystick (Supports Touch + Mouse Drag simultaneously!)
function setupVirtualJoystick() {
  const base = $("#virtual-joystick");
  const knob = $("#joystick-knob");
  if (!base || !knob) return;
  let activeId = null;
  const maxR = 42;

  const updateFromPoint = (clientX, clientY) => {
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    // Horizontal = proportional rudder steering; Vertical = proportional throttle (-0.5 reverse to 1.0 full ahead)
    world.touchSteer = -(dx / maxR);
    const forward = -(dy / maxR);
    world.touchThrottle = Math.max(-0.5, Math.min(1.0, 0.45 + forward * 0.65));
  };

  const resetStick = () => {
    activeId = null;
    knob.style.transform = "translate(-50%, -50%)";
    world.touchSteer = 0;
    world.touchThrottle = null; // keep cruise speed when thumb lifted!
  };

  base.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    activeId = e.pointerId;
    base.setPointerCapture?.(e.pointerId);
    updateFromPoint(e.clientX, e.clientY);
  });
  base.addEventListener("pointermove", (e) => {
    if (e.pointerId !== activeId) return;
    updateFromPoint(e.clientX, e.clientY);
  });
  base.addEventListener("pointerup", (e) => { if (e.pointerId === activeId) resetStick(); });
  base.addEventListener("pointercancel", (e) => { if (e.pointerId === activeId) resetStick(); });
}

function toggleSettingsModal() {
  const modal = $("#modal-root");
  if (settingsOpen) {
    settingsOpen = false;
    modal.classList.add("hidden");
    world.setPaused(false);
    return;
  }
  settingsOpen = true;
  if (world.mode !== "showcase") world.setPaused(true);
  const diag = world.getDiagnostics();
  modal.classList.remove("hidden");
  modal.innerHTML = `
    <div class="modal-box">
      <div class="row"><h3>遊戲設定</h3><button class="btn btn-sm btn-accent" id="set-close">繼續</button></div>
      <div class="card">
        <div class="slider-row"><span>主音量</span><input type="range" id="vol-master" min="0" max="1" step="0.05" value="${audio.master}" /></div>
        <div class="slider-row"><span>配樂與海浪</span><input type="range" id="vol-bgm" min="0" max="1" step="0.05" value="${audio.bgm}" /></div>
        <div class="slider-row"><span>戰鬥音效</span><input type="range" id="vol-sfx" min="0" max="1" step="0.05" value="${audio.sfx}" /></div>
      </div>
      <div class="card">
        <div class="row">
          <span>動態天氣</span>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-sm ${profile.weather === "clear" ? "btn-accent" : ""}" data-w="clear">晴空</button>
            <button class="btn btn-sm ${profile.weather === "sunset" ? "btn-accent" : ""}" data-w="sunset">落日</button>
            <button class="btn btn-sm ${profile.weather === "storm" ? "btn-accent" : ""}" data-w="storm">暴風雨</button>
          </div>
        </div>
        <div class="row" style="margin-top:6px;">
          <span>降低強烈閃光 (Reduced Motion)</span>
          <button class="btn btn-sm ${profile.reducedMotion ? "btn-accent" : ""}" id="btn-rm">${profile.reducedMotion ? "已開啟" : "已關閉"}</button>
        </div>
      </div>
      <div class="muted">Draw Calls ${diag.drawCalls} · Triangles ${diag.triangles}</div>
      <div class="row">
        ${world.mode !== "showcase" ? `<button class="btn btn-danger" id="set-return-hub">返回母港</button>` : `<span></span>`}
        <button class="btn btn-sm btn-danger" id="set-reset-save">重置存檔</button>
      </div>
    </div>
  `;
  $("#set-close").addEventListener("click", toggleSettingsModal);
  $("#vol-master").addEventListener("input", (e) => audio.setVolumes({ master: Number(e.target.value) }));
  $("#vol-bgm").addEventListener("input", (e) => audio.setVolumes({ bgm: Number(e.target.value) }));
  $("#vol-sfx").addEventListener("input", (e) => audio.setVolumes({ sfx: Number(e.target.value) }));
  modal.querySelectorAll("[data-w]").forEach((btn) => btn.addEventListener("click", () => {
    profile.weather = btn.dataset.w;
    world.setWeather(profile.weather);
    save();
    updateTop();
    settingsOpen = false;
    toggleSettingsModal();
  }));
  $("#btn-rm").addEventListener("click", () => {
    profile.reducedMotion = !profile.reducedMotion;
    world.setReducedMotion(profile.reducedMotion);
    save();
    settingsOpen = false;
    toggleSettingsModal();
  });
  $("#set-return-hub")?.addEventListener("click", () => { settingsOpen = false; modal.classList.add("hidden"); returnHub(); });
  $("#set-reset-save").addEventListener("click", () => {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_KEY + ".bak");
    profile = new HorizonProfile(data);
    toast("已重置本機存檔");
    settingsOpen = false;
    modal.classList.add("hidden");
    returnHub();
  });
}

function openPortTradeModal(port) {
  const modal = $("#modal-root");
  modal.classList.remove("hidden");
  modal.innerHTML = `
    <div class="modal-box">
      <div class="row"><h3>${port.name} — 港口交易所（金幣 ${profile.gold}）</h3><button class="btn btn-sm btn-accent" id="close-trade">繼續航行</button></div>
      <p class="muted">各港物價不同，低買高賣可快速累積改裝資金；停靠時自動修復 25% 船體耐久。</p>
      <div id="trade-rows" style="display:flex; flex-direction:column; gap:8px;"></div>
    </div>
  `;
  if (world.player) world.player.hp = Math.min(world.player.maxHp, world.player.hp + Math.round(world.player.maxHp * 0.25));
  $("#close-trade").addEventListener("click", () => modal.classList.add("hidden"));
  for (const g of data.tradeGoods) {
    const qty = profile.cargo[g.id] || 0;
    const row = document.createElement("div");
    row.className = "card";
    row.innerHTML = `
      <div class="row">
        <strong>${g.name}（持有 ${qty}）</strong>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-sm btn-primary" data-buy>買入 ${port.buy[g.id]}</button>
          <button class="btn btn-sm btn-accent" data-sell ${qty <= 0 ? "disabled" : ""}>賣出 ${port.sell[g.id]}</button>
        </div>
      </div>
    `;
    row.querySelector("[data-buy]").addEventListener("click", () => {
      const r = profile.buyTradeGood(port.id, g.id, 1);
      if (!r.ok) toast(r.error); else { audio.itemBox(); save(); openPortTradeModal(port); }
    });
    row.querySelector("[data-sell]").addEventListener("click", () => {
      const r = profile.sellTradeGood(port.id, g.id, 1);
      if (!r.ok) toast(r.error); else { audio.itemBox(); save(); openPortTradeModal(port); }
    });
    $("#trade-rows").appendChild(row);
  }
}

function handleMatchEnd({ victory, reason, stats, stage = null, hpRatio = 0 }) {
  world.autoFireHeld = false;
  const goldMult = profile.getEffectiveHeroStats().goldMult;
  let stageGold = 0, stageGems = 0, starNote = "";
  if (victory && stage) {
    const { stars, isFirstClear } = profile.recordStageClear(stage.id, hpRatio);
    stageGold = isFirstClear ? stage.rewardGold : Math.round(stage.rewardGold * 0.45);
    stageGems = isFirstClear ? stage.rewardGems : Math.round(stage.rewardGems * 0.35);
    starNote = `<div style="font-size:20px; color:#f5d07a;">戰役評級：${"★".repeat(stars)}${"☆".repeat(3 - stars)} ${isFirstClear ? "（首次通關獎勵）" : ""}</div>`;
  }
  const goldGain = Math.round(((victory ? 360 : 140) + stageGold + stats.goldCollected) * goldMult);
  const gemGain = (victory ? 14 : 5) + stageGems;
  profile.gold += goldGain;
  profile.gems += gemGain;
  if (victory) {
    if (world.mode === "party_arena") profile.arenaWins += 1;
    if (world.mode === "fleet_clash") profile.fleetWins += 1;
    for (const bid of stats.bossesSlain) if (!profile.bossesDefeated.includes(bid)) profile.bossesDefeated.push(bid);
  }
  save();

  const modal = $("#modal-root");
  modal.classList.remove("hidden");
  modal.innerHTML = `
    <div class="modal-box">
      <h2>${victory ? "航行凱旋" : "返港整補"}</h2>
      <p class="muted" style="font-size:14px;">${reason}</p>
      ${starNote}
      <div class="card">
        <div>擊破：<strong>${stats.kills}</strong> · 總輸出：<strong>${stats.damage}</strong> · 最高連擊：<strong>${stats.maxCombo || 0} HIT</strong></div>
        <div style="color:#f5d07a; margin-top:4px;">獎勵：<strong>+${goldGain} 金幣</strong> · <strong style="color:#7dd3fc;">+${gemGain} 蒼藍晶</strong></div>
      </div>
      <button class="btn btn-accent" id="btn-back-hub" type="button">返回母港</button>
    </div>
  `;
  $("#btn-back-hub").addEventListener("click", () => { modal.classList.add("hidden"); returnHub(); });
}

function returnHub() {
  world.autoFireHeld = false;
  world.touchSteer = 0;
  world.touchThrottle = null;
  $("#play-layer").classList.add("hidden");
  $("#port-dock-prompt").classList.add("hidden");
  $("#boss-bar-wrap").classList.add("hidden");
  $("#enemy-indicator")?.classList.add("hidden");
  $("#alert-banner")?.classList.add("hidden");
  $("#hub-layer").classList.remove("hidden");
  world.setPaused(false);
  world.setWeather(profile.weather);
  audio.setTheme("adventure");
  world.showHeroShowcase(profile.getEffectiveHeroStats());
  renderHub();
}

function spawnDamagePopup({ x, y, dmg, isBig }) {
  const el = document.createElement("div");
  el.className = `dmg-float ${isBig ? "big" : ""}`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.textContent = isBig ? `-${dmg}!` : `-${dmg}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 820);
}

async function boot() {
  const r = await fetch("./data/horizon_data.json");
  data = await r.json();
  profile = load();

  world = new GrandHorizon3D({
    canvas: $("#ocean-canvas"),
    radarCanvas: $("#radar-canvas"),
    data, audio,
    onHud: updatePlayHud,
    onFeed: showBriefAlert,
    onUltimateCutIn: triggerCutInBanner,
    onMatchEnd: handleMatchEnd,
    onDamagePopup: spawnDamagePopup,
    onPauseToggle: toggleSettingsModal,
    onNearPort: (p) => {
      nearPort = p;
      $("#port-dock-prompt").classList.toggle("hidden", !p);
      if (p) $("#btn-open-port-trade").textContent = `停靠【${p.name}】貿易與維修`;
    },
  });

  world.setVisualStyle(profile.visualStyle);
  world.setWeather(profile.weather);
  world.setReducedMotion(profile.reducedMotion);
  world.showHeroShowcase(profile.getEffectiveHeroStats());
  audio.setTheme("adventure");

  const toggleStyle = () => {
    profile.visualStyle = world.toggleVisualStyle();
    save();
    updateTop();
  };
  $("#btn-style-toggle").addEventListener("click", toggleStyle);
  $("#btn-play-style").addEventListener("click", toggleStyle);
  $("#btn-weather-toggle").addEventListener("click", () => {
    profile.weather = WEATHERS[(WEATHERS.indexOf(profile.weather) + 1) % WEATHERS.length];
    world.setWeather(profile.weather);
    save();
    updateTop();
  });
  $("#btn-lang-toggle").addEventListener("click", () => {
    profile.lang = LANGS[(LANGS.indexOf(profile.lang) + 1) % LANGS.length];
    save();
    renderHub();
  });
  $("#btn-settings").addEventListener("click", toggleSettingsModal);
  $("#btn-play-pause").addEventListener("click", toggleSettingsModal);
  $("#btn-mute").addEventListener("click", () => {
    audio.setVolumes({ muted: !audio.muted });
    $("#btn-mute").textContent = audio.muted ? "靜音" : "音訊";
  });
  document.querySelectorAll(".tab-btn").forEach((b) => b.addEventListener("click", () => { activeTab = b.dataset.tab; renderHub(); }));

  $("#btn-exit-mode").addEventListener("click", returnHub);
  $("#btn-play-cam")?.addEventListener("click", () => world.toggleTacticalCam());
  $("#btn-open-port-trade").addEventListener("click", () => { if (nearPort) openPortTradeModal(nearPort); });
  $("#hud-target-box").addEventListener("click", () => world.cycleTarget());

  // Hold-to-Auto-Fire Primary Cannon Button (Instant, tactile mobile action feel!)
  const fireBtn = $("#btn-cannon");
  fireBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    fireBtn.classList.add("pressed");
    world.autoFireHeld = true;
    world.fireCannon();
  });
  const releaseFire = () => { fireBtn.classList.remove("pressed"); world.autoFireHeld = false; };
  fireBtn.addEventListener("pointerup", releaseFire);
  fireBtn.addEventListener("pointerleave", releaseFire);
  fireBtn.addEventListener("pointercancel", releaseFire);

  $("#btn-vls").addEventListener("pointerdown", (e) => { e.preventDefault(); world.fireMissiles(); });
  $("#btn-dash").addEventListener("pointerdown", (e) => { e.preventDefault(); world.triggerDashOrEcm(); });
  $("#btn-ult").addEventListener("pointerdown", (e) => { e.preventDefault(); world.triggerUltimate(); });

  setupVirtualJoystick();

  // iOS Safari WebAudio first-gesture unlock + Offline PWA Service Worker
  const unlockAudio = () => { audio._ensure(); window.removeEventListener("touchstart", unlockAudio); window.removeEventListener("pointerdown", unlockAudio); };
  window.addEventListener("touchstart", unlockAudio, { passive: true });
  window.addEventListener("pointerdown", unlockAudio, { passive: true });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  renderHub();
}

boot().catch((e) => { $("#hub-content").innerHTML = `<div class="card">載入錯誤：${e.message}</div>`; });
