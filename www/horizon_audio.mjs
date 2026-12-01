// Grand Horizon Commercial Adaptive Web Audio Engine
// Features: Multi-Voice Dynamic BGM (Lead + Bass + Percussion), LFO-Modulated Ambient Ocean Surf Bed,
// Layered Punchy Naval Cannons (Sub-Bass Thump + Noise Crack), Missile Whoosh, Water Splash, Boss Enrage Roar!

function toGain(v) { return v <= 0.001 ? 0 : Math.pow(10, ((1 - v) * -38) / 20); }

export class HorizonAudio {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.surfGain = null;
    this.muted = false;
    this.master = 0.78;
    this.bgm = 0.44;
    this.sfx = 0.82;
    this._timer = null;
    this._theme = null;
    this._step = 0;
  }

  _ensure() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== "undefined") {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this._buildNoiseBuffer();
        this._startOceanAmbience();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    this._syncSurfGain();
    return this.ctx;
  }

  _buildNoiseBuffer() {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr * 2, sr);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 3.2;
    }
    this.noiseBuf = buf;
  }

  _startOceanAmbience() {
    if (!this.ctx || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    // Gentle wave swell LFO modulating ocean surf filter frequency
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.surfGain = this.ctx.createGain();
    this._syncSurfGain();
    src.connect(filter);
    filter.connect(this.surfGain);
    this.surfGain.connect(this.ctx.destination);
    src.start();
  }

  _syncSurfGain() {
    if (!this.surfGain || !this.ctx) return;
    const g = this.muted ? 0 : toGain(this.master) * toGain(this.bgm) * 0.18;
    this.surfGain.gain.setTargetAtTime(g, this.ctx.currentTime, 0.12);
  }

  setVolumes({ master, bgm, sfx, muted } = {}) {
    if (typeof master === "number") this.master = master;
    if (typeof bgm === "number") this.bgm = bgm;
    if (typeof sfx === "number") this.sfx = sfx;
    if (typeof muted === "boolean") this.muted = muted;
    this._syncSurfGain();
  }

  setTheme(theme) {
    if (this._theme === theme) return;
    this._theme = theme;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    if (!theme || typeof window === "undefined") return;

    const themes = {
      adventure: {
        lead: [261.6, 329.6, 392.0, 523.2, 440.0, 392.0, 329.6, 293.7, 261.6, 392.0, 440.0, 493.9, 523.2, 392.0, 329.6, 261.6],
        bass: [130.8, 130.8, 196.0, 196.0, 174.6, 174.6, 146.8, 196.0],
        tempo: 280, wave: "triangle", kickMod: 4,
      },
      arena: {
        lead: [329.6, 392.0, 440.0, 523.2, 587.3, 523.2, 440.0, 392.0, 329.6, 440.0, 523.2, 659.2, 587.3, 523.2, 440.0, 392.0],
        bass: [164.8, 196.0, 220.0, 196.0, 146.8, 174.6, 196.0, 246.9],
        tempo: 215, wave: "square", kickMod: 2,
      },
      boss: {
        lead: [146.8, 174.6, 220.0, 207.6, 146.8, 261.6, 220.0, 196.0, 146.8, 174.6, 233.1, 220.0, 293.7, 261.6, 220.0, 174.6],
        bass: [73.4, 73.4, 87.3, 82.4, 73.4, 110.0, 98.0, 82.4],
        tempo: 195, wave: "sawtooth", kickMod: 2,
      },
    };
    const cfg = themes[theme] || themes.adventure;
    this._step = 0;

    this._timer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const g = toGain(this.master) * toGain(this.bgm) * 0.11;
      if (g <= 0.0005) return;
      const now = this.ctx.currentTime;
      const step = this._step++;
      const dur = (cfg.tempo / 1000) * 0.88;

      // 1. Melodic Lead Voice
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = cfg.wave;
      osc.frequency.setValueAtTime(cfg.lead[step % cfg.lead.length], now);
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(theme === "boss" ? 1150 : 1450, now);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(g, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + dur);
      osc.connect(flt); flt.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);

      // 2. Warm Bassline Voice (every 2 steps)
      if (step % 2 === 0) {
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = "sine";
        bOsc.frequency.setValueAtTime(cfg.bass[(step / 2) % cfg.bass.length], now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(g * 1.45, now + 0.02);
        bGain.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.7);
        bOsc.connect(bGain); bGain.connect(this.ctx.destination);
        bOsc.start(now); bOsc.stop(now + dur * 1.75);
      }

      // 3. Punchy Kick Drum Percussion on downbeats
      if (step % cfg.kickMod === 0) {
        const kOsc = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kOsc.type = "sine";
        kOsc.frequency.setValueAtTime(118, now);
        kOsc.frequency.exponentialRampToValueAtTime(36, now + 0.11);
        kGain.gain.setValueAtTime(g * 1.8, now);
        kGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);
        kOsc.connect(kGain); kGain.connect(this.ctx.destination);
        kOsc.start(now); kOsc.stop(now + 0.14);
      }
    }, cfg.tempo);
  }

  _t(freq, dur, type, scale, slide = null) {
    const ctx = this._ensure();
    if (!ctx) return;
    const g = toGain(this.master) * toGain(this.sfx) * 0.44 * scale;
    if (g <= 0.0008) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * (1 + (Math.random() - 0.5) * 0.05), now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(28, slide), now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(g, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  }

  _noiseBurst(dur, cutoff, scale, q = 1.0) {
    const ctx = this._ensure();
    if (!ctx || !this.noiseBuf) return;
    const g = toGain(this.master) * toGain(this.sfx) * 0.52 * scale;
    if (g <= 0.0008) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(cutoff, now);
    flt.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(g, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(flt); flt.connect(gain); gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.8); src.stop(now + dur + 0.02);
  }

  // Layered punchy naval artillery (sub-bass thump + cannon crack!)
  cannon() {
    this._t(145, 0.24, "sawtooth", 0.78, 38);
    this._t(72, 0.28, "sine", 0.9, 28);
    this._noiseBurst(0.22, 1600, 0.75);
  }
  missile() {
    this._t(260, 0.30, "triangle", 0.55, 820);
    this._noiseBurst(0.32, 2400, 0.55, 1.8);
  }
  ciws() { this._t(680, 0.07, "square", 0.35, 320); }
  splash() { this._noiseBurst(0.26, 950, 0.42); }
  boom() {
    this._t(92, 0.44, "sawtooth", 0.95, 24);
    this._t(55, 0.50, "sine", 1.0, 20);
    this._noiseBurst(0.45, 900, 0.95);
  }
  crash() {
    // Metallic hull crunch + heavy low thud + scrape burst
    this._t(110, 0.32, "sawtooth", 0.9, 32);
    this._t(310, 0.18, "square", 0.55, 140);
    this._noiseBurst(0.32, 1850, 0.92, 1.4);
  }
  bossRoar() {
    this._t(110, 0.75, "sawtooth", 0.95, 42);
    this._t(84, 0.80, "triangle", 0.9, 34);
    this._noiseBurst(0.65, 650, 0.75);
  }
  itemBox() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this._t(f, 0.12, "triangle", 0.65), i * 48)); }
  boostRing() { this._t(340, 0.32, "sine", 0.72, 1240); }
  ultimate() {
    this._t(180, 0.48, "sawtooth", 0.95, 58);
    this._noiseBurst(0.38, 1800, 0.8);
    [440, 554, 659, 880, 1175].forEach((f, i) => setTimeout(() => this._t(f, 0.24, "triangle", 0.72), i * 52));
  }
  thunder() {
    this._t(920, 0.34, "sawtooth", 0.88, 52);
    this._noiseBurst(0.42, 2600, 0.85);
  }
  victory() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => setTimeout(() => this._t(f, 0.26, "triangle", 0.68), i * 82)); }
}
