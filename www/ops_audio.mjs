// Real Studio-Recorded AudioBuffer Combat Sound Engine (CC0 Live Firearm Recordings + Explosions)
// 100% iOS Safari / WKWebView & Desktop native MP3 decoding with pitch/filter randomization & sub-bass punch!
const SFX_MANIFEST = {
  carbine: ["./assets/sfx/carbine_1.mp3", "./assets/sfx/carbine_2.mp3"],
  sniper: ["./assets/sfx/sniper_1.mp3", "./assets/sfx/sniper_2.mp3"],
  suppressed: ["./assets/sfx/suppressed_1.mp3"],
  smg: ["./assets/sfx/smg_1.mp3"],
  reload_ar: ["./assets/sfx/reload_ar.mp3"],
  reload_sniper: ["./assets/sfx/reload_sniper.mp3"],
  explosion: ["./assets/sfx/explosion_1.mp3", "./assets/sfx/explosion_2.mp3"],
  grenade_throw: ["./assets/sfx/grenade_throw.mp3"],
  dry_click: ["./assets/sfx/dry_click.mp3"],
};

export class OpsAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.muted = false;
    this.buffers = new Map(); // key -> AudioBuffer[]
    this.rawCache = new Map(); // url -> ArrayBuffer
    this.loadingStarted = false;
    this.preloadRaw();
  }

  /** Pre-fetch MP3 bytes immediately so decoding is instant the moment user taps DEPLOY */
  preloadRaw() {
    if (this.loadingStarted) return;
    this.loadingStarted = true;
    for (const urls of Object.values(SFX_MANIFEST)) {
      for (const url of urls) {
        fetch(url)
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((ab) => {
            if (ab) {
              this.rawCache.set(url, ab);
              if (this.ctx) this._decodeAll();
            }
          })
          .catch(() => {});
      }
    }
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      // Dynamics compressor gives studio-mastered punch without distortion during intense firefights!
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.14;

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.92;
      this.master.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    this._decodeAll();
  }

  async _decodeAll() {
    if (!this.ctx) return;
    for (const [key, urls] of Object.entries(SFX_MANIFEST)) {
      if (!this.buffers.has(key)) this.buffers.set(key, []);
      const list = this.buffers.get(key);
      if (list.length >= urls.length) continue;

      for (let i = 0; i < urls.length; i++) {
        if (list[i]) continue;
        let raw = this.rawCache.get(urls[i]);
        if (!raw) {
          try {
            const resp = await fetch(urls[i]);
            if (resp.ok) {
              raw = await resp.arrayBuffer();
              this.rawCache.set(urls[i], raw);
            }
          } catch {}
        }
        if (raw) {
          try {
            // Slice a copy because decodeAudioData detaches the ArrayBuffer!
            const decoded = await this.ctx.decodeAudioData(raw.slice(0));
            list[i] = decoded;
          } catch {}
        }
      }
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0.0001 : 0.92, this.ctx.currentTime, 0.02);
    }
  }

  _playSample(key, { volume = 0.9, rateMin = 0.96, rateMax = 1.04, lowpassHz = 0, delay = 0 } = {}) {
    if (this.muted || !this.ctx || !this.master) return false;
    const list = this.buffers.get(key);
    const valid = list ? list.filter(Boolean) : [];
    if (valid.length === 0) return false;

    const buf = valid[Math.floor(Math.random() * valid.length)];
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rateMin + Math.random() * (rateMax - rateMin);

    const gain = this.ctx.createGain();
    gain.gain.value = Math.max(0.01, Math.min(1.6, volume));

    if (lowpassHz > 0) {
      // Realistic outdoor acoustic distance air absorption!
      const flt = this.ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.value = lowpassHz;
      src.connect(flt);
      flt.connect(gain);
    } else {
      src.connect(gain);
    }
    gain.connect(this.master);
    src.start(this.ctx.currentTime + delay);
    return true;
  }

  _subThump(freq0, freq1, dur, vol, delay = 0) {
    if (this.muted || !this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(22, freq1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur);
  }

  playGunshot(kind = "carbine", scale = 1.0) {
    const v = Math.max(0.06, Math.min(1.0, scale));
    // Distant gunshots get realistic atmospheric low-pass rolloff
    const lp = scale < 0.7 ? 1400 + scale * 4200 : 0;

    if (kind === "sniper") {
      this._playSample("sniper", { volume: 1.15 * v, rateMin: 0.96, rateMax: 1.03, lowpassHz: lp });
      this._subThump(110, 32, 0.24, 0.35 * v);
    } else if (kind === "suppressed") {
      this._playSample("suppressed", { volume: 0.85 * v, rateMin: 0.95, rateMax: 1.06, lowpassHz: lp });
    } else if (kind === "smg") {
      this._playSample("smg", { volume: 0.9 * v, rateMin: 0.95, rateMax: 1.07, lowpassHz: lp });
    } else {
      this._playSample("carbine", { volume: 1.0 * v, rateMin: 0.94, rateMax: 1.06, lowpassHz: lp });
      this._subThump(130, 42, 0.09, 0.22 * v);
    }
  }

  playExplosion(distanceScale = 1.0) {
    const v = Math.max(0.2, Math.min(1.2, distanceScale));
    // Layer real studio explosion + concussion boom + deep cinematic chest-thump sub-bass!
    this._playSample("explosion", { volume: 1.3 * v, rateMin: 0.9, rateMax: 1.02 });
    this._subThump(92, 24, 0.72, 0.55 * v);
    this._subThump(58, 20, 0.95, 0.35 * v, 0.04);
  }

  playReload(isSniper = false) {
    this._playSample(isSniper ? "reload_sniper" : "reload_ar", { volume: 0.85, rateMin: 0.98, rateMax: 1.02 });
  }

  playGrenadeThrow() {
    this._playSample("grenade_throw", { volume: 0.85 });
  }

  playWeaponSwap() {
    this._playSample("dry_click", { volume: 0.65, rateMin: 0.95, rateMax: 1.08 });
  }

  playPlateInsert() {
    this._playSample("dry_click", { volume: 0.75, rateMin: 0.75, rateMax: 0.85 });
    this._playSample("dry_click", { volume: 0.65, rateMin: 1.1, rateMax: 1.2, delay: 0.25 });
  }

  playHitConfirm(headshot = false) {
    if (this.muted || !this.ctx || !this.master) return;
    // Crisp Modern Warfare tactical hitmarker tick / metallic headshot crunch
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(headshot ? 1950 : 1200, t);
    osc.frequency.exponentialRampToValueAtTime(headshot ? 980 : 620, t + 0.045);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(headshot ? 0.32 : 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.06);
    if (headshot) {
      this._subThump(2400, 1450, 0.08, 0.22, 0.035);
    }
  }

  playKillChime(headshot = false) {
    if (this.muted || !this.ctx || !this.master) return;
    this._subThump(headshot ? 880 : 620, headshot ? 1320 : 880, 0.11, 0.18);
  }

  playHitTaken() {
    this._subThump(120, 38, 0.16, 0.36);
  }

  playRadioStart() {
    this._playSample("dry_click", { volume: 0.55, rateMin: 1.35, rateMax: 1.4 });
  }

  playKillstreak(kind) {
    if (kind === "airstrike") {
      this._playSample("explosion", { volume: 0.45, rateMin: 0.55, rateMax: 0.62, lowpassHz: 900 });
    } else {
      this._subThump(960, 1440, 0.14, 0.15);
    }
  }

  playMissionEnd(victory) {
    const seq = victory ? [440, 554, 659, 880] : [240, 195, 145];
    seq.forEach((f, idx) => this._subThump(f, f * 0.99, 0.28, 0.18, idx * 0.13));
  }
}
