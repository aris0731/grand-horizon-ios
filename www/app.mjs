import { HorizonProfile, HorizonSaveSerializer } from "./horizon_sim.mjs";
import { HorizonAudio } from "./horizon_audio.mjs";
import { GrandHorizon3D } from "./world_3d.mjs";

const SAVE_KEY = "grand_horizon_save_v1";
const $ = (s) => document.querySelector(s);

const I18N = {
  zh: {
    brand: "大航海紀元：蒼藍覺醒",
    sub: "GRAND HORIZON v2.0 · 雙畫風 IBL 海洋 × 12 關戰役 × 3 大傳說 Boss × AAA 特效",
    tabCampaign: "🗺 12 關主線戰役",
    tabModes: "🧭 自由玩法（3 模式）",
    tabHeroes: "🔥 動漫主角（3 位）",
    tabUpgrades: "⚓ 船塢與船員編組",
    styleAnime: "✨ 動漫 (V)",
    styleReal: "🎬 寫實 (V)",
    langLabel: "🌐 繁中",
    weatherLabels: { clear: "☀️ 晴空", sunset: "🌇 落日", storm: "⛈ 暴風雨" },
    acts: ["第一章：蒼藍群島（Boss：深淵克拉肯）", "第二章：黑鐵海峽（Boss：黑鐵超航母）", "第三章：龍怒深淵（終戰：蒼穹海龍王）"],
  },
  en: {
    brand: "Grand Horizon: Azure Awakening",
    sub: "GRAND HORIZON v2.0 · Dual-Style PBR/Cel Ocean · 12-Stage Campaign · 3 Bosses",
    tabCampaign: "🗺 12-Stage Campaign",
    tabModes: "🧭 Free Modes (3)",
    tabHeroes: "🔥 Captains (3)",
    tabUpgrades: "⚓ Shipyard & Crew",
    styleAnime: "✨ Anime (V)",
    styleReal: "🎬 Realistic (V)",
    langLabel: "🌐 EN",
    weatherLabels: { clear: "☀️ Clear", sunset: "🌇 Sunset", storm: "⛈ Storm" },
    acts: ["Act I: Azure Archipelago (Boss: Abyssal Kraken)", "Act II: Iron Blockade (Boss: Dreadnought Carrier)", "Act III: Tempest Abyss (Final Boss: Azure Leviathan)"],
  },
  ja: {
    brand: "グランドホライズン：蒼藍の覚醒",
    sub: "GRAND HORIZON v2.0 · アニメ⇄リアル切替 × 全12章キャンペーン × 3大ボス",
    tabCampaign: "🗺 12章キャンペーン",
    tabModes: "🧭 フリーモード(3種)",
    tabHeroes: "🔥 主人公(3名)",
    tabUpgrades: "⚓ 造船所＆クルー",
    styleAnime: "✨ アニメ(V)",
    styleReal: "🎬 リアル(V)",
    langLabel: "🌐 日本語",
    weatherLabels: { clear: "☀️ 晴天", sunset: "🌇 夕焼け", storm: "⛈ 嵐" },
    acts: ["第1章：蒼藍諸島（ボス：深淵クラーケン）", "第2章：黒鉄海峡（ボス：超空母要塞）", "第3章：龍怒深淵（最終ボス：蒼穹海龍王）"],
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

function t() { return I18N[profile?.lang] || I18N.zh; }

function toast(msg) {
  const d = document.createElement("div");
  d.className = "toast"; d.textContent = msg;
  $("#toast-container").appendChild(d);
  setTimeout(() => d.remove(), 3400);
}

function addFeed(msg) {
  const box = $("#play-feed");
  if (!box) return;
  const line = document.createElement("div");
  line.className = "feed-line"; line.textContent = msg;
  box.appendChild(line);
  while (box.children.length > 4) box.removeChild(box.firstChild);
  setTimeout(() => line.remove(), 5200);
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
  setTimeout(() => el.classList.add("hidden"), 1550);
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
  $("#btn-play-style").textContent = isReal ? L.styleReal : L.styleAnime;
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
          <h3>🗺 3 大章節・12 關主線戰役（已獲 <span style="color:#fde047;">★ ${profile.getTotalStars()}/36</span>）</h3>
          <p class="muted">目前旗艦：<strong>${hero.name}・${hero.shipName}</strong> ｜ 隨行船員：<strong>${crew ? `${crew.icon} ${crew.name}` : "無"}</strong></p>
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
            <span style="color:#fde047; font-size:13px;">${starStr}</span>
            <span class="muted">🪙 ${st.rewardGold} · 💎 ${st.rewardGems}</span>
          </div>
          <button class="btn btn-sm ${st.bossId ? "btn-accent" : "btn-primary"}" type="button" ${!unlocked ? "disabled" : ""}>
            ${unlocked ? (st.bossId ? "⚔ 討伐章節 Boss" : "⚓ 出擊關卡") : "🔒 通關上一關解鎖"}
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
          <h3>🧭 自由選擇 3 大玩法模式（目前出戰：<span style="color:#fde047;">${hero.name}・${hero.shipName}</span>）</h3>
          <p class="muted">拖曳 3D 海面可 360° 欣賞金屬反光 IBL 戰艦，按 <strong>V</strong> 即時切換「動漫賽璐璐」與「現代寫實」海洋！</p>
        </div>
      </div>
      <div class="grid">
        <div class="card">
          <strong>🌊 模式 1：開放海域冒險・港口貿易・3 大傳說 Boss</strong>
          <p class="muted">暢遊 4 座燈塔港口低買高賣、穿越加速海流環、撞擊「？」道具箱，並挑戰 3 大傳說 Boss（含 50% 血量狂暴二階段）！</p>
          <select id="boss-pick" class="input-field">
            ${data.bosses.map((b) => `<option value="${b.id}">${b.name}</option>`).join("")}
          </select>
          <button class="btn btn-accent" id="go-open-sea" type="button">⚓ 啟航開放海域冒險</button>
        </div>

        <div class="card">
          <strong>⭐ 模式 2：歡樂「？」道具競技場大亂鬥（3 分鐘吃雞）</strong>
          <p class="muted">滿海「？」無敵彩虹星／追蹤導彈／縮圈風暴！可單機打 AI，也可填房號與朋友區域網連線！</p>
          <input id="lan-room-input" class="input-field" placeholder="留空打離線 AI，或輸入房號如 AZURE-01" />
          <button class="btn btn-primary" id="go-party-arena" type="button">⭐ 進入競技場大亂鬥</button>
        </div>

        <div class="card">
          <strong>🚀 模式 3：現代艦隊制海權對決（3v3 A/B/C 佔點）</strong>
          <p class="muted">結合現代海戰 VLS 垂發飛彈、CIWS 自動防空攔截、ECM 干擾與 A/B/C 三點制海權爭奪！</p>
          <div class="muted">對決勝場：<strong>${profile.fleetWins}</strong> · 亂鬥吃雞：<strong>${profile.arenaWins}</strong></div>
          <button class="btn btn-primary" id="go-fleet-clash" type="button">🚀 展開 3v3 艦隊對決</button>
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
    box.innerHTML = `<h3>🔥 選擇原創動漫主角（甲板 3D 關節現身 ＋ 全螢幕必殺特寫 ＋ 光學衝擊波）</h3><div class="grid" id="hero-grid"></div>`;
    for (const h of data.heroes) {
      const sel = h.id === profile.heroId;
      const c = document.createElement("div");
      c.className = `card ${sel ? "selected" : ""}`;
      c.innerHTML = `
        <img src="${h.cutInArt}" alt="${h.name}" class="hero-thumb" />
        <strong>${h.name} · ${h.title}</strong>
        <div class="muted">專屬艦艇：<strong>${h.shipName}</strong></div>
        <div style="font-size:12.5px; color:#fde047;">必殺特寫【${h.ultName}】</div>
        <div class="muted">${h.ultDesc}</div>
        <div class="muted">${h.passive}</div>
        <button class="btn ${sel ? "" : "btn-accent"}" type="button" ${sel ? "disabled" : ""}>${sel ? "✓ 目前出戰" : "切換此主角"}</button>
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
      <h3>⚓ 英雄船塢改裝與貿易貨艙</h3>
      <p class="muted">貨艙貨物：🌶 香料 <strong>${profile.cargo.spice}</strong> · 🦪 珍珠 <strong>${profile.cargo.pearl}</strong> · ⚙ 晶鋼 <strong>${profile.cargo.steel}</strong>（開放海域靠近港口停靠低買高賣！）</p>
      <div class="grid" id="up-grid"></div>
      <div class="act-header" style="margin-top:16px;">👥 精英船員招募與編組（同時生效 1 名首席軍官加成）</div>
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
        <button class="btn btn-sm ${cost ? "btn-accent" : ""}" type="button" ${!cost ? "disabled" : ""}>${cost ? `強化（🪙 ${cost}）` : "已滿階"}</button>
      `;
      c.querySelector("button").addEventListener("click", () => {
        const res = profile.buyUpgrade(u.id);
        if (!res.ok) { toast(res.error); return; }
        audio.itemBox(); save(); toast(`${u.name} 升至 Lv.${res.newLevel}！`); renderHub();
      });
      $("#up-grid").appendChild(c);
    }
    for (const cr of data.crewRoster || []) {
      const owned = profile.ownedCrew.includes(cr.id);
      const active = profile.activeCrewId === cr.id;
      const c = document.createElement("div");
      c.className = `card ${active ? "selected" : ""}`;
      c.innerHTML = `
        <div class="row"><strong>${cr.icon} ${cr.name}</strong><span class="badge">${cr.role}</span></div>
        <div class="muted">${cr.desc}</div>
        <button class="btn btn-sm ${active ? "" : owned ? "btn-primary" : "btn-accent"}" type="button" ${active ? "disabled" : ""}>
          ${active ? "✓ 目前隨行" : owned ? "指派隨行" : `招募（🪙 ${cr.cost}）`}
        </button>
      `;
      c.querySelector("button").addEventListener("click", () => {
        const r = profile.recruitOrEquipCrew(cr.id);
        if (!r.ok) { toast(r.error); return; }
        audio.itemBox(); save(); toast(`已指派 ${cr.icon} ${cr.name} 加入旗艦！`); renderHub();
      });
      $("#crew-grid").appendChild(c);
    }
  }
}

function startPlay(mode, opts) {
  const stats = profile.getEffectiveHeroStats();
  $("#hub-layer").classList.add("hidden");
  $("#play-layer").classList.remove("hidden");
  $("#play-feed").innerHTML = "";
  const titles = {
    campaign: `🗺 ${opts.stage?.name || "主線戰役"}`,
    open_sea: "🌊 開放海域冒險＆傳說 Boss",
    party_arena: "⭐ 歡樂「？」道具大亂鬥",
    fleet_clash: "🚀 現代艦隊 3v3 制海對決",
  };
  $("#hud-mode-label").textContent = titles[mode] || mode;
  $("#lbl-ult").textContent = stats.hero.ultName.slice(0, 6);
  world.startMode({ mode, heroStats: stats, ...opts, playerName: stats.hero.name });
  addFeed(`⚓ 出發！${stats.hero.name} 駕駛 ${stats.hero.shipName} 駛入蒼藍海域！`);
}

function updatePlayHud(snap) {
  if (!snap) return;
  $("#hud-hp-text").textContent = `${snap.hp} / ${snap.maxHp}${snap.shield > 0 ? ` (+${snap.shield}盾)` : ""}`;
  $("#hud-hp-bar").style.width = `${Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100))}%`;
  $("#hud-ult-text").textContent = `${snap.ult}%`;
  $("#hud-ult-bar").style.width = `${snap.ult}%`;
  $("#hud-speed").textContent = `${snap.speed} 節`;
  $("#hud-enemies-left").textContent = `敵方 ${snap.enemiesLeft}`;

  const comboEl = $("#hud-combo");
  if (snap.combo >= 2) {
    comboEl.classList.remove("hidden");
    comboEl.textContent = `🔥 ${snap.combo} HIT`;
  } else comboEl.classList.add("hidden");

  if (snap.scores) {
    $("#hud-dom-score").classList.remove("hidden");
    $("#hud-dom-score").textContent = `制海 ${snap.scores.ally}:${snap.scores.enemy}`;
  } else $("#hud-dom-score").classList.add("hidden");

  if (snap.arenaTimer != null) {
    $("#hud-arena-time").classList.remove("hidden");
    const m = String(Math.floor(snap.arenaTimer / 60)).padStart(2, "0");
    const s = String(snap.arenaTimer % 60).padStart(2, "0");
    $("#hud-arena-time").textContent = `⏱ ${m}:${s}`;
  } else $("#hud-arena-time").classList.add("hidden");

  // Cinematic Boss Phase Bar
  const bossWrap = $("#boss-bar-wrap");
  if (snap.boss) {
    bossWrap.classList.remove("hidden");
    $("#boss-bar-name").textContent = snap.boss.name;
    $("#boss-bar-hp").textContent = `${snap.boss.hp} / ${snap.boss.maxHp}`;
    $("#boss-bar-fill").style.width = `${Math.max(0, Math.min(100, (snap.boss.hp / snap.boss.maxHp) * 100))}%`;
    const ph = $("#boss-bar-phase");
    ph.textContent = snap.boss.enraged ? "🔥 PHASE 2 狂暴" : "PHASE 1";
    ph.classList.toggle("enraged", !!snap.boss.enraged);
  } else {
    bossWrap.classList.add("hidden");
  }

  const ind = $("#enemy-indicator");
  if (snap.target) {
    $("#hud-target-name").textContent = snap.target.name;
    $("#hud-target-bar").style.width = `${Math.max(0, Math.min(100, (snap.target.hp / snap.target.maxHp) * 100))}%`;
    $("#hud-target-dist").textContent = `耐久 ${snap.target.hp}/${snap.target.maxHp} · ${snap.target.dist}m`;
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
        : "🎯";
      ind.textContent = `${arrow} ${snap.target.dist}m`;
    }
  } else {
    $("#hud-target-name").textContent = "自由航行中";
    $("#hud-target-dist").textContent = "探索港口與道具箱";
    if (ind) ind.classList.add("hidden");
  }

  $("#cd-cannon").textContent = snap.cd.cannon > 0.05 ? `${snap.cd.cannon.toFixed(1)}s` : "就緒";
  $("#cd-vls").textContent = snap.cd.vls > 0.05 ? `${snap.cd.vls.toFixed(1)}s` : "就緒";
  $("#cd-dash").textContent = snap.cd.dash > 0.05 ? `${snap.cd.dash.toFixed(1)}s` : "就緒";
  const ultBtn = $("#btn-ult");
  if (snap.ult >= 100) { ultBtn.classList.add("ready"); $("#cd-ult").textContent = "🔥 立刻施放!"; }
  else { ultBtn.classList.remove("ready"); $("#cd-ult").textContent = `${snap.ult}%`; }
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
      <div class="row"><h3>⚙️ 商業版遊戲設定與暫停選單</h3><button class="btn btn-sm btn-primary" id="set-close">繼續遊戲 (Esc)</button></div>
      <div class="card">
        <div class="slider-row"><span>主音量 Master</span><input type="range" id="vol-master" min="0" max="1" step="0.05" value="${audio.master}" /></div>
        <div class="slider-row"><span>音樂與海浪 BGM</span><input type="range" id="vol-bgm" min="0" max="1" step="0.05" value="${audio.bgm}" /></div>
        <div class="slider-row"><span>戰鬥音效 SFX</span><input type="range" id="vol-sfx" min="0" max="1" step="0.05" value="${audio.sfx}" /></div>
      </div>
      <div class="card">
        <div class="row">
          <span>動態天氣（即時生效）</span>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-sm ${profile.weather === "clear" ? "btn-accent" : ""}" data-w="clear">☀️ 晴空</button>
            <button class="btn btn-sm ${profile.weather === "sunset" ? "btn-accent" : ""}" data-w="sunset">🌇 落日</button>
            <button class="btn btn-sm ${profile.weather === "storm" ? "btn-accent" : ""}" data-w="storm">⛈ 暴風雨</button>
          </div>
        </div>
        <div class="row" style="margin-top:6px;">
          <span>降低強烈閃光 / 衝擊幀（Reduced Motion）</span>
          <button class="btn btn-sm ${profile.reducedMotion ? "btn-accent" : ""}" id="btn-rm">${profile.reducedMotion ? "已開啟" : "已關閉"}</button>
        </div>
      </div>
      <div class="muted">效能診斷：Draw Calls <strong>${diag.drawCalls}</strong> · 三角面 <strong>${diag.triangles}</strong> · 材質球 <strong>${diag.textures}</strong></div>
      <div class="row">
        ${world.mode !== "showcase" ? `<button class="btn btn-danger" id="set-return-hub">撤退返回母港</button>` : `<span></span>`}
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
    toast("已重置本機存檔！");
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
      <div class="row"><h3>🏝 ${port.name} — 港口貿易交易所（金幣 🪙 ${profile.gold}）</h3><button class="btn btn-sm" id="close-trade">繼續航行</button></div>
      <p class="muted">在不同島嶼之間低買高賣賺取大量金幣升級艦隊！停靠時免費修復 25% 船體耐久。</p>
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
        <strong>${g.icon} ${g.name}（持有 ${qty}）</strong>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-sm btn-primary" data-buy>買入 🪙${port.buy[g.id]}</button>
          <button class="btn btn-sm btn-accent" data-sell ${qty <= 0 ? "disabled" : ""}>賣出 🪙${port.sell[g.id]}</button>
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
  const goldMult = profile.getEffectiveHeroStats().goldMult;
  let stageGold = 0, stageGems = 0, starNote = "";
  if (victory && stage) {
    const { stars, isFirstClear } = profile.recordStageClear(stage.id, hpRatio);
    stageGold = isFirstClear ? stage.rewardGold : Math.round(stage.rewardGold * 0.45);
    stageGems = isFirstClear ? stage.rewardGems : Math.round(stage.rewardGems * 0.35);
    starNote = `<div style="font-size:20px; color:#fde047; margin-top:4px;">戰役評級：${"★".repeat(stars)}${"☆".repeat(3 - stars)} ${isFirstClear ? "（首次通關雙倍加成！）" : ""}</div>`;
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
      <h2>${victory ? "🏆 航行凱旋！" : "⚓ 艦隊返港整補"}</h2>
      <p class="muted" style="font-size:15px;">${reason}</p>
      ${starNote}
      <div class="card">
        <div>擊破目標：<strong>${stats.kills}</strong> · 累計輸出：<strong>${stats.damage}</strong> · 最高連擊：<strong>${stats.maxCombo || 0} HIT</strong></div>
        <div style="color:#fde047; margin-top:4px;">獲得獎勵：<strong>🪙 +${goldGain} 金幣</strong> · <strong style="color:#67e8f9;">💎 +${gemGain} 蒼藍晶</strong></div>
      </div>
      <button class="btn btn-accent" id="btn-back-hub" type="button">返回母港整備</button>
    </div>
  `;
  $("#btn-back-hub").addEventListener("click", () => { modal.classList.add("hidden"); returnHub(); });
}

function returnHub() {
  $("#play-layer").classList.add("hidden");
  $("#port-dock-prompt").classList.add("hidden");
  $("#boss-bar-wrap").classList.add("hidden");
  $("#enemy-indicator")?.classList.add("hidden");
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
  el.textContent = isBig ? `💥 -${dmg}!` : `-${dmg}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 850);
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
    onFeed: addFeed,
    onUltimateCutIn: triggerCutInBanner,
    onMatchEnd: handleMatchEnd,
    onDamagePopup: spawnDamagePopup,
    onPauseToggle: toggleSettingsModal,
    onNearPort: (p) => {
      nearPort = p;
      $("#port-dock-prompt").classList.toggle("hidden", !p);
      if (p) $("#btn-open-port-trade").textContent = `🏝 靠近【${p.name}】！點擊停靠貿易與回血`;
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
    $("#btn-mute").textContent = audio.muted ? "🔇" : "🔊";
  });
  document.querySelectorAll(".tab-btn").forEach((b) => b.addEventListener("click", () => { activeTab = b.dataset.tab; renderHub(); }));

  $("#btn-exit-mode").addEventListener("click", returnHub);
  $("#btn-play-cam")?.addEventListener("click", () => world.toggleTacticalCam());
  $("#btn-open-port-trade").addEventListener("click", () => { if (nearPort) openPortTradeModal(nearPort); });
  $("#hud-target-box").addEventListener("click", () => world.cycleTarget());
  $("#btn-cannon").addEventListener("click", () => world.fireCannon());
  $("#btn-vls").addEventListener("click", () => world.fireMissiles());
  $("#btn-dash").addEventListener("click", () => world.triggerDashOrEcm());
  $("#btn-ult").addEventListener("click", () => world.triggerUltimate());
  $("#btn-faster").addEventListener("click", () => world.adjustThrottle(0.5));
  $("#btn-slower").addEventListener("click", () => world.adjustThrottle(-0.5));
  const hold = (sel, v) => {
    $(sel).addEventListener("pointerdown", () => { world.touchSteer = v; });
    $(sel).addEventListener("pointerup", () => { world.touchSteer = 0; });
    $(sel).addEventListener("pointerleave", () => { world.touchSteer = 0; });
  };
  hold("#btn-left", 1); hold("#btn-right", -1);

  // iOS Safari WebAudio first-gesture unlock + Offline PWA Service Worker registration
  const unlockAudio = () => { audio._ensure(); window.removeEventListener("touchstart", unlockAudio); window.removeEventListener("pointerdown", unlockAudio); };
  window.addEventListener("touchstart", unlockAudio, { passive: true });
  window.addEventListener("pointerdown", unlockAudio, { passive: true });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  renderHub();
}

boot().catch((e) => { $("#hub-content").innerHTML = `<div class="card">載入錯誤：${e.message}</div>`; });
