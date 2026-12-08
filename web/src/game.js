(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  function bootstrap() {
    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.imageSmoothingEnabled = false;

    const titleOverlay = document.getElementById("title-overlay");
    const mapOverlay = document.getElementById("map-overlay");
    const pauseOverlay = document.getElementById("pause-overlay");
    const settingsOverlay = document.getElementById("settings-overlay");
    const creditsOverlay = document.getElementById("credits-overlay");
    const levelClearOverlay = document.getElementById("level-clear-overlay");
    const gameoverOverlay = document.getElementById("gameover-overlay");
    const victoryOverlay = document.getElementById("victory-overlay");
    const saveStatusEl = document.getElementById("save-status");

    const HERO_ANIMS = {
      cloud: G.pixelArt.createHeroAnims("cloud"),
      wizard_hat: G.pixelArt.createHeroAnims("wizard_hat"),
      star: G.pixelArt.createHeroAnims("star")
    };
    const enemySprites = G.pixelArt.buildEnemySprites();

    const world = new G.WorldManager(G.pixelArt, canvas.width, canvas.height);
    const initialHero = G.settings.data.heroType || "cloud";
    const player = new G.PlayerController(HERO_ANIMS[initialHero], initialHero);
    const abilities = new G.AbilitySystem();
    const enemySystem = new G.EnemySystem(enemySprites);
    const ui = new G.UIManager(canvas, ctx, G.pixelArt);

    let inTitle = true;
    let paused = true;
    let returnTarget = "title";
    let currentLevel = 1;
    let maxUnlockedLevel = 1;
    let completedLevels = new Set();
    let lastInput = null;

    function renderHeroPreviews() {
      document.querySelectorAll(".hero-preview").forEach((c) => {
        const type = c.dataset.hero;
        const pctx = c.getContext("2d");
        pctx.imageSmoothingEnabled = false;
        pctx.clearRect(0, 0, c.width, c.height);
        pctx.drawImage(HERO_ANIMS[type].idle.frames[0], 0, 0, c.width, c.height);
      });
      document.querySelectorAll(".hero-card").forEach((card) => {
        card.classList.toggle("selected", card.dataset.hero === G.settings.data.heroType);
      });
    }

    function selectHero(heroType) {
      if (!HERO_ANIMS[heroType]) return;
      G.settings.data.heroType = heroType;
      G.settings.save();
      player.setHero(heroType, HERO_ANIMS[heroType]);
      renderHeroPreviews();
      refreshPauseWorkshop();
      G.audio.play("transform");
    }

    function startLevel(levelNum, preservePlayerStats = true) {
      currentLevel = Math.max(1, Math.min(36, levelNum));
      const data = G.getLevelData(currentLevel);
      world.loadLevel(data);
      abilities.reset();

      if (!preservePlayerStats) {
        const hero = G.settings.data.heroType || "cloud";
        player.setHero(hero, HERO_ANIMS[hero]);
        player.reset(data.spawnPos);
      } else {
        player.x = data.spawnPos.x;
        player.y = data.spawnPos.y;
        player.vx = 0;
        player.vy = 0;
        player.hp = Math.min(player.maxHp, player.hp + 30);
        player.energy = player.maxEnergy;
      }

      enemySystem.loadFromLevel(data, false);
      inTitle = false;
      paused = false;
      [titleOverlay, mapOverlay, pauseOverlay, settingsOverlay, creditsOverlay, levelClearOverlay, gameoverOverlay, victoryOverlay]
        .forEach((el) => el.classList.remove("visible"));
    }

    function buildLevelMapGrid() {
      const container = document.getElementById("worlds-map-grid");
      if (!container) return;
      container.innerHTML = "";
      G.WORLDS.forEach((w, wIdx) => {
        const row = document.createElement("div");
        row.className = "world-map-row";
        const title = document.createElement("div");
        title.className = "world-map-title";
        title.textContent = w.name;
        row.appendChild(title);

        const btns = document.createElement("div");
        btns.className = "world-map-levels";
        for (let l = 1; l <= 6; l++) {
          const lvlNum = wIdx * 6 + l;
          const btn = document.createElement("button");
          const unlocked = lvlNum <= maxUnlockedLevel;
          const done = completedLevels.has(lvlNum);
          const isBoss = l === 6;
          btn.textContent = `${lvlNum}${isBoss ? " ☠" : ""}${done ? " ★" : ""}`;
          btn.title = G.getLevelData(lvlNum).name;
          btn.disabled = !unlocked;
          if (lvlNum === currentLevel && !inTitle) btn.classList.add("selected");
          btn.onclick = () => {
            G.audio.unlock();
            startLevel(lvlNum, !inTitle);
          };
          btns.appendChild(btn);
        }
        row.appendChild(btns);
        container.appendChild(row);
      });
    }

    function refreshPauseWorkshop() {
      const resEl = document.getElementById("workshop-res");
      if (resEl) {
        resEl.textContent = `Niv.${currentLevel}/36 · Or: ${player.gold} · Cristaux: ${player.crystals} · Potions: ${player.potions}/${player.maxPotions}`;
      }
      const listEl = document.getElementById("power-upgrades-list");
      if (listEl) {
        listEl.innerHTML = "";
        G.POWERS.forEach((pwr) => {
          const lvl = player.powerLevels[pwr.id] || 1;
          const cost = lvl * 3;
          const row = document.createElement("div");
          row.className = "upgrade-row";
          const label = document.createElement("span");
          label.textContent = `${pwr.name} (${pwr.abilityName}) — Nv.${lvl}/3`;
          label.style.color = pwr.color;
          const btn = document.createElement("button");
          btn.textContent = lvl >= 3 ? "MAX" : `Améliorer (${cost} Crist.)`;
          btn.disabled = lvl >= 3 || player.crystals < cost;
          btn.onclick = () => {
            if (player.upgradePower(pwr.id)) refreshPauseWorkshop();
          };
          row.appendChild(label);
          row.appendChild(btn);
          listEl.appendChild(row);
        });
      }
      document.querySelectorAll(".pause-hero-btn").forEach((b) => {
        b.classList.toggle("selected", b.dataset.hero === player.heroType);
      });
    }

    function syncSettingsControls() {
      document.getElementById("opt-sfx").value = Math.round(G.settings.data.sfxVolume * 100);
      document.getElementById("opt-music").value = Math.round(G.settings.data.musicVolume * 100);
      document.getElementById("opt-difficulty").value = G.settings.data.difficulty;
      document.getElementById("opt-particles").checked = !!G.settings.data.particlesEnabled;
      document.getElementById("opt-shake").checked = !!G.settings.data.screenShake;
      document.getElementById("opt-sfx-val").textContent = `${Math.round(G.settings.data.sfxVolume * 100)}%`;
      document.getElementById("opt-music-val").textContent = `${Math.round(G.settings.data.musicVolume * 100)}%`;
    }

    function loadSavedGame() {
      const saved = G.saveSystem.load();
      if (!saved) {
        startLevel(1, false);
        return;
      }
      const hero = saved.heroType || G.settings.data.heroType || "cloud";
      player.setHero(hero, HERO_ANIMS[hero]);
      maxUnlockedLevel = saved.maxUnlockedLevel || 1;
      completedLevels = new Set(saved.completedLevels || []);
      currentLevel = saved.currentLevel || 1;

      const data = G.getLevelData(currentLevel);
      player.reset(data.spawnPos);
      player.powerIndex = saved.powerIndex || 0;
      if (saved.powerLevels) Object.assign(player.powerLevels, saved.powerLevels);
      player.maxHp = saved.maxHp || 100;
      player.hp = saved.hp || player.maxHp;
      player.maxHearts = saved.maxHearts || 5;
      player.hearts = saved.hearts !== undefined ? saved.hearts : 5;
      if (player.hearts <= 0) player.hearts = 5;
      player.potions = saved.potions !== undefined ? saved.potions : 2;
      player.gold = saved.gold || 0;
      player.crystals = saved.crystals || 0;
      player.kills = saved.kills || 0;

      startLevel(currentLevel, true);
      world.addBanner(`Partie chargée — Niveau ${currentLevel}/36`, 2.2);
    }

    function saveProgress() {
      G.saveSystem.save({
        currentLevel,
        maxUnlockedLevel,
        completedLevels: Array.from(completedLevels),
        player
      });
    }

    G.events.on("toggle_pause", () => {
      if (inTitle || victoryOverlay.classList.contains("visible") || levelClearOverlay.classList.contains("visible") || gameoverOverlay.classList.contains("visible")) return;
      if (settingsOverlay.classList.contains("visible") || mapOverlay.classList.contains("visible")) {
        settingsOverlay.classList.remove("visible");
        mapOverlay.classList.remove("visible");
        pauseOverlay.classList.add("visible");
        return;
      }
      paused = !paused;
      pauseOverlay.classList.toggle("visible", paused);
      if (paused) refreshPauseWorkshop();
      if (saveStatusEl) saveStatusEl.textContent = G.saveSystem.hasSave() ? "Sauvegarde locale prête" : "";
    });

    G.events.on("reset_game", () => {
      if (gameoverOverlay.classList.contains("visible")) {
        startLevel(1, false);
      } else if (!inTitle) {
        startLevel(currentLevel, true);
      }
    });
    G.events.on("autosave_requested", saveProgress);

    G.events.on("game_over", () => {
      paused = true;
      G.audio.play("enemyDie");
      G.saveSystem.clear();
      maxUnlockedLevel = 1;
      completedLevels.clear();
      currentLevel = 1;
      btnContinueTitle.disabled = true;
      document.getElementById("gameover-stats").textContent =
        `Vous avez perdu vos 5 cœurs au Niveau ${world.levelNum}/36 · Ennemis vaincus: ${player.kills}`;
      gameoverOverlay.classList.add("visible");
    });

    G.events.on("level_completed", (clearedLvl) => {
      paused = true;
      player.setAnim("victory");
      G.audio.play("victory");
      completedLevels.add(clearedLvl);
      if (clearedLvl >= maxUnlockedLevel && clearedLvl < 36) {
        maxUnlockedLevel = clearedLvl + 1;
      }
      saveProgress();

      if (clearedLvl >= 36) {
        document.getElementById("victory-stats").textContent =
          `Tous les 36 niveaux complétés ! Ennemis vaincus: ${player.kills} · Or: ${player.gold} · Cristaux: ${player.crystals}`;
        victoryOverlay.classList.add("visible");
      } else {
        const nextData = G.getLevelData(clearedLvl + 1);
        document.getElementById("level-clear-title").textContent = `NIVEAU ${clearedLvl}/36 TERMINÉ !`;
        document.getElementById("level-clear-info").textContent =
          `Prochain niveau : ${nextData.world.name} — ${nextData.name} | Or: ${player.gold} · Cristaux: ${player.crystals}`;
        levelClearOverlay.classList.add("visible");
      }
    });

    // Boutons Menu Principal
    document.querySelectorAll(".hero-card").forEach((card) => {
      card.addEventListener("click", () => selectHero(card.dataset.hero));
    });
    const btnContinueTitle = document.getElementById("btn-title-continue");
    btnContinueTitle.disabled = !G.saveSystem.hasSave();

    document.getElementById("btn-title-new").addEventListener("click", () => {
      G.audio.unlock();
      maxUnlockedLevel = 1;
      completedLevels.clear();
      startLevel(1, false);
    });
    btnContinueTitle.addEventListener("click", () => {
      G.audio.unlock();
      loadSavedGame();
    });
    document.getElementById("btn-title-map").addEventListener("click", () => {
      returnTarget = "title";
      titleOverlay.classList.remove("visible");
      buildLevelMapGrid();
      mapOverlay.classList.add("visible");
    });
    document.getElementById("btn-title-settings").addEventListener("click", () => {
      returnTarget = "title";
      titleOverlay.classList.remove("visible");
      syncSettingsControls();
      settingsOverlay.classList.add("visible");
    });
    document.getElementById("btn-title-credits").addEventListener("click", () => {
      titleOverlay.classList.remove("visible");
      creditsOverlay.classList.add("visible");
    });
    document.getElementById("btn-credits-back").addEventListener("click", () => {
      creditsOverlay.classList.remove("visible");
      titleOverlay.classList.add("visible");
    });

    // Boutons Carte des 36 Niveaux
    document.getElementById("btn-map-back").addEventListener("click", () => {
      mapOverlay.classList.remove("visible");
      if (returnTarget === "pause") pauseOverlay.classList.add("visible");
      else titleOverlay.classList.add("visible");
    });

    // Onglets Pause
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.tab).classList.add("active");
        refreshPauseWorkshop();
      });
    });

    document.querySelectorAll(".pause-hero-btn").forEach((b) => {
      b.addEventListener("click", () => selectHero(b.dataset.hero));
    });
    document.getElementById("btn-buy-potion").addEventListener("click", () => {
      if (player.gold >= 10 && player.potions < player.maxPotions) {
        player.gold -= 10;
        player.potions++;
        G.audio.play("coin");
        refreshPauseWorkshop();
      }
    });

    document.getElementById("btn-resume").addEventListener("click", () => {
      paused = false;
      pauseOverlay.classList.remove("visible");
    });
    document.getElementById("btn-save").addEventListener("click", () => {
      saveProgress();
      btnContinueTitle.disabled = false;
      if (saveStatusEl) saveStatusEl.textContent = "Partie sauvegardée !";
    });
    document.getElementById("btn-load").addEventListener("click", loadSavedGame);
    document.getElementById("btn-pause-map").addEventListener("click", () => {
      returnTarget = "pause";
      pauseOverlay.classList.remove("visible");
      buildLevelMapGrid();
      mapOverlay.classList.add("visible");
    });
    document.getElementById("btn-pause-settings").addEventListener("click", () => {
      returnTarget = "pause";
      pauseOverlay.classList.remove("visible");
      syncSettingsControls();
      settingsOverlay.classList.add("visible");
    });
    document.getElementById("btn-to-title").addEventListener("click", () => {
      paused = true;
      inTitle = true;
      pauseOverlay.classList.remove("visible");
      btnContinueTitle.disabled = !G.saveSystem.hasSave();
      renderHeroPreviews();
      titleOverlay.classList.add("visible");
    });

    // Transition Niveau suivant
    document.getElementById("btn-next-level").addEventListener("click", () => {
      startLevel(currentLevel + 1, true);
    });
    document.getElementById("btn-clear-map").addEventListener("click", () => {
      returnTarget = "title";
      levelClearOverlay.classList.remove("visible");
      buildLevelMapGrid();
      mapOverlay.classList.add("visible");
    });

    // Paramètres
    document.getElementById("opt-sfx").addEventListener("input", (e) => {
      G.settings.data.sfxVolume = Number(e.target.value) / 100;
      document.getElementById("opt-sfx-val").textContent = `${e.target.value}%`;
      G.settings.save();
    });
    document.getElementById("opt-music").addEventListener("input", (e) => {
      G.settings.data.musicVolume = Number(e.target.value) / 100;
      document.getElementById("opt-music-val").textContent = `${e.target.value}%`;
      G.settings.save();
    });
    document.getElementById("opt-difficulty").addEventListener("change", (e) => {
      G.settings.data.difficulty = e.target.value;
      G.settings.save();
    });
    document.getElementById("opt-particles").addEventListener("change", (e) => {
      G.settings.data.particlesEnabled = e.target.checked;
      G.settings.save();
    });
    document.getElementById("opt-shake").addEventListener("change", (e) => {
      G.settings.data.screenShake = e.target.checked;
      G.settings.save();
    });
    document.getElementById("btn-settings-back").addEventListener("click", () => {
      settingsOverlay.classList.remove("visible");
      if (returnTarget === "pause") pauseOverlay.classList.add("visible");
      else titleOverlay.classList.add("visible");
    });

    document.getElementById("btn-gameover-restart").addEventListener("click", () => {
      G.audio.unlock();
      maxUnlockedLevel = 1;
      completedLevels.clear();
      startLevel(1, false);
    });
    document.getElementById("btn-gameover-title").addEventListener("click", () => {
      gameoverOverlay.classList.remove("visible");
      paused = true;
      inTitle = true;
      btnContinueTitle.disabled = true;
      renderHeroPreviews();
      titleOverlay.classList.add("visible");
    });

    document.getElementById("btn-replay").addEventListener("click", () => startLevel(1, false));

    G.input.bind();
    const initSave = G.saveSystem.load();
    if (initSave) {
      maxUnlockedLevel = initSave.maxUnlockedLevel || 1;
      completedLevels = new Set(initSave.completedLevels || []);
    }
    renderHeroPreviews();
    syncSettingsControls();
    enemySystem.loadFromLevel(world.levelData, false);
    titleOverlay.classList.add("visible");

    let lastTs = performance.now();
    let acc = 0;
    const STEP = 1 / 60;

    function loop(ts) {
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;
      acc += dt;

      while (acc >= STEP) {
        if (!paused && !inTitle) {
          if (world.hitstopTimer > 0) {
            world.hitstopTimer = Math.max(0, world.hitstopTimer - STEP);
          } else {
            lastInput = G.input.poll(STEP);
            player.update(STEP, lastInput, world);
            abilities.update(STEP, lastInput, player, enemySystem, world);
            enemySystem.update(STEP, player, world);
            world.update(STEP, player);
            G.audio.setMusicMode(enemySystem.getActiveMiniBoss(player) ? "boss" : "explore");
          }
        }
        G.audio.updateMusic(STEP, paused || inTitle);
        G.input.endFrame();
        acc -= STEP;
      }

      ui.render(world, player, abilities, enemySystem, lastInput);
      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

  window.addEventListener("DOMContentLoaded", bootstrap);
})();
