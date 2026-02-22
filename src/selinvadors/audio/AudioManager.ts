export type SfxId =
  | "ui"
  | "shoot"
  | "hit"
  | "explode"
  | "powerBuff"
  | "powerShield"
  | "powerHeal"
  | "powerAoE"
  | "powerFreeze"
  | "powerSuper"
  | "powerUltra"
  | "alarm"
  | "damage"
  | "pickup";

// Tiny WebAudio helper: no external assets needed, fully offline.
export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  muted = false;
  musicOn = true;
  sfxVolume = 0.22;
  musicVolume = 0.06;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const Ctx = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext | undefined;
    if (!Ctx) return;
    this.ctx = new Ctx();
    if (this.ctx.state === "suspended") void this.ctx.resume();
    if (this.musicOn) this.startMusic();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  sfx(id: SfxId) {
    if (this.muted) return;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Each SFX is a short oscillator envelope.
    switch (id) {
      case "ui":
        this.tone(now, 880, 0.04, "square", this.sfxVolume * 0.7);
        this.tone(now + 0.05, 1320, 0.035, "square", this.sfxVolume * 0.5);
        break;
      case "shoot":
        this.tone(now, 520, 0.03, "square", this.sfxVolume);
        this.tone(now + 0.02, 420, 0.025, "square", this.sfxVolume * 0.7);
        break;
      case "hit":
        this.tone(now, 180, 0.04, "sawtooth", this.sfxVolume * 0.9);
        break;
      case "explode":
        this.noise(now, 0.14, this.sfxVolume * 0.9);
        this.tone(now, 110, 0.12, "sine", this.sfxVolume * 0.35);
        break;
      case "powerBuff":
        this.tone(now, 330, 0.05, "triangle", this.sfxVolume * 0.8);
        this.tone(now + 0.06, 660, 0.07, "triangle", this.sfxVolume * 0.85);
        this.tone(now + 0.14, 990, 0.09, "triangle", this.sfxVolume * 0.75);
        break;
      case "powerShield":
        this.tone(now, 196, 0.10, "sine", this.sfxVolume * 0.6);
        this.tone(now + 0.04, 196 * 2, 0.10, "sine", this.sfxVolume * 0.45);
        this.noise(now + 0.02, 0.08, this.sfxVolume * 0.18);
        break;
      case "powerHeal":
        this.tone(now, 523, 0.06, "square", this.sfxVolume * 0.55);
        this.tone(now + 0.06, 659, 0.07, "square", this.sfxVolume * 0.55);
        this.tone(now + 0.13, 784, 0.09, "square", this.sfxVolume * 0.5);
        break;
      case "powerAoE":
        this.noise(now, 0.10, this.sfxVolume * 0.35);
        this.tone(now, 140, 0.14, "sawtooth", this.sfxVolume * 0.5);
        this.tone(now + 0.06, 210, 0.14, "sawtooth", this.sfxVolume * 0.45);
        break;
      case "powerFreeze":
        this.tone(now, 880, 0.06, "sine", this.sfxVolume * 0.35);
        this.tone(now + 0.03, 740, 0.12, "sine", this.sfxVolume * 0.45);
        this.tone(now + 0.10, 622, 0.16, "sine", this.sfxVolume * 0.45);
        break;
      case "powerSuper":
        // Big "special pickup" sting: rising cyber chirp + short noise hit.
        this.noise(now, 0.07, this.sfxVolume * 0.25);
        this.tone(now, 392, 0.06, "square", this.sfxVolume * 0.55);
        this.tone(now + 0.05, 523, 0.07, "square", this.sfxVolume * 0.60);
        this.tone(now + 0.11, 784, 0.09, "square", this.sfxVolume * 0.62);
        this.tone(now + 0.20, 1046, 0.10, "square", this.sfxVolume * 0.55);
        break;
      case "powerUltra":
        // Ultimate pickup: deeper impact + longer rising arc.
        this.noise(now, 0.10, this.sfxVolume * 0.30);
        this.tone(now, 110, 0.12, "sawtooth", this.sfxVolume * 0.35);
        this.tone(now + 0.04, 220, 0.14, "sawtooth", this.sfxVolume * 0.30);
        this.tone(now + 0.16, 440, 0.16, "triangle", this.sfxVolume * 0.40);
        this.tone(now + 0.30, 880, 0.18, "triangle", this.sfxVolume * 0.45);
        this.tone(now + 0.50, 1320, 0.18, "triangle", this.sfxVolume * 0.40);
        break;
      case "alarm":
        this.tone(now, 740, 0.08, "square", this.sfxVolume * 0.65);
        this.tone(now + 0.10, 622, 0.08, "square", this.sfxVolume * 0.65);
        this.tone(now + 0.20, 740, 0.08, "square", this.sfxVolume * 0.65);
        break;
      case "damage":
        this.noise(now, 0.10, this.sfxVolume * 0.8);
        this.tone(now + 0.02, 90, 0.10, "sine", this.sfxVolume * 0.35);
        break;
      case "pickup":
        this.tone(now, 988, 0.05, "square", this.sfxVolume * 0.6);
        this.tone(now + 0.05, 1319, 0.06, "square", this.sfxVolume * 0.6);
        break;
    }
  }

  private startMusic() {
    if (!this.ctx) return;
    if (this.musicTimer != null) return;
    if (this.muted) return;

    // Minimal cyber-ish arpeggio loop (minor-ish).
    const seq = [110, 131, 165, 196, 165, 131, 98, 110]; // A2-ish with variations
    let i = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.muted || !this.musicOn) return;
      const t = this.ctx.currentTime;
      const f = seq[i++ % seq.length];
      this.tone(t, f, 0.10, "triangle", this.musicVolume);
      this.tone(t, f * 2, 0.06, "sine", this.musicVolume * 0.6);
    }, 220);
  }

  private tone(at: number, freq: number, dur: number, type: OscillatorType, vol: number) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  }

  private noise(at: number, dur: number, vol: number) {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * dur);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0002, vol), at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(at);
    src.stop(at + dur + 0.02);
  }
}
