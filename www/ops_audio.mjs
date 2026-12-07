// Procedural Military Acoustic Engine: Heavy Carbine Crack, Bolt-Action Sniper Thunder, Suppressed PDW & Shell Clinks
export class OpsAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuf = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const len = Math.floor(this.ctx.sampleRate * 1.5);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }

  setMuted(m) {
    this.muted = m;
  }

  _noise({ dur = 0.14, freq = 1400, q = 0.9, vol = 0.25, type = "bandpass", delay = 0 }) {
    if (this.muted || !this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(freq, t);
    flt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur);
  }

  _osc({ f0 = 220, f1 = 55, dur = 0.12, vol = 0.22, type = "sawtooth", delay = 0 }) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  playGunshot(kind = "carbine", scale = 1.0) {
    const v = Math.max(0.04, Math.min(1, scale));
    if (kind === "sniper") {
      // Heavy 7.62mm sonic crack + deep urban reverb tail + mechanical bolt cycle
      this._noise({ dur: 0.42, freq: 620, q: 0.6, vol: 0.44 * v, type: "lowpass" });
      this._noise({ dur: 0.09, freq: 2400, q: 1.0, vol: 0.34 * v });
      this._osc({ f0: 175, f1: 34, dur: 0.34, vol: 0.38 * v, type: "sawtooth" });
      if (scale > 0.7) {
        // Bolt rack sound 0.32s after shot
        this._osc({ f0: 950, f1: 1450, dur: 0.05, vol: 0.09, type: "square", delay: 0.32 });
        this._osc({ f0: 1200, f1: 720, dur: 0.06, vol: 0.09, type: "square", delay: 0.46 });
      }
    } else if (kind === "suppressed") {
      // Crisp tactical suppressed thwip + mechanical bolt click
      this._noise({ dur: 0.065, freq: 2900, q: 1.4, vol: 0.16 * v });
      this._osc({ f0: 340, f1: 110, dur: 0.055, vol: 0.15 * v, type: "triangle" });
    } else {
      // MK18 5.56mm sharp punch + urban echo tail
      this._noise({ dur: 0.14, freq: 1750, q: 0.85, vol: 0.32 * v });
      this._noise({ dur: 0.24, freq: 520, q: 0.5, vol: 0.18 * v, type: "lowpass", delay: 0.03 });
      this._osc({ f0: 215, f1: 58, dur: 0.11, vol: 0.28 * v, type: "sawtooth" });
    }
  }

  playHitConfirm(headshot = false) {
    if (headshot) {
      // Iconic crisp tactical helmet-crack double chime
      this._noise({ dur: 0.05, freq: 3400, q: 1.6, vol: 0.22 });
      this._osc({ f0: 1850, f1: 2400, dur: 0.08, vol: 0.2, type: "sine" });
      this._osc({ f0: 2400, f1: 1600, dur: 0.1, vol: 0.16, type: "triangle", delay: 0.055 });
    } else {
      this._osc({ f0: 1150, f1: 780, dur: 0.055, vol: 0.16, type: "sine" });
    }
  }

  playKillChime(headshot = false) {
    this._osc({ f0: headshot ? 920 : 680, f1: headshot ? 1380 : 980, dur: 0.12, vol: 0.18, type: "triangle" });
  }

  playHitTaken() {
    this._osc({ f0: 140, f1: 48, dur: 0.16, vol: 0.26, type: "sawtooth" });
    this._noise({ dur: 0.1, freq: 480, q: 0.7, vol: 0.2, type: "lowpass" });
  }

  playReload() {
    this._osc({ f0: 620, f1: 380, dur: 0.06, vol: 0.12, type: "square" });
    this._osc({ f0: 460, f1: 820, dur: 0.07, vol: 0.13, type: "square", delay: 0.55 });
    this._osc({ f0: 980, f1: 680, dur: 0.08, vol: 0.14, type: "square", delay: 1.15 });
  }

  playPlateInsert() {
    this._noise({ dur: 0.16, freq: 900, q: 1.2, vol: 0.14 });
    this._osc({ f0: 320, f1: 560, dur: 0.12, vol: 0.14, type: "triangle", delay: 0.35 });
  }

  playWeaponSwap() {
    this._noise({ dur: 0.07, freq: 1800, q: 1.4, vol: 0.1 });
  }

  playExplosion() {
    this._noise({ dur: 0.85, freq: 340, q: 0.5, vol: 0.52, type: "lowpass" });
    this._osc({ f0: 95, f1: 24, dur: 0.72, vol: 0.44, type: "sawtooth" });
  }

  playRadioStart() {
    this._noise({ dur: 0.06, freq: 2400, q: 2.2, vol: 0.1 });
    this._osc({ f0: 1200, f1: 1200, dur: 0.05, vol: 0.1, type: "sine", delay: 0.04 });
  }

  playKillstreak(kind) {
    if (kind === "airstrike") {
      this._noise({ dur: 0.9, freq: 880, q: 1.1, vol: 0.25 });
      this._osc({ f0: 420, f1: 140, dur: 0.85, vol: 0.18, type: "sawtooth" });
    } else {
      this._osc({ f0: 880, f1: 1320, dur: 0.14, vol: 0.16, type: "sine" });
      this._osc({ f0: 1320, f1: 1760, dur: 0.18, vol: 0.16, type: "sine", delay: 0.12 });
    }
  }

  playMissionEnd(victory) {
    const seq = victory ? [440, 554, 659, 880] : [260, 220, 175];
    seq.forEach((f, idx) => {
      this._osc({ f0: f, f1: f * 0.99, dur: 0.26, vol: 0.18, type: "triangle", delay: idx * 0.13 });
    });
  }
}
