(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  const SETTINGS_KEY = "cloud_the_last_tempest_settings_v1";

  const DIFFICULTIES = {
    easy: { label: "Facile", damageTakenMult: 0.65, enemyHpMult: 0.8 },
    normal: { label: "Normal", damageTakenMult: 1.0, enemyHpMult: 1.0 },
    hard: { label: "Difficile", damageTakenMult: 1.45, enemyHpMult: 1.3 }
  };

  class SettingsSystem {
    constructor() {
      this.data = {
        heroType: "cloud", // "cloud" | "wizard_hat" | "star"
        sfxVolume: 0.85,
        musicVolume: 0.45,
        difficulty: "normal",
        particlesEnabled: true,
        screenShake: true
      };
      this.load();
    }

    load() {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            Object.assign(this.data, parsed);
          }
        }
      } catch (_err) {}
      this.apply();
    }

    save() {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.data));
      } catch (_err) {}
      this.apply();
      G.events.emit("settings_changed", this.data);
    }

    apply() {
      if (G.audio) {
        G.audio.sfxVolume = this.data.sfxVolume;
        G.audio.musicVolume = this.data.musicVolume;
      }
    }

    getDifficultyMods() {
      return DIFFICULTIES[this.data.difficulty] || DIFFICULTIES.normal;
    }
  }

  G.DIFFICULTIES = DIFFICULTIES;
  G.settings = new SettingsSystem();
})();
