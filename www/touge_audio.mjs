// Apex Touge: Neon Drift — Procedural RPM Engine, Turbo Blow-Off Valve, Tire Screech & 146 BPM Eurobeat Synth!
function toGain(v) { return v <= 0.001 ? 0 : Math.pow(10, ((1 - v) * -36) / 20); }

export class TougeAudio {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.muted = false;
    this.master = 0.78;
    this.bgm = 0.36;
    this.sfx = 0.80;

    this._engOsc1 = null;
    this._engOsc2 = null;
    this._engGain = null;
    this._screechSrc = null;
    this._screechGain = null;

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
        const sr = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, sr * 2, sr);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  startEngine() {
    const ctx = this._ensure();
    if (!ctx || this._engOsc1) return;

    const engFlt = ctx.createBiquadFilter();
    engFlt.type = "lowpass";
    engFlt.frequency.value = 460;

    this._engGain = ctx.createGain();
    this._engGain.gain.value = 0.0001;

    this._engOsc1 = ctx.createOscillator();
    this._engOsc2 = ctx.createOscillator();
    this._engOsc1.type = "sawtooth";
    this._engOsc2.type = "triangle";
    this._engOsc1.frequency.value = 68;
    this._engOsc2.frequency.value = 136;

    this._engOsc1.connect(engFlt);
    this._engOsc2.connect(engFlt);
    engFlt.connect(this._engGain);
    this._engGain.connect(ctx.destination);
    this._engOsc1.start();
    this._engOsc2.start();

    // Continuous bandpass tire screech noise
    if (this.noiseBuf) {
      this._screechSrc = ctx.createBufferSource();
      this._screechSrc.buffer = this.noiseBuf;
      this._screechSrc.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1850;
      bp.Q.value = 3.2;
      this._screechGain = ctx.createGain();
      this._screechGain.gain.value = 0.0001;
      this._screechSrc.connect(bp);
      bp.connect(this._screechGain);
      this._screechGain.connect(ctx.destination);
      this._screechSrc.start();
    }
  }

  updateEngine(rpmNorm, driftIntensity) {
    if (!this.ctx || !this._engOsc1) return;
    const now = this.ctx.currentTime;
    const baseG = this.muted ? 0.0001 : toGain(this.master) * toGain(this.sfx);
    const freq = 58 + rpmNorm * 135;
    this._engOsc1.frequency.setTargetAtTime(freq, now, 0.04);
    this._engOsc2.frequency.setTargetAtTime(freq * 1.98, now, 0.04);
    this._engGain.gain.setTargetAtTime(Math.max(0.0001, baseG * 0.095), now, 0.06);

    if (this._screechGain) {
      const sg = Math.max(0.0001, baseG * driftIntensity * 0.09);
      this._screechGain.gain.setTargetAtTime(sg, now, 0.05);
    }
  }

  stopEngine() {
    try { this._engOsc1?.stop(); this._engOsc2?.stop(); this._screechSrc?.stop(); } catch {}
    this._engOsc1 = null;
    this._engOsc2 = null;
    this._engGain = null;
    this._screechSrc = null;
    this._screechGain = null;
  }

  setTheme(theme) {
    if (this._theme === theme) return;
    this._theme = theme;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    if (!theme || typeof window === "undefined") return;

    // 146 BPM Eurobeat-Inspired Touge Synth!
    const bass = [146.8, 293.7, 146.8, 293.7, 174.6, 349.2, 196.0, 392.0];
    const lead = [587.3, 659.2, 698.5, 880.0, 784.0, 698.5, 659.2, 587.3, 523.2, 587.3, 659.2, 784.0, 698.5, 659.2, 587.3, 440.0];
    const tempo = 205;
    this._step = 0;

    this._timer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const g = toGain(this.master) * toGain(this.bgm) * 0.11;
      if (g <= 0.0005) return;
      const now = this.ctx.currentTime;
      const st = this._step++;
      const dur = 0.17;

      // Octave-jumping Eurobeat synth bass
      const b = this.ctx.createOscillator();
      const bf = this.ctx.createBiquadFilter();
      const bg = this.ctx.createGain();
      b.type = "sawtooth";
      b.frequency.setValueAtTime(bass[st % bass.length], now);
      bf.type = "lowpass"; bf.frequency.value = 680;
      bg.gain.setValueAtTime(g * 1.2, now);
      bg.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      b.connect(bf); bf.connect(bg); bg.connect(this.ctx.destination);
      b.start(now); b.stop(now + dur + 0.02);

      // Supersaw lead melody
      if (st % 2 === 0) {
        const l = this.ctx.createOscillator();
        const lg = this.ctx.createGain();
        l.type = "square";
        l.frequency.setValueAtTime(lead[(st / 2) % lead.length], now);
        lg.gain.setValueAtTime(g * 0.45, now);
        lg.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.6);
        l.connect(lg); lg.connect(this.ctx.destination);
        l.start(now); l.stop(now + dur * 1.65);
      }

      // 4-on-the-floor kick
      if (st % 2 === 0) {
        const k = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        k.type = "sine";
        k.frequency.setValueAtTime(132, now);
        k.frequency.exponentialRampToValueAtTime(38, now + 0.09);
        kg.gain.setValueAtTime(g * 1.6, now);
        kg.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
        k.connect(kg); kg.connect(this.ctx.destination);
        k.start(now); k.stop(now + 0.12);
      }
    }, tempo);
  }

  _noise(dur, freq, q, scale) {
    const ctx = this._ensure();
    if (!ctx || !this.noiseBuf) return;
    const g = toGain(this.master) * toGain(this.sfx) * 0.35 * scale;
    if (g <= 0.0008) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass"; flt.frequency.value = freq; flt.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(g, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(flt); flt.connect(gain); gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.6); src.stop(now + dur + 0.02);
  }

  _tone(freq, dur, type, scale, slide = null) {
    const ctx = this._ensure();
    if (!ctx) return;
    const g = toGain(this.master) * toGain(this.sfx) * 0.42 * scale;
    if (g <= 0.0008) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), now + dur);
    gain.gain.setValueAtTime(g, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  }

  turboBov() { this._noise(0.18, 2800, 1.8, 0.55); }
  nitro() { this._tone(210, 0.38, "sawtooth", 0.85, 680); this._noise(0.45, 1100, 0.9, 0.85); }
  scrape() { this._noise(0.24, 1500, 1.1, 0.85); this._tone(120, 0.2, "sawtooth", 0.7, 40); }
  beep(go = false) { this._tone(go ? 880 : 440, go ? 0.34 : 0.14, "triangle", 0.75); }
  select() { this._tone(640, 0.10, "triangle", 0.5, 920); }
  finish() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this._tone(f, 0.22, "triangle", 0.65), i * 75)); }
}
