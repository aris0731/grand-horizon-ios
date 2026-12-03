import { TougeProfile, TougeSaveSerializer, gradeRaceStars } from "./touge_sim.mjs";
import { TougeAudio } from "./touge_audio.mjs";
import { ApexTouge3D } from "./race_world_3d.mjs";

const SAVE_KEY = "apex_touge_save_v1";
const $ = (s) => document.querySelector(s);

const audio = new TougeAudio();
let data = null;
let profile = null;
let world = null;
let activeTab = "race";
let selectedTrackId = "akina_cedar";
let selectedMode = "battle";
let bannerTimer = null;

function toast(msg) {
  const d = document.createElement("div");
  d.className = "toast"; d.textContent = msg;
  $("#toast-container").appendChild(d);
  setTimeout(() => d.remove(), 2500);
}

function save() {
  try {
    const raw = TougeSaveSerializer.serialize(profile.toSaveObject());
    const prev = localStorage.getItem(SAVE_KEY);
    if (prev) localStorage.setItem(SAVE_KEY + ".bak", prev);
    localStorage.setItem(SAVE_KEY, raw);
  } catch {}
}

function load() {
  for (const k of [SAVE_KEY, SAVE_KEY + ".bak"]) {
    const raw = localStorage.getItem(k);
    if (!raw) continue;
    try { return new TougeProfile(data, TougeSaveSerializer.deserialize(raw).profile); } catch {}
  }
  return new TougeProfile(data);
}

function fmtRaceTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(Math.floor(sec % 60)).padStart(2, "0");
  const d = Math.floor((sec % 1) * 10);
  return `${m}:${s}.${d}`;
}

function showCountdown(text) {
  const el = $("#countdown-banner");
  if (!el) return;
  el.textContent = text;
  el.classList.remove("hidden");
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.add("hidden"), 950);
}

function updateTop() {
  $("#res-credits").textContent = profile.credits;
  $("#res-stars").textContent = `${profile.getTotalStars()}/${data.tracks.length * 9}`;
  $("#btn-auto-accel").textContent = profile.autoAccel ? "自動油門：開" : "自動油門：關";
}

function renderHub() {
  updateTop();
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === activeTab));
  const box = $("#hub-panel");
  box.innerHTML = "";
  const track = data.tracks.find((t) => t.id === selectedTrackId) || data.tracks[0];
  const car = profile.getCar();

  if (activeTab === "race") {
    box.innerHTML = `
      <div class="row">
        <div>
          <h3>選擇山道與模式（目前座駕：${car.name}）</h3>
          <p class="muted">支援 3 玩法：山道 4 車對決 / 90 秒極限甩尾積分 / 幽靈車計時破紀錄。</p>
        </div>
      </div>
      <div class="row" style="margin-top:8px;">
        <button class="btn btn-sm ${selectedMode === "battle" ? "btn-accent" : ""}" data-m="battle">山道 4 車對決</button>
        <button class="btn btn-sm ${selectedMode === "drift" ? "btn-accent" : ""}" data-m="drift">極限甩尾計分</button>
        <button class="btn btn-sm ${selectedMode === "time_trial" ? "btn-accent" : ""}" data-m="time_trial">幽靈車計時賽</button>
      </div>
      <div class="grid" id="track-grid"></div>
    `;
    box.querySelectorAll("[data-m]").forEach((btn) => btn.addEventListener("click", () => {
      selectedMode = btn.dataset.m;
      audio.select();
      renderHub();
    }));

    for (const tr of data.tracks) {
      const sel = tr.id === selectedTrackId;
      const stars = profile.trackStars[`${tr.id}_${selectedMode}`] || 0;
      const bestT = profile.bestTimes[tr.id] ? fmtRaceTime(profile.bestTimes[tr.id]) : "--:--.-";
      const hasGhost = !!profile.ghosts[tr.id];
      const c = document.createElement("div");
      c.className = `card ${sel ? "selected" : ""}`;
      c.innerHTML = `
        <div class="row"><strong>${tr.name}</strong><span class="tag">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</span></div>
        <div class="muted">${tr.subtitle}</div>
        <div class="muted">最佳紀錄：${bestT} ${hasGhost ? "· 已存幽靈車" : ""}</div>
        <div class="row">
          <button class="btn btn-sm" data-preview type="button">預覽氛圍</button>
          <button class="btn btn-sm btn-accent" data-go type="button">立刻發車</button>
        </div>
      `;
      c.querySelector("[data-preview]").addEventListener("click", () => {
        selectedTrackId = tr.id;
        audio.select();
        world.showGarageShowcase(profile.getEffectiveCarStats(), tr);
        renderHub();
      });
      c.querySelector("[data-go]").addEventListener("click", () => {
        selectedTrackId = tr.id;
        startRace(tr);
      });
      $("#track-grid").appendChild(c);
    }
  } else if (activeTab === "garage") {
    box.innerHTML = `
      <h3>選擇跑車與專屬烤漆（拖曳右側背景可 360° 賞車）</h3>
      <div class="paint-row" id="paint-row"></div>
      <div class="grid" id="car-grid"></div>
    `;
    for (const p of data.paintLiveries) {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = `swatch ${profile.paintId === p.id ? "active" : ""}`;
      sw.style.background = p.color || car.primaryColor;
      sw.title = p.name;
      sw.addEventListener("click", () => {
        profile.paintId = p.id;
        audio.select();
        save();
        world.showGarageShowcase(profile.getEffectiveCarStats(), track);
        renderHub();
      });
      $("#paint-row").appendChild(sw);
    }
    for (const cr of data.cars) {
      const owned = profile.ownedCars.includes(cr.id);
      const sel = profile.carId === cr.id;
      const c = document.createElement("div");
      c.className = `card ${sel ? "selected" : ""}`;
      c.innerHTML = `
        <div class="row"><strong>${cr.name}</strong><span class="tag">${cr.title}</span></div>
        <div class="muted">極速 ${Math.round(cr.topSpeed * 3.1)} KM/H · 操控 ${cr.handling.toFixed(1)} · 集氣 ×${cr.driftCharge}</div>
        <div class="muted">${cr.desc}</div>
        <button class="btn btn-sm ${sel ? "" : owned ? "btn-accent" : "btn-red"}" type="button" ${sel ? "disabled" : ""}>
          ${sel ? "目前駕駛" : owned ? "換開此車" : `購買（${cr.cost} CR）`}
        </button>
      `;
      c.querySelector("button").addEventListener("click", () => {
        const r = profile.buyOrSelectCar(cr.id);
        if (!r.ok) { toast(r.error); return; }
        audio.select();
        save();
        world.showGarageShowcase(profile.getEffectiveCarStats(), track);
        renderHub();
      });
      $("#car-grid").appendChild(c);
    }
  } else if (activeTab === "tune") {
    box.innerHTML = `<h3>山道改裝工坊（全車款通用性能強化）</h3><div class="grid" id="up-grid"></div>`;
    for (const u of data.upgrades) {
      const lvl = profile.upgrades[u.id] || 0;
      const cost = lvl < u.maxLevel ? u.costs[lvl] : null;
      const c = document.createElement("div");
      c.className = "card";
      c.innerHTML = `
        <div class="row"><strong>${u.name}</strong><span class="tag">Lv.${lvl}/${u.maxLevel}</span></div>
        <div class="muted">${u.desc}</div>
        <button class="btn btn-sm ${cost ? "btn-accent" : ""}" type="button" ${!cost ? "disabled" : ""}>${cost ? `強化（${cost} CR）` : "已滿階"}</button>
      `;
      c.querySelector("button").addEventListener("click", () => {
        const r = profile.buyUpgrade(u.id);
        if (!r.ok) { toast(r.error); return; }
        audio.select(); save(); toast(`${u.name} 升至 Lv.${r.newLevel}`); renderHub();
      });
      $("#up-grid").appendChild(c);
    }
  }
}

function startRace(trackDef) {
  audio._ensure();
  $("#hub-layer").classList.add("hidden");
  $("#play-layer").classList.remove("hidden");
  $("#modal-root").classList.add("hidden");
  $("#hud-pos-wrap").classList.toggle("hidden", selectedMode !== "battle");
  $("#hud-lap-lbl").textContent = selectedMode === "drift" ? "LEFT" : "LAP";

  world.startRace({
    trackDef,
    mode: selectedMode,
    carStats: profile.getEffectiveCarStats(),
    ghostData: profile.ghosts[trackDef.id] || null,
    autoAccel: profile.autoAccel,
  });
}

function updateHud(snap) {
  if (!snap) return;
  $("#hud-kmh").textContent = snap.kmh;
  $("#hud-gear").textContent = snap.gear;
  $("#rpm-fill").style.width = `${Math.round(snap.rpm * 100)}%`;
  $("#nitro-fill").style.width = `${snap.nitro}%`;
  $("#nitro-pct").textContent = snap.nitroTier.tier > 0 ? `T${snap.nitroTier.tier} 就緒` : `${snap.nitro}%`;

  const nBtn = $("#btn-nitro");
  nBtn.classList.remove("tier1", "tier2", "tier3");
  if (snap.nitroTier.tier > 0) nBtn.classList.add(`tier${snap.nitroTier.tier}`);

  $("#hud-pos").textContent = `${snap.position}/${snap.totalCars}`;
  $("#hud-lap").textContent = snap.timeLeft != null ? `${Math.ceil(snap.timeLeft)}s` : `${snap.lap}/${snap.totalLaps}`;
  $("#hud-time").textContent = fmtRaceTime(snap.raceTime);
  $("#hud-drift-total").textContent = snap.driftScore.toLocaleString();

  const dc = $("#drift-callout");
  if (snap.activeDriftPts >= 20) {
    dc.classList.remove("hidden");
    $("#drift-mult").textContent = `×${snap.driftMult.toFixed(1)}`;
    $("#drift-pts").textContent = `+${snap.activeDriftPts.toLocaleString()}`;
  } else {
    dc.classList.add("hidden");
  }
}

function togglePauseModal() {
  if (world.state !== "racing" && world.state !== "countdown") return;
  const modal = $("#modal-root");
  if (!world.paused) {
    world.setPaused(true);
    modal.classList.remove("hidden");
    modal.innerHTML = `
      <div class="modal-box" style="max-width:400px;">
        <h2>賽事暫停</h2>
        <div class="row">
          <button class="btn btn-accent" id="p-res">繼續比賽</button>
          <button class="btn" id="p-hub">返回車庫</button>
        </div>
      </div>
    `;
    $("#p-res").addEventListener("click", () => { modal.classList.add("hidden"); world.setPaused(false); audio.startEngine(); });
    $("#p-hub").addEventListener("click", () => { modal.classList.add("hidden"); returnHub(); });
  } else {
    modal.classList.add("hidden");
    world.setPaused(false);
    audio.startEngine();
  }
}

function handleFinish({ mode, track, position, totalCars, elapsedSec, driftScore, ghostSamples }) {
  const stars = gradeRaceStars({ mode, track, position, driftScore, elapsedSec });
  const reward = Math.round(track.rewardBase * (0.45 + stars * 0.35) + driftScore * 0.025);
  profile.credits += reward;
  const { isNewRecord } = profile.recordFinish({ trackId: track.id, mode, stars, elapsedSec, driftScore, ghostSamples });
  save();

  const modal = $("#modal-root");
  modal.classList.remove("hidden");
  modal.innerHTML = `
    <div class="modal-box">
      <h2>${stars > 0 ? "衝線完賽！" : "完賽結算"}</h2>
      <div style="font-size:26px; color:#fde047;">${"★".repeat(stars)}${"☆".repeat(3 - stars)} ${isNewRecord ? "<span class='tag'>新紀錄＋幽靈車已儲存!</span>" : ""}</div>
      <div class="card">
        ${mode === "battle" ? `<div>完賽名次：<strong>第 ${position} / ${totalCars} 名</strong></div>` : ""}
        <div>完賽時間：<strong>${fmtRaceTime(elapsedSec)}</strong></div>
        <div>甩尾總分：<strong>${driftScore.toLocaleString()} PTS</strong></div>
        <div style="color:#fde047; margin-top:4px;">獲得獎金：<strong>+${reward} CR</strong></div>
      </div>
      <div class="row">
        <button class="btn btn-accent" id="fin-retry">再跑一場</button>
        <button class="btn" id="fin-hub">返回車庫改裝</button>
      </div>
    </div>
  `;
  $("#fin-retry").addEventListener("click", () => startRace(track));
  $("#fin-hub").addEventListener("click", () => { modal.classList.add("hidden"); returnHub(); });
}

function returnHub() {
  world.touchSteer = 0;
  world.touchDrift = false;
  $("#play-layer").classList.add("hidden");
  $("#drift-callout").classList.add("hidden");
  $("#hub-layer").classList.remove("hidden");
  const tr = data.tracks.find((t) => t.id === selectedTrackId) || data.tracks[0];
  world.showGarageShowcase(profile.getEffectiveCarStats(), tr);
  renderHub();
}

// Continuous slide-across steering pad (left thumb never has to lift between left & right!)
function setupSteerPad() {
  const pad = $("#steer-pad");
  const btnL = $("#btn-left");
  const btnR = $("#btn-right");
  let activePtr = null;

  const updateSteer = (clientX) => {
    const rect = pad.getBoundingClientRect();
    const mid = rect.left + rect.width * 0.5;
    const norm = Math.max(-1, Math.min(1, (mid - clientX) / (rect.width * 0.42)));
    world.touchSteer = Math.abs(norm) < 0.08 ? 0 : norm;
    btnL.classList.toggle("active", world.touchSteer > 0.1);
    btnR.classList.toggle("active", world.touchSteer < -0.1);
  };
  const clearSteer = () => {
    activePtr = null;
    world.touchSteer = 0;
    btnL.classList.remove("active");
    btnR.classList.remove("active");
  };

  pad.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    activePtr = e.pointerId;
    pad.setPointerCapture?.(e.pointerId);
    updateSteer(e.clientX);
  });
  pad.addEventListener("pointermove", (e) => { if (e.pointerId === activePtr) updateSteer(e.clientX); });
  pad.addEventListener("pointerup", (e) => { if (e.pointerId === activePtr) clearSteer(); });
  pad.addEventListener("pointercancel", (e) => { if (e.pointerId === activePtr) clearSteer(); });
}

async function boot() {
  const res = await fetch("./data/touge_data.json");
  data = await res.json();
  profile = load();

  world = new ApexTouge3D({
    canvas: $("#race-canvas"),
    mapCanvas: $("#minimap-canvas"),
    data, audio,
    onHud: updateHud,
    onCountdown: showCountdown,
    onFinish: handleFinish,
    onPauseToggle: togglePauseModal,
  });

  world.showGarageShowcase(profile.getEffectiveCarStats(), data.tracks[0]);

  document.querySelectorAll(".tab-btn").forEach((b) => b.addEventListener("click", () => { activeTab = b.dataset.tab; renderHub(); }));
  $("#btn-auto-accel").addEventListener("click", () => { profile.autoAccel = !profile.autoAccel; save(); updateTop(); });
  $("#btn-mute").addEventListener("click", () => {
    audio.muted = !audio.muted;
    $("#btn-mute").textContent = audio.muted ? "靜音" : "音訊";
  });
  $("#btn-pause").addEventListener("click", togglePauseModal);

  setupSteerPad();

  const dBtn = $("#btn-drift");
  dBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); world.touchDrift = true; dBtn.classList.add("active"); });
  const endDrift = () => { world.touchDrift = false; dBtn.classList.remove("active"); };
  dBtn.addEventListener("pointerup", endDrift);
  dBtn.addEventListener("pointerleave", endDrift);
  dBtn.addEventListener("pointercancel", endDrift);

  $("#btn-nitro").addEventListener("pointerdown", (e) => { e.preventDefault(); world.triggerNitro(); });

  const unlock = () => { audio._ensure(); window.removeEventListener("touchstart", unlock); window.removeEventListener("pointerdown", unlock); };
  window.addEventListener("touchstart", unlock, { passive: true });
  window.addEventListener("pointerdown", unlock, { passive: true });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  renderHub();
}

boot().catch((e) => { $("#hub-panel").innerHTML = `<div class="card">載入失敗：${e.message}</div>`; });
