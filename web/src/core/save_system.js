(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  const SAVE_KEY = "cloud_the_last_tempest_save_v2";

  class SaveSystem {
    save(state) {
      try {
        const payload = {
          version: 4,
          timestamp: Date.now(),
          currentLevel: state.currentLevel || 1,
          maxUnlockedLevel: state.maxUnlockedLevel || 1,
          completedLevels: state.completedLevels || [],
          heroType: state.player.heroType || "cloud",
          powerIndex: state.player.powerIndex || 0,
          powerLevels: state.player.powerLevels || {},
          hp: state.player.hp,
          maxHp: state.player.maxHp,
          hearts: state.player.hearts,
          maxHearts: state.player.maxHearts,
          potions: state.player.potions,
          gold: state.player.gold,
          crystals: state.player.crystals,
          kills: state.player.kills || 0
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
        return true;
      } catch (_err) {
        return false;
      }
    }

    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : null;
      } catch (_err) {
        return null;
      }
    }

    hasSave() {
      return !!this.load();
    }

    clear() {
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch (_err) {}
    }
  }

  G.saveSystem = new SaveSystem();
})();
