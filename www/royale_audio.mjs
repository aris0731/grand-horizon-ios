// Procedural WebAudio Tactical Battle Sound Engine (Zero external MP3s, 100% offline)
export class RoyaleAudio {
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
      const len = this.ctx.sampleRate * 1.2;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }

  setMuted(m) {
    this.muted = m;
  }

  _noiseBurst({ dur = 0.12, freq = 1200, q = 1.0, vol = 0.25, type = "bandpass" }) {
    if (this.muted || !this.ctx || !this.noiseBuf) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(freq, now);
    flt.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur);
  }

  _tone({ startFreq = 440, endFreq = 220, dur = 0.12, vol = 0.18, type = "triangle" }) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  playGunshot(code = "AR", volumeScale = 1.0) {
    const v = Math.max(0.04, Math.min(1, volumeScale));
    if (code === "SR") {
      this._noiseBurst({ dur: 0.32, freq: 720, q: 0.8, vol: 0.38 * v, type: "lowpass" });
      this._tone({ startFreq: 190, endFreq: 42, dur: 0.28, vol: 0.34 * v, type: "sawtooth" });
    } else if (code === "SG") {
      this._noiseBurst({ dur: 0.24, freq: 950, q: 0.6, vol: 0.36 * v, type: "lowpass" });
      this._tone({ startFreq: 145, endFreq: 38, dur: 0.2, vol: 0.32 * v, type: "square" });
    } else if (code === "SMG") {
      this._noiseBurst({ dur: 0.075, freq: 2100, q: 1.2, vol: 0.22 * v });
      this._tone({ startFreq: 260, endFreq: 85, dur: 0.065, vol: 0.16 * v, type: "square" });
    } else if (code === "DMR") {
      this._noiseBurst({ dur: 0.16, freq: 1350, q: 0.9, vol: 0.3 * v });
      this._tone({ startFreq: 220, endFreq: 60, dur: 0.14, vol: 0.24 * v, type: "sawtooth" });
    } else {
      // AR / LMG punchy crack
      this._noiseBurst({ dur: 0.11, freq: 1650, q: 1.0, vol: 0.26 * v });
      this._tone({ startFreq: 210, endFreq: 68, dur: 0.095, vol: 0.22 * v, type: "sawtooth" });
    }
  }

  playHitConfirm(headshot = false) {
    this._tone({
      startFreq: headshot ? 1560 : 980,
      endFreq: headshot ? 2100 : 720,
      dur: headshot ? 0.11 : 0.065,
      vol: 0.2,
      type: "sine",
    });
  }

  playKillChime() {
    this._tone({ startFreq: 660, endFreq: 880, dur: 0.11, vol: 0.2, type: "triangle" });
    setTimeout(() => this._tone({ startFreq: 990, endFreq: 1320, dur: 0.16, vol: 0.22, type: "triangle" }), 85);
  }

  playHitTaken() {
    this._tone({ startFreq: 160, endFreq: 62, dur: 0.14, vol: 0.22, type: "sawtooth" });
  }

  playExplosion() {
    this._noiseBurst({ dur: 0.65, freq: 420, q: 0.5, vol: 0.45, type: "lowpass" });
    this._tone({ startFreq: 110, endFreq: 28, dur: 0.58, vol: 0.38, type: "sawtooth" });
  }

  playReload() {
    this._tone({ startFreq: 520, endFreq: 340, dur: 0.07, vol: 0.14, type: "square" });
    setTimeout(() => this._tone({ startFreq: 420, endFreq: 680, dur: 0.08, vol: 0.15, type: "square" }), 220);
  }

  playPickup() {
    this._tone({ startFreq: 580, endFreq: 860, dur: 0.09, vol: 0.15, type: "triangle" });
  }

  playHeal() {
    this._tone({ startFreq: 420, endFreq: 740, dur: 0.28, vol: 0.14, type: "sine" });
  }

  playChuteOpen() {
    this._noiseBurst({ dur: 0.35, freq: 640, q: 0.7, vol: 0.24, type: "lowpass" });
  }

  playDropHorn() {
    this._tone({ startFreq: 240, endFreq: 210, dur: 0.48, vol: 0.16, type: "sawtooth" });
  }

  playAirdropOpen() {
    this._tone({ startFreq: 523, endFreq: 1046, dur: 0.25, vol: 0.22, type: "triangle" });
  }

  playVehicleStart() {
    this._tone({ startFreq: 85, endFreq: 165, dur: 0.26, vol: 0.2, type: "sawtooth" });
  }

  playFinish(victory) {
    const notes = victory ? [523, 659, 784, 1046] : [340, 290, 220];
    notes.forEach((f, i) => {
      setTimeout(() => this._tone({ startFreq: f, endFreq: f * 1.02, dur: 0.24, vol: 0.2, type: "triangle" }), i * 120);
    });
  }
}
