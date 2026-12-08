(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  const EXPLORE_NOTES = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0];
  const BOSS_NOTES = [196.0, 233.08, 293.66, 311.13, 261.63, 233.08, 196.0, 174.61];

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.sfxVolume = 0.85;
      this.musicVolume = 0.45;
      this.muted = false;
      this._musicTimer = 0;
      this._musicStep = 0;
      this._musicMode = "explore"; // "explore" | "boss"
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    setMusicMode(mode) {
      if (this._musicMode !== mode) {
        this._musicMode = mode;
        this._musicStep = 0;
      }
    }

    updateMusic(dt, paused) {
      if (paused || this.muted || this.musicVolume <= 0.02 || !this.ctx || this.ctx.state !== "running") return;
      this._musicTimer -= dt;
      if (this._musicTimer <= 0) {
        const isBoss = this._musicMode === "boss";
        this._musicTimer = isBoss ? 0.28 : 0.56;
        const notes = isBoss ? BOSS_NOTES : EXPLORE_NOTES;
        const f = notes[this._musicStep % notes.length];
        this._musicStep++;
        const vol = (isBoss ? 0.045 : 0.032) * this.musicVolume;
        const t0 = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = isBoss ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(Math.max(0.001, vol), t0 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + (isBoss ? 0.25 : 0.52));
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t0);
        osc.stop(t0 + (isBoss ? 0.27 : 0.55));
      }
    }

    tone(fStart, fEnd, duration, type = "sine", vol = 0.11, delay = 0) {
      if (this.muted || this.sfxVolume <= 0.01 || !this.ctx || this.ctx.state !== "running") return;
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, fStart), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, fEnd), t0 + duration);
      const finalVol = Math.max(0.001, vol * this.sfxVolume);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(finalVol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    }

    play(id) {
      switch (id) {
        case "jump": this.tone(320, 580, 0.11, "sine", 0.11); break;
        case "doubleJump": this.tone(460, 840, 0.13, "triangle", 0.11); break;
        case "land": this.tone(150, 75, 0.07, "triangle", 0.07); break;
        case "dodge": this.tone(640, 210, 0.14, "sawtooth", 0.08); break;
        case "transform": this.tone(380, 960, 0.19, "sine", 0.10); break;
        case "bounce": this.tone(220, 780, 0.18, "triangle", 0.13); break;
        case "orb":
          this.tone(660, 990, 0.10, "sine", 0.11);
          this.tone(990, 1320, 0.14, "sine", 0.10, 0.06);
          break;
        case "coin": this.tone(880, 1320, 0.07, "square", 0.06); break;
        case "heal": this.tone(440, 880, 0.18, "sine", 0.11); break;
        case "checkpoint":
          this.tone(440, 660, 0.14, "triangle", 0.10);
          this.tone(660, 880, 0.18, "sine", 0.10, 0.09);
          break;
        case "attack": this.tone(520, 260, 0.09, "triangle", 0.10); break;
        case "chargeAttack":
          this.tone(240, 680, 0.16, "sawtooth", 0.11);
          this.tone(680, 320, 0.18, "triangle", 0.10, 0.08);
          break;
        case "lightning":
          this.tone(1100, 180, 0.16, "sawtooth", 0.12);
          this.tone(840, 140, 0.14, "square", 0.08, 0.04);
          break;
        case "wind":
          this.tone(260, 520, 0.20, "sine", 0.10);
          this.tone(400, 220, 0.18, "triangle", 0.08, 0.07);
          break;
        case "rain":
          this.tone(760, 420, 0.14, "sine", 0.09);
          this.tone(920, 520, 0.12, "sine", 0.08, 0.07);
          break;
        case "ice": this.tone(980, 1460, 0.15, "triangle", 0.10); break;
        case "shield": this.tone(330, 660, 0.22, "sine", 0.11); break;
        case "tempest":
          this.tone(180, 80, 0.32, "sawtooth", 0.13);
          this.tone(920, 220, 0.26, "square", 0.09, 0.06);
          break;
        case "hitEnemy": this.tone(300, 120, 0.08, "square", 0.09); break;
        case "enemyDie": this.tone(360, 90, 0.18, "sawtooth", 0.10); break;
        case "playerHurt": this.tone(220, 95, 0.18, "sawtooth", 0.14); break;
        case "chest":
          this.tone(523, 659, 0.12, "triangle", 0.11);
          this.tone(784, 1046, 0.18, "triangle", 0.11, 0.10);
          break;
        case "victory":
          [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f * 1.02, 0.22, "triangle", 0.12, i * 0.11));
          break;
      }
    }
  }

  G.audio = new AudioManager();
})();
