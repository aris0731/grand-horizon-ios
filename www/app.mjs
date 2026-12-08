import { OpsProfile, OpsSaveSerializer, gradeMissionPerformance } from "./ops_sim.mjs";
import { OpsAudio } from "./ops_audio.mjs";
import { BlacklineOps3D } from "./ops_world_3d.mjs";
import { preloadSoldierAsset } from "./enemy_factory.mjs";

const SAVE_KEY = "blackline_ops_save_v1";
const el = (id) => document.getElementById(id);

let data = null;
let profile = null;
let audio = null;
let engine = null;
const keys = new Set();

function loadProfile(catalog) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = OpsSaveSerializer.deserialize(raw);
      return new OpsProfile(catalog, parsed.profile);
    }
  } catch (e) {
    console.warn("Save load skipped:", e.message);
  }
  return new OpsProfile(catalog);
}

function saveProfile() {
  try {
    localStorage.setItem(SAVE_KEY, OpsSaveSerializer.serialize(profile.toSaveObject()));
  } catch {}
}

function formatCompassStrip(deg) {
  const dirs = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
  const centerStep = Math.round(deg / 15) * 15;
  const parts = [];
  for (let off = -45; off <= 45; off += 15) {
    const d = ((centerStep + off) % 360 + 360) % 360;
    parts.push(dirs[d] || String(d).padStart(3, "0"));
  }
  return parts.join(" · ");
}

function renderLobby() {
  const r = profile.getOperatorRank();
  el("op-rank").textContent = `LV.${r.level} ${r.callsign}`;
  el("op-kills").textContent = `KILLS ${profile.totalKills}`;
  el("op-hs").textContent = `HEADSHOTS ${profile.totalHeadshots}`;
  el("chk-autofire").checked = !!profile.autoFire;

  const mGrid = el("mission-grid");
  mGrid.innerHTML = "";
  for (const m of data.missions) {
    const btn = document.createElement("button");
    btn.className = "sel-card" + (profile.missionId === m.id ? " active" : "");
    btn.innerHTML = `<strong>${m.name}</strong><small>${m.code}</small>`;
    btn.onclick = () => {
      profile.missionId = m.id;
      saveProfile();
      renderLobby();
    };
    mGrid.appendChild(btn);
  }

  const wGrid = el("weather-grid");
  wGrid.innerHTML = "";
  for (const w of data.weathers) {
    const btn = document.createElement("button");
    btn.className = "sel-card" + (profile.weatherId === w.id ? " active" : "");
    btn.innerHTML = `<strong>${w.name}</strong><small>${w.code}</small>`;
    btn.onclick = () => {
      profile.weatherId = w.id;
      saveProfile();
      renderLobby();
      engine.loadLobbyScene(profile.weatherId);
    };
    wGrid.appendChild(btn);
  }
}

async function deployOp() {
  audio.unlock();
  try { screen.orientation?.lock?.("landscape")?.catch?.(() => {}); } catch {}
  await preloadSoldierAsset();
  el("lobby-layer").classList.add("hidden");
  el("result-modal").classList.add("hidden");
  el("hud-layer").classList.remove("hidden");
  engine.startOperation({
    missionId: profile.missionId,
    weatherId: profile.weatherId,
    autoFire: profile.autoFire,
  });
}

function returnToLobby() {
  if (document.pointerLockElement) document.exitPointerLock?.();
  el("hud-layer").classList.add("hidden");
  el("result-modal").classList.add("hidden");
  el("sniper-scope").classList.add("hidden");
  el("dmg-vignette").classList.remove("active");
  el("lobby-layer").classList.remove("hidden");
  renderLobby();
  engine.loadLobbyScene(profile.weatherId);
}

function updateHud(h) {
  el("hud-wave").textContent = h.maxWaves > 10 ? `WAVE ${String(h.wave).padStart(2, "0")}` : `WAVE 0${h.wave}/0${h.maxWaves}`;
  el("hud-hostiles").textContent = `HOSTILES ${String(h.enemiesLeft).padStart(2, "0")}`;
  el("hud-kills").textContent = h.kills;
  el("hud-streak").textContent = h.streak;
  el("uav-tag").classList.toggle("hidden", !h.uavActive);

  el("compass-deg").textContent = `${String(h.bearingDeg).padStart(3, "0")}°`;
  el("compass-strip").textContent = formatCompassStrip(h.bearingDeg);

  const ban = el("hud-banner");
  if (h.banner) {
    ban.textContent = h.banner.text;
    ban.style.color = h.banner.color;
    ban.classList.remove("hidden");
  } else {
    ban.classList.add("hidden");
  }

  // 3 Armor Plates (50 each) + HP Bar
  for (let i = 0; i < 3; i++) {
    const seg = Math.max(0, Math.min(50, h.armor - i * 50));
    el(`plate-${i}`).style.width = `${(seg / 50) * 100}%`;
  }
  el("hud-plates").textContent = h.plating ? "裝板中" : `×${h.plates}`;
  el("hp-fill").style.width = `${(h.hp / h.maxHp) * 100}%`;

  // Ammo & Weapons
  el("hud-mag").textContent = h.reloading ? "RLD" : h.mag;
  el("hud-res").textContent = `/ ${h.reserve}`;
  el("hud-wname").textContent = h.weaponName;
  el("hud-wmode").textContent = h.fireMode;
  document.querySelectorAll(".wtab").forEach((b) => {
    b.classList.toggle("active", b.dataset.w === h.activeWeaponId);
  });

  // Killstreaks
  const uavBtn = el("ks-uav");
  uavBtn.disabled = !h.uavReady;
  uavBtn.classList.toggle("ready", h.uavReady);
  const airBtn = el("ks-air");
  airBtn.disabled = !h.airstrikeReady;
  airBtn.classList.toggle("ready", h.airstrikeReady);

  // Scope, Crosshair, Hitmarker, Directional Damage Arc
  el("sniper-scope").classList.toggle("hidden", !h.scopedLens);
  el("crosshair").classList.toggle("hidden", h.scopedLens || h.ads);
  const hitX = el("hit-x");
  hitX.classList.toggle("hidden", !h.hitMarker);
  hitX.classList.toggle("headshot", h.hitHeadshot);

  el("dmg-vignette").classList.toggle("active", h.damageFlash);
  const arcWrap = el("dmg-arc-wrap");
  arcWrap.classList.toggle("hidden", !h.damageArc);
  if (h.damageArc) {
    const deg = (-h.damageAngleRad * 180) / Math.PI;
    el("dmg-arc").style.transform = `rotate(${deg}deg)`;
  }

  engine.renderRadar(el("radar-canvas"));
}

function showAfterAction(res) {
  profile.recordOp(res);
  saveProfile();
  const g = gradeMissionPerformance(res);
  el("aar-title").textContent = res.victory ? `MISSION ACCOMPLISHED · ${g.title}` : "OPERATOR DOWN";
  el("aar-grade").textContent = `RANK ${g.rank}`;
  el("aar-kills").textContent = res.kills;
  el("aar-hs").textContent = res.headshots;
  el("aar-acc").textContent = `${Math.round(res.accuracy * 100)}%`;
  el("aar-score").textContent = res.score;
  el("result-modal").classList.remove("hidden");
}

function syncKeyboardMove() {
  let mx = 0;
  let my = 0;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) mx -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) mx += 1;
  if (keys.has("KeyW") || keys.has("ArrowUp")) my += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) my -= 1;
  engine.input.moveX = mx;
  engine.input.moveY = my;
  const shift = keys.has("ShiftLeft") || keys.has("ShiftRight");
  engine.input.sprint = shift;
  engine.input.holdBreath = shift;
}

function bindControls() {
  el("btn-deploy").onclick = deployOp;
  el("btn-retry").onclick = deployOp;
  el("btn-lobby").onclick = returnToLobby;
  el("btn-exit").onclick = returnToLobby;

  el("chk-autofire").onchange = (e) => {
    profile.autoFire = e.target.checked;
    saveProfile();
  };

  let muted = false;
  el("btn-mute").onclick = () => {
    muted = !muted;
    audio.setMuted(muted);
    el("btn-mute").textContent = muted ? "MUTE" : "SFX";
  };

  // Instant 0ms weapon switching on pointerdown (no 300ms iOS click delay!)
  const wTabs = Array.from(document.querySelectorAll(".wtab"));
  wTabs.forEach((b) => {
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.unlock();
      engine.switchWeapon(b.dataset.w);
      wTabs.forEach((t) => t.classList.toggle("active", t === b));
    });
  });

  el("ks-uav").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    engine.triggerKillstreak("uav");
  });
  el("ks-air").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    engine.triggerKillstreak("airstrike");
  });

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

  holdBind("t-fire", () => (engine.input.firing = true), () => (engine.input.firing = false));
  holdBind("t-ads", () => {
    engine.input.ads = !engine.input.ads;
    el("t-ads").classList.toggle("active", engine.input.ads);
  });
  holdBind("t-jump", () => engine.triggerJump());
  holdBind("t-reload", () => engine.triggerReload());
  holdBind("t-plate", () => engine.triggerArmorPlate());
  holdBind("t-frag", () => engine.triggerGrenade());

  // Left Virtual Stick
  const stickZone = el("stick-zone");
  const stickKnob = el("stick-knob");
  let stickId = null;
  let origin = { x: 0, y: 0 };

  stickZone.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    audio.unlock();
    stickId = e.pointerId;
    try { stickZone.setPointerCapture(stickId); } catch {}
    const r = stickZone.getBoundingClientRect();
    origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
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
    const maxR = 36;
    let dx = cx - origin.x;
    let dy = cy - origin.y;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    engine.input.moveX = dx / maxR;
    engine.input.moveY = -dy / maxR;
  }

  // Right Touch Look & Desktop PointerLock Mouse Aim (strictly separated mouse vs touch!)
  const look = el("touch-look");
  let lookId = null;
  let lastPt = { x: 0, y: 0 };

  look.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") {
      if (engine.mode === "active") {
        audio.unlock();
        if (document.pointerLockElement !== el("ops-canvas")) {
          el("ops-canvas").requestPointerLock?.();
        } else {
          if (e.button === 0) engine.input.firing = true;
          if (e.button === 2) engine.input.ads = true;
        }
      }
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    audio.unlock();
    lookId = e.pointerId;
    try { look.setPointerCapture(lookId); } catch {}
    lastPt = { x: e.clientX, y: e.clientY };
  });
  look.addEventListener("pointermove", (e) => {
    if (e.pointerId !== lookId) return;
    e.preventDefault();
    const dx = e.clientX - lastPt.x;
    const dy = e.clientY - lastPt.y;
    lastPt = { x: e.clientX, y: e.clientY };
    engine.addLookDelta(dx * 1.4, dy * 1.25);
  });
  const endLook = (e) => {
    if (e.pointerType === "mouse") {
      if (e.button === 0) engine.input.firing = false;
      if (e.button === 2) engine.input.ads = false;
      return;
    }
    if (e.pointerId === lookId) lookId = null;
  };
  look.addEventListener("pointerup", endLook);
  look.addEventListener("pointercancel", endLook);

  // Desktop PointerLock mouse buttons ONLY (never triggers on iOS touch!)
  window.addEventListener("mousemove", (e) => {
    if (engine.mode === "active" && document.pointerLockElement === el("ops-canvas")) {
      engine.addLookDelta(e.movementX, e.movementY);
    }
  });
  window.addEventListener("mousedown", (e) => {
    if (engine.mode !== "active" || document.pointerLockElement !== el("ops-canvas")) return;
    if (e.button === 0) engine.input.firing = true;
    if (e.button === 2) engine.input.ads = true;
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) engine.input.firing = false;
    if (e.button === 2) engine.input.ads = false;
  });
  window.addEventListener("blur", () => {
    keys.clear();
    engine.resetInputs();
  });
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement !== el("ops-canvas")) {
      engine.input.firing = false;
      engine.input.ads = false;
    }
  });
  window.addEventListener("contextmenu", (e) => {
    if (engine.mode === "active") e.preventDefault();
  });

  window.addEventListener("keydown", (e) => {
    if (engine.mode !== "active") return;
    keys.add(e.code);
    syncKeyboardMove();
    if (e.code === "Space") engine.triggerJump();
    if (e.code === "KeyR") engine.triggerReload();
    if (e.code === "KeyQ") engine.triggerArmorPlate();
    if (e.code === "KeyG") engine.triggerGrenade();
    if (e.code === "Digit1") engine.switchWeapon("mk18");
    if (e.code === "Digit2") engine.switchWeapon("m24");
    if (e.code === "Digit3") engine.switchWeapon("mp7");
    if (e.code === "KeyU") engine.triggerKillstreak("uav");
    if (e.code === "KeyX") engine.triggerKillstreak("airstrike");
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
    syncKeyboardMove();
  });
}

async function boot() {
  const resp = await fetch("./data/ops_data.json");
  data = await resp.json();
  profile = loadProfile(data);
  audio = new OpsAudio();
  engine = new BlacklineOps3D(el("ops-canvas"), data, audio, {
    onHudUpdate: updateHud,
    onMissionEnd: showAfterAction,
  });

  bindControls();
  renderLobby();
  preloadSoldierAsset();
  engine.loadLobbyScene(profile.weatherId);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

boot();
