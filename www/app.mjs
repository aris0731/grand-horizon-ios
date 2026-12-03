import { RoyaleProfile, RoyaleSaveSerializer } from "./royale_sim.mjs";
import { RoyaleAudio } from "./royale_audio.mjs";
import { ApexIsland3D } from "./royale_world_3d.mjs";

const SAVE_KEY = "apex_island_royale_save_v1";

const el = (id) => document.getElementById(id);

let data = null;
let profile = null;
let audio = null;
let engine = null;
let fullMapOpen = false;
const keys = new Set();

function loadProfile(catalog) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = RoyaleSaveSerializer.deserialize(raw);
      return new RoyaleProfile(catalog, parsed.profile);
    }
  } catch (err) {
    console.warn("Save load skipped:", err.message);
  }
  return new RoyaleProfile(catalog);
}

function saveProfile() {
  try {
    localStorage.setItem(SAVE_KEY, RoyaleSaveSerializer.serialize(profile.toSaveObject()));
  } catch {}
}

function renderLobby() {
  const rank = profile.getRankTitle();
  el("pill-rank").textContent = `LV.${rank.level} ${rank.title}`;
  el("pill-credits").textContent = `${profile.credits} 戰幣`;
  el("pill-wins").textContent = `吃雞 ${profile.wins} 勝`;
  el("chk-autofire").checked = !!profile.autoFire;

  // 1. Camera Mode Options
  const camWrap = el("camera-options");
  camWrap.innerHTML = "";
  for (const c of data.cameras) {
    const btn = document.createElement("button");
    btn.className = "opt-btn" + (profile.cameraMode === c.id ? " active" : "");
    btn.innerHTML = `<span class="opt-title">${c.short}</span><span class="opt-sub">${c.desc}</span>`;
    btn.onclick = () => {
      profile.cameraMode = c.id;
      saveProfile();
      renderLobby();
    };
    camWrap.appendChild(btn);
  }

  // 2. Map Theme Options
  const mapWrap = el("map-options");
  mapWrap.innerHTML = "";
  for (const m of data.maps) {
    const btn = document.createElement("button");
    btn.className = "opt-btn" + (profile.mapId === m.id ? " active" : "");
    btn.innerHTML = `<span class="opt-title">${m.name}</span><span class="opt-sub">${m.subtitle}</span>`;
    btn.onclick = () => {
      profile.mapId = m.id;
      saveProfile();
      renderLobby();
      engine.loadLobbyPreview(profile.mapId, profile.skinId, profile.cameraMode);
    };
    mapWrap.appendChild(btn);
  }

  // 3. Battle Scale Options
  const scaleWrap = el("scale-options");
  scaleWrap.innerHTML = "";
  for (const s of data.scales) {
    const btn = document.createElement("button");
    btn.className = "opt-btn" + (profile.scaleId === s.id ? " active" : "");
    btn.innerHTML = `<span class="opt-title">${s.short}</span><span class="opt-sub">${s.durationLabel}</span>`;
    btn.onclick = () => {
      profile.scaleId = s.id;
      saveProfile();
      renderLobby();
    };
    scaleWrap.appendChild(btn);
  }

  // 4. Operator Skins
  const skinWrap = el("skin-options");
  skinWrap.innerHTML = "";
  for (const sk of data.skins) {
    const owned = profile.ownedSkins.includes(sk.id);
    const btn = document.createElement("button");
    btn.className = "skin-chip" + (profile.skinId === sk.id ? " active" : "");
    btn.innerHTML = `<span class="skin-swatch" style="background:${sk.suit}"></span><span>${sk.name}${owned ? "" : ` (${sk.cost})`}</span>`;
    btn.onclick = () => {
      const res = profile.buyOrSelectSkin(sk.id);
      if (res.ok) {
        saveProfile();
        renderLobby();
        engine.loadLobbyPreview(profile.mapId, profile.skinId, profile.cameraMode);
      } else {
        alert(res.error);
      }
    };
    skinWrap.appendChild(btn);
  }
}

function deployMatch() {
  audio.unlock();
  try { screen.orientation?.lock?.("landscape")?.catch?.(() => {}); } catch {}
  el("lobby-layer").classList.add("hidden");
  el("result-modal").classList.add("hidden");
  el("fullmap-modal").classList.add("hidden");
  fullMapOpen = false;
  el("hud-layer").classList.remove("hidden");

  engine.startMatch({
    mapId: profile.mapId,
    scaleId: profile.scaleId,
    cameraMode: profile.cameraMode,
    skinId: profile.skinId,
    autoFire: profile.autoFire,
  });
}

function returnToLobby() {
  if (document.pointerLockElement) document.exitPointerLock?.();
  el("hud-layer").classList.add("hidden");
  el("result-modal").classList.add("hidden");
  el("fullmap-modal").classList.add("hidden");
  el("sniper-scope").classList.add("hidden");
  el("damage-vignette").className = "damage-vignette";
  fullMapOpen = false;
  el("lobby-layer").classList.remove("hidden");
  renderLobby();
  engine.loadLobbyPreview(profile.mapId, profile.skinId, profile.cameraMode);
}

function updateHud(h) {
  el("hud-alive").textContent = h.alive;
  el("hud-kills").textContent = h.kills;
  el("btn-cam-cycle").textContent = h.cameraMode.toUpperCase();

  // Storm pill
  const stormEl = el("hud-storm");
  const mins = Math.floor(h.stormTimer / 60);
  const secs = String(h.stormTimer % 60).padStart(2, "0");
  if (h.inStorm) {
    stormEl.textContent = `毒圈外！請進安全區`;
    stormEl.classList.add("danger");
  } else {
    const lbl = h.stormState === "shrinking" ? `縮圈中 P${h.stormPhase}` : `安全區 P${h.stormPhase}`;
    stormEl.textContent = `${lbl} ${mins}:${secs}`;
    stormEl.classList.remove("danger");
  }

  // Event Notice Pill
  const noticeEl = el("hud-notice");
  if (h.notice) {
    noticeEl.textContent = h.notice.text;
    noticeEl.style.color = h.notice.color;
    noticeEl.classList.remove("hidden");
  } else if (h.mode === "plane") {
    noticeEl.textContent = `運兵機巡航中 · 高度 ${h.altitude}m · 隨時跳傘`;
    noticeEl.style.color = "#fde047";
    noticeEl.classList.remove("hidden");
  } else if (h.mode === "skydiving" || h.mode === "parachute") {
    noticeEl.textContent = `${h.mode === "parachute" ? "開傘滑翔中" : "高速跳傘中"} · 離地 ${h.altitude}m`;
    noticeEl.style.color = "#7dd3fc";
    noticeEl.classList.remove("hidden");
  } else if (h.driving) {
    noticeEl.textContent = `越野吉普車駕駛中 · ${h.speedKmh} KM/H`;
    noticeEl.style.color = "#4ade80";
    noticeEl.classList.remove("hidden");
  } else {
    noticeEl.classList.add("hidden");
  }

  // Vitals
  el("hud-armor").textContent = `甲${h.armorLevel}`;
  el("bar-shield").style.width = `${(h.shield / h.maxShield) * 100}%`;
  el("num-shield").textContent = h.shield;
  el("bar-hp").style.width = `${(h.hp / h.maxHp) * 100}%`;
  el("num-hp").textContent = h.hp;

  // Weapons
  for (let i = 0; i < 2; i++) {
    const s = h.slots[i];
    const slotBtn = el(`slot-${i}`);
    slotBtn.classList.toggle("active", h.activeSlot === i);
    if (s) {
      el(`slot${i}-name`).textContent = s.name;
      el(`slot${i}-name`).style.color = s.rarityColor;
      el(`slot${i}-ammo`).textContent = h.reloading && h.activeSlot === i ? "換彈中..." : `${s.mag} / ${h.ammo}`;
    } else {
      el(`slot${i}-name`).textContent = "空欄位";
      el(`slot${i}-name`).style.color = "#64748b";
      el(`slot${i}-ammo`).textContent = "--";
    }
  }

  // Counts
  el("cnt-heal").textContent = h.medkits + h.shieldCells;
  el("cnt-nade").textContent = h.grenades;

  // Crosshair, Sniper Scope, Vignette
  el("sniper-scope").classList.toggle("hidden", !h.isSniperScope);
  el("crosshair").classList.toggle("hidden", h.mode !== "combat" || h.driving || h.isSniperScope || h.cameraMode === "top");
  el("hit-marker").classList.toggle("hidden", !h.hitMarker);

  const vig = el("damage-vignette");
  vig.classList.toggle("active", h.damageFlash);
  vig.classList.toggle("storm", h.inStorm && !h.damageFlash);

  // Context Prompt Button
  const intBtn = el("btn-interact");
  if (h.prompt) {
    intBtn.textContent = h.prompt.label;
    intBtn.classList.remove("hidden");
  } else {
    intBtn.classList.add("hidden");
  }

  // Render Minimap (and Full Map if open)
  engine.renderTacticalMap(el("minimap-canvas"), false);
  if (fullMapOpen) {
    engine.renderTacticalMap(el("fullmap-canvas"), true);
  }
}

function showMatchResult(res) {
  const rew = profile.recordMatch(res);
  saveProfile();

  el("res-banner").textContent = rew.isVictory ? "大吉大利，今晚吃雞！" : res.rank <= 5 ? "精彩突圍！" : "任務結束";
  el("res-banner").style.color = rew.isVictory ? "#fbbf24" : "#38bdf8";
  el("res-rank").textContent = `#${res.rank} / ${res.totalCombatants}`;
  el("res-kills").textContent = res.kills;
  el("res-dmg").textContent = res.damage;
  el("res-credits").textContent = `+${rew.credits}`;
  el("res-cause").textContent = rew.isVictory
    ? `存活 ${res.elapsedSec} 秒，征服整座戰場！`
    : `被「${res.killerName || "對手"}」淘汰 · 存活 ${res.elapsedSec} 秒`;

  el("result-modal").classList.remove("hidden");
}

function cycleCameraMode() {
  const order = ["tps", "fps", "top"];
  const next = order[(order.indexOf(engine.cameraMode) + 1) % order.length];
  profile.cameraMode = next;
  saveProfile();
  engine.setCameraMode(next);
}

function syncKeyboardMovement() {
  let mx = 0;
  let my = 0;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) mx -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) mx += 1;
  if (keys.has("KeyW") || keys.has("ArrowUp")) my += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) my -= 1;
  engine.input.moveX = mx;
  engine.input.moveY = my;
  engine.input.sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
}

function bindControls() {
  el("btn-deploy").onclick = deployMatch;
  el("btn-again").onclick = deployMatch;
  el("btn-back-lobby").onclick = returnToLobby;
  el("btn-quit").onclick = returnToLobby;
  el("btn-cam-cycle").onclick = cycleCameraMode;
  el("btn-interact").onclick = () => engine.triggerInteract();

  el("chk-autofire").onchange = (e) => {
    profile.autoFire = e.target.checked;
    saveProfile();
  };

  let muted = false;
  el("btn-mute").onclick = () => {
    muted = !muted;
    audio.setMuted(muted);
    el("btn-mute").textContent = muted ? "靜" : "音";
  };

  el("btn-open-map").onclick = () => {
    fullMapOpen = !fullMapOpen;
    el("fullmap-modal").classList.toggle("hidden", !fullMapOpen);
    if (fullMapOpen) engine.renderTacticalMap(el("fullmap-canvas"), true);
  };
  el("btn-close-map").onclick = () => {
    fullMapOpen = false;
    el("fullmap-modal").classList.add("hidden");
  };

  el("slot-0").onclick = () => engine.switchWeaponSlot(0);
  el("slot-1").onclick = () => engine.switchWeaponSlot(1);

  // Touch Action Buttons
  const holdBind = (id, onDown, onUp) => {
    const btn = el(id);
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.unlock();
      btn.classList.add("active");
      onDown();
    });
    const end = (e) => {
      e.preventDefault();
      btn.classList.remove("active");
      onUp?.();
    };
    btn.addEventListener("pointerup", end);
    btn.addEventListener("pointercancel", end);
    btn.addEventListener("pointerleave", end);
  };

  holdBind("tbtn-fire", () => (engine.input.firing = true), () => (engine.input.firing = false));
  holdBind("tbtn-ads", () => (engine.input.ads = !engine.input.ads));
  holdBind("tbtn-jump", () => engine.triggerJumpOrChute());
  holdBind("tbtn-reload", () => engine.triggerReload());
  holdBind("tbtn-heal", () => engine.triggerHeal());
  holdBind("tbtn-nade", () => engine.triggerGrenade());

  // Left Virtual Move Stick
  const stickZone = el("move-stick-zone");
  const stickKnob = el("stick-knob");
  let stickId = null;
  let stickOrigin = { x: 0, y: 0 };

  stickZone.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    audio.unlock();
    stickId = e.pointerId;
    stickZone.setPointerCapture(stickId);
    const r = stickZone.getBoundingClientRect();
    stickOrigin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    updateStick(e.clientX, e.clientY);
  });
  stickZone.addEventListener("pointermove", (e) => {
    if (e.pointerId !== stickId) return;
    e.preventDefault();
    updateStick(e.clientX, e.clientY);
  });
  const resetStick = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    stickKnob.style.transform = "translate(0px, 0px)";
    engine.input.moveX = 0;
    engine.input.moveY = 0;
  };
  stickZone.addEventListener("pointerup", resetStick);
  stickZone.addEventListener("pointercancel", resetStick);

  function updateStick(cx, cy) {
    const maxR = 42;
    let dx = cx - stickOrigin.x;
    let dy = cy - stickOrigin.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    engine.input.moveX = dx / maxR;
    engine.input.moveY = -dy / maxR;
  }

  // Right-Side Touch Drag Look / Aim
  const lookZone = el("touch-look-zone");
  let lookId = null;
  let lastLook = { x: 0, y: 0 };

  lookZone.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") {
      // Desktop click locks pointer for crisp TPS/FPS mouse aim
      if (engine.mode !== "lobby" && engine.mode !== "gameover" && !fullMapOpen && engine.cameraMode !== "top") {
        el("battle-canvas").requestPointerLock?.();
      }
      if (e.button === 0) engine.input.firing = true;
      if (e.button === 2) engine.input.ads = true;
      return;
    }
    e.preventDefault();
    audio.unlock();
    lookId = e.pointerId;
    lookZone.setPointerCapture(lookId);
    lastLook = { x: e.clientX, y: e.clientY };
  });

  lookZone.addEventListener("pointermove", (e) => {
    if (e.pointerId !== lookId) return;
    e.preventDefault();
    const dx = e.clientX - lastLook.x;
    const dy = e.clientY - lastLook.y;
    lastLook = { x: e.clientX, y: e.clientY };
    engine.addLookDelta(dx * 1.45, dy * 1.2);
  });

  const endLook = (e) => {
    if (e.pointerType === "mouse") {
      if (e.button === 0) engine.input.firing = false;
      if (e.button === 2) engine.input.ads = false;
      return;
    }
    if (e.pointerId === lookId) lookId = null;
  };
  lookZone.addEventListener("pointerup", endLook);
  lookZone.addEventListener("pointercancel", endLook);

  // Desktop Mouse Aim (PointerLock & TOP Cursor Aim)
  window.addEventListener("mousemove", (e) => {
    if (engine.mode === "lobby" || engine.mode === "gameover") return;
    if (document.pointerLockElement === el("battle-canvas")) {
      engine.addLookDelta(e.movementX, e.movementY);
    } else if (engine.cameraMode === "top") {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const nz = (e.clientY / window.innerHeight) * 2 - 1;
      engine.setTopAimWorldDelta(nx, nz);
    }
  });
  window.addEventListener("mousedown", (e) => {
    if (engine.mode === "lobby" || engine.mode === "gameover" || fullMapOpen) return;
    if (e.target.closest("button, .minimap-wrap")) return;
    audio.unlock();
    if (e.button === 0) engine.input.firing = true;
    if (e.button === 2) engine.input.ads = true;
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) engine.input.firing = false;
    if (e.button === 2) engine.input.ads = false;
  });
  window.addEventListener("contextmenu", (e) => {
    if (engine.mode !== "lobby") e.preventDefault();
  });

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    if (engine.mode === "lobby" || engine.mode === "gameover") return;
    keys.add(e.code);
    syncKeyboardMovement();
    if (e.code === "Space") engine.triggerJumpOrChute();
    if (e.code === "KeyR") engine.triggerReload();
    if (e.code === "KeyQ") engine.triggerHeal();
    if (e.code === "KeyG") engine.triggerGrenade();
    if (e.code === "KeyE" || e.code === "KeyF") engine.triggerInteract();
    if (e.code === "Digit1") engine.switchWeaponSlot(0);
    if (e.code === "Digit2") engine.switchWeaponSlot(1);
    if (e.code === "KeyV") cycleCameraMode();
    if (e.code === "KeyM") el("btn-open-map").click();
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
    syncKeyboardMovement();
  });
}

async function boot() {
  const resp = await fetch("./data/royale_data.json");
  data = await resp.json();
  profile = loadProfile(data);
  audio = new RoyaleAudio();
  engine = new ApexIsland3D(el("battle-canvas"), data, audio, {
    onHudUpdate: updateHud,
    onMatchEnd: showMatchResult,
  });

  bindControls();
  renderLobby();
  engine.loadLobbyPreview(profile.mapId, profile.skinId, profile.cameraMode);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

boot();
