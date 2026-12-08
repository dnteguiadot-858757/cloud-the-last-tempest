(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  const WORLD_TOP = -240;
  const WORLD_BOTTOM = 330;

  class WorldManager {
    constructor(pixelArt, W, H) {
      this.pixelArt = pixelArt;
      this.W = W;
      this.H = H;
      this.WORLD_WIDTH = 2400;
      this.WORLD_TOP = WORLD_TOP;
      this.WORLD_BOTTOM = WORLD_BOTTOM;

      this.farPeaksImg = pixelArt.makeFarPeaksStrip(W);
      this.midHillsImg = pixelArt.makeMidHillsStrip(W);
      this.treeBig = pixelArt.makeTreeSprite(1.25, "green");
      this.treeMed = pixelArt.makeTreeSprite(0.95, "green");
      this.treeGlow = pixelArt.makeTreeSprite(1.15, "violet");
      this.archImg = pixelArt.makeArchSprite();
      this.crateImg = pixelArt.makeCrateSprite();

      this.levelNum = 1;
      this.worldTheme = G.WORLDS[0];
      this.currentFriction = 1.0;
      this.hitstopTimer = 0;
      this.loadLevel(G.getLevelData(1));
    }

    loadLevel(levelData) {
      this.levelData = levelData;
      this.levelNum = levelData.levelNum;
      this.worldTheme = levelData.world;
      this.worldId = levelData.world.id;
      this.WORLD_WIDTH = levelData.worldWidth;
      this.currentFriction = levelData.world.friction || 1.0;
      this.isBossLevel = !!levelData.isBossLevel;
      this.farPeaksImg = this.pixelArt.makeFarPeaksStrip(this.W, this.worldTheme);
      this.midHillsImg = this.pixelArt.makeMidHillsStrip(this.W, this.worldTheme);
      this.treeBig = this.pixelArt.makeTreeSprite(1.25, this.worldTheme.treePalette || "green");
      this.treeMed = this.pixelArt.makeTreeSprite(0.95, this.worldTheme.treePalette || "green");
      this.treeGlow = this.pixelArt.makeTreeSprite(1.15, this.worldTheme.glowPalette || "violet");
      this.sanctuaryPos = { ...levelData.sanctuaryPos };
      this.respawnPos = { ...levelData.spawnPos };

      this.skyDayImg = this.pixelArt.makeSkyStrip(this.W, this.H, "day", this.worldTheme);
      this.skyDuskImg = this.pixelArt.makeSkyStrip(this.W, this.H, "dusk", this.worldTheme);

      this.platforms = levelData.platforms.map((p) => ({
        ...p,
        tex: this.pixelArt.makePlatformCanvas(p.w, p.h, p.style, this.worldTheme, p.x)
      }));

      this.movingPlatforms = (levelData.movingPlatforms || []).map((m) => ({
        ...m,
        dir: 1,
        dx: 0,
        dy: 0,
        tex: this.pixelArt.makePlatformCanvas(m.w, m.h, "moving", this.worldTheme, m.x)
      }));

      this.crumblingPlatforms = (levelData.crumblingPlatforms || []).map((c) => ({
        ...c,
        isCrumble: true,
        state: "idle",
        timer: 0,
        hidden: false,
        tex: this.pixelArt.makePlatformCanvas(c.w, c.h, "crumble", this.worldTheme, c.x)
      }));

      this.spikes = (levelData.spikes || []).map((s) => ({
        ...s,
        h: 8,
        tex: this.pixelArt.makeSpikesSprite(s.w)
      }));

      this.winds = (levelData.winds || []).map((w) => ({ ...w }));
      this.mushrooms = (levelData.mushrooms || []).map((m) => ({ ...m, squash: 0 }));
      this.crates = (levelData.crates || []).map((c) => ({ ...c, broken: false }));
      this.chests = (levelData.chests || []).map((c) => ({ ...c, opened: false }));
      this.orbs = (levelData.orbs || []).map((o, idx) => ({ ...o, collected: false, phase: idx * 0.7 }));
      this.checkpoints = (levelData.checkpoints || []).map((c) => ({ ...c }));
      this.props = (levelData.props || []).map((p) => ({ ...p }));
      this.waterfalls = (levelData.waterfalls || []).map((w) => ({ ...w }));

      this.flora = [];
      this.vines = [];
      this.platforms.forEach((p, idx) => {
        if (p.style !== "bridge") {
          for (let gx = p.x + 8; gx < p.x + p.w - 8; gx += 14) {
            this.flora.push({ x: gx, y: p.y, kind: (gx + idx * 7) % 5 });
          }
          if (p.h < 60) {
            for (let vx = p.x + 12; vx < p.x + p.w - 12; vx += 26) {
              this.vines.push({ x: vx, y: p.y + p.h, len: 10 + ((vx + idx) % 16) });
            }
          }
        }
      });

      this.bgClouds = Array.from({ length: 10 }, (_, i) => ({
        x: i * 260 + (i % 3) * 35,
        y: 22 + (i * 37) % 95,
        w: 38 + (i % 4) * 14,
        h: 11 + (i % 3) * 3,
        speed: 3.5 + (i % 3) * 1.8
      }));

      this.loots = [];
      this.particles = [];
      this.ghosts = [];
      this.weatherParticles = Array.from({ length: 65 }, () => ({
        x: Math.random() * this.WORLD_WIDTH,
        y: Math.random() * 240,
        phase: Math.random() * Math.PI * 2,
        speed: 18 + Math.random() * 30
      }));

      this.cam = { x: this.respawnPos.x, y: this.respawnPos.y - 20, lookAhead: 0, shake: 0, shakeDur: 0, shakeTimer: 0 };
      this.bannerText = `${levelData.world.name} — ${levelData.name}`;
      this.bannerTimer = 2.8;
      this.miniBossDefeated = false;
      this.levelCompleted = false;
      this.hitstopTimer = 0;
    }

    getCollidables() {
      return [...this.platforms, ...this.movingPlatforms, ...this.crumblingPlatforms];
    }

    triggerHitstop(duration) {
      this.hitstopTimer = Math.max(this.hitstopTimer, duration);
    }

    addBanner(text, duration = 2.1) {
      this.bannerText = text;
      this.bannerTimer = duration;
    }

    shake(intensity, duration) {
      if (G.settings && !G.settings.data.screenShake) return;
      this.cam.shake = Math.max(this.cam.shake, intensity);
      this.cam.shakeDur = Math.max(0.05, duration);
      this.cam.shakeTimer = this.cam.shakeDur;
    }

    spawnLoot(x, y, goldCount, crystalCount, forceHeal = false) {
      for (let i = 0; i < goldCount; i++) {
        this.loots.push({ kind: "gold", x, y, vx: (Math.random() - 0.5) * 90, vy: -95 - Math.random() * 65, life: 16.0 });
      }
      for (let i = 0; i < crystalCount; i++) {
        this.loots.push({ kind: "crystal", x, y, vx: (Math.random() - 0.5) * 80, vy: -110 - Math.random() * 60, life: 18.0 });
      }
      if (forceHeal || Math.random() < 0.28) {
        this.loots.push({ kind: "heal", x, y, vx: (Math.random() - 0.5) * 40, vy: -90, life: 14.0 });
      }
    }

    onMiniBossDefeated(_enemy, player) {
      this.miniBossDefeated = true;
      player.maxHp += 15;
      player.hp = player.maxHp;
      this.addBanner(`Boss vaincu ! ${this.worldTheme.rewardPower} renforcé (+15 PV Max)`, 3.2);
      G.events.emit("autosave_requested");
    }

    update(dt, player) {
      if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);

      // Plateformes mobiles
      for (const mp of this.movingPlatforms) {
        const oldX = mp.x, oldY = mp.y;
        if (mp.axis === "x") {
          mp.x += mp.dir * mp.speed * dt;
          if (mp.x >= mp.max) { mp.x = mp.max; mp.dir = -1; }
          else if (mp.x <= mp.min) { mp.x = mp.min; mp.dir = 1; }
        } else {
          mp.y += mp.dir * mp.speed * dt;
          if (mp.y >= mp.max) { mp.y = mp.max; mp.dir = -1; }
          else if (mp.y <= mp.min) { mp.y = mp.min; mp.dir = 1; }
        }
        mp.dx = mp.x - oldX;
        mp.dy = mp.y - oldY;
      }

      // Plateformes friables
      for (const cp of this.crumblingPlatforms) {
        if (cp.state === "shaking") {
          cp.timer -= dt;
          if (cp.timer <= 0) {
            cp.state = "broken";
            cp.hidden = true;
            cp.timer = 2.6;
            player.spawnBurst(this.particles, cp.x + cp.w * 0.5, cp.y, 6, "#c9a37d");
          }
        } else if (cp.state === "broken") {
          cp.timer -= dt;
          if (cp.timer <= 0) {
            cp.state = "idle";
            cp.hidden = false;
          }
        }
      }

      // Pièges à pics
      for (const sp of this.spikes) {
        if (player.x + 6 > sp.x && player.x - 6 < sp.x + sp.w &&
            player.y + 7 > sp.y + 1 && player.y - 6 < sp.y + sp.h) {
          player.takeDamage(16 + this.worldTheme.id.length % 5, sp.x + sp.w * 0.5, this);
        }
      }

      // Champignons rebondisseurs
      for (const m of this.mushrooms) {
        if (m.squash > 0) m.squash = Math.max(0, m.squash - dt * 4);
        if (Math.abs(player.x - m.x) < 15 && Math.abs((player.y + 7) - (m.y - 6)) < 11 && player.vy >= -20) {
          player.vy = m.power;
          player.canDoubleJump = true;
          player.canAirDodge = true;
          player.glideFuel = player.CFG.glideMaxFuel;
          player.scaleX = 0.78;
          player.scaleY = 1.28;
          m.squash = 1;
          player.enterState("Fall", {}, this.particles);
          player.setAnim("jump");
          player.spawnBurst(this.particles, m.x, m.y - 8, 8, "#ffd580");
          G.audio.play("bounce");
        }
      }

      // Orbes d'Éther
      for (const o of this.orbs) {
        if (!o.collected && Math.hypot(player.x - o.x, player.y - o.y) < 16) {
          o.collected = true;
          player.orbsCollected++;
          player.energy = Math.min(player.maxEnergy, player.energy + 25);
          player.spawnBurst(this.particles, o.x, o.y, 10, "#9ef9ff");
          G.audio.play("orb");
        }
      }

      // Coffres
      for (const c of this.chests) {
        if (!c.opened && Math.hypot(player.x - c.x, player.y - (c.y - 8)) < 20) {
          c.opened = true;
          this.spawnLoot(c.x, c.y - 12, c.gold, c.crystals, true);
          this.addBanner(`Coffre ! +${c.gold} Or & +${c.crystals} Cristaux`);
          G.audio.play("chest");
        }
      }

      // Butins
      const collidables = this.getCollidables();
      for (let i = this.loots.length - 1; i >= 0; i--) {
        const l = this.loots[i];
        l.life -= dt;
        l.vy = Math.min(240, l.vy + 520 * dt);
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        l.vx *= 0.94;
        for (const p of collidables) {
          if (p.hidden) continue;
          if (l.x > p.x && l.x < p.x + p.w && l.y + 3 > p.y && l.y - 3 < p.y + p.h && l.vy >= 0) {
            l.y = p.y - 3;
            l.vy = 0;
          }
        }
        const d = Math.hypot(player.x - l.x, player.y - l.y);
        if (d < 46) {
          l.x += (player.x - l.x) * 8 * dt;
          l.y += (player.y - l.y) * 8 * dt;
        }
        if (d < 13) {
          if (l.kind === "gold") { player.gold++; G.audio.play("coin"); }
          else if (l.kind === "crystal") { player.crystals++; G.audio.play("orb"); }
          else if (l.kind === "heal") { player.hp = Math.min(player.maxHp, player.hp + 18); G.audio.play("heal"); }
          this.loots.splice(i, 1);
          continue;
        }
        if (l.life <= 0) this.loots.splice(i, 1);
      }

      // Checkpoints
      for (const cp of this.checkpoints) {
        if (!cp.active && Math.hypot(player.x - cp.x, player.y - (cp.y - 12)) < 24) {
          cp.active = true;
          this.respawnPos = { x: cp.x, y: cp.y - 18 };
          this.addBanner("Point de passage activé !");
          player.spawnBurst(this.particles, cp.x, cp.y - 14, 12, "#8affd4");
          G.audio.play("checkpoint");
        }
      }

      // Portail de fin de niveau
      if (!this.levelCompleted && Math.hypot(player.x - this.sanctuaryPos.x, player.y - (this.sanctuaryPos.y - 20)) < 26) {
        if (this.isBossLevel && !this.miniBossDefeated) {
          this.addBanner(`Vaincs ${this.worldTheme.bossName} pour ouvrir le Portail !`, 1.8);
        } else {
          this.levelCompleted = true;
          G.events.emit("level_completed", this.levelNum);
        }
      }

      // Pénalité réaliste en cas de chute dans le vide
      if (player.y > WORLD_BOTTOM + 30) {
        player.takeDamage(20, player.x, this);
        player.x = this.respawnPos.x;
        player.y = this.respawnPos.y;
        player.vx = 0;
        player.vy = 0;
      }

      for (const c of this.bgClouds) {
        c.x -= c.speed * dt;
        if (c.x + c.w < 0) c.x = this.WORLD_WIDTH + 60;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.ghosts.length - 1; i >= 0; i--) {
        this.ghosts[i].life -= dt;
        if (this.ghosts[i].life <= 0) this.ghosts.splice(i, 1);
      }

      // Météo dynamique par monde
      const weather = this.worldTheme.weather;
      for (const wp of this.weatherParticles) {
        wp.phase += dt * 2.1;
        if (weather === "sand" || weather === "wind") {
          wp.x -= wp.speed * 2.6 * dt;
          wp.y += Math.sin(wp.phase) * 14 * dt;
        } else if (weather === "snow") {
          wp.x += Math.sin(wp.phase) * 12 * dt;
          wp.y += wp.speed * 1.2 * dt;
        } else if (weather === "embers" || weather === "sparks") {
          wp.x += Math.sin(wp.phase) * 8 * dt;
          wp.y -= wp.speed * 0.9 * dt;
        } else {
          wp.x += Math.cos(wp.phase) * 8 * dt;
          wp.y += Math.sin(wp.phase) * 8 * dt;
        }
        if (wp.x < 0) wp.x += this.WORLD_WIDTH;
        if (wp.x > this.WORLD_WIDTH) wp.x -= this.WORLD_WIDTH;
        if (wp.y < -10) wp.y += 250;
        if (wp.y > 250) wp.y -= 250;
      }

      // Caméra
      const desiredLook = player.facing * 36;
      this.cam.lookAhead += (desiredLook - this.cam.lookAhead) * (1 - Math.exp(-4.5 * dt));
      const tx = player.x + this.cam.lookAhead;
      const ty = player.y - 20;
      this.cam.x += (tx - this.cam.x) * (1 - Math.exp(-7.5 * dt));
      this.cam.y += (ty - this.cam.y) * (1 - Math.exp(-5.5 * dt));
      this.cam.x = Math.max(this.W * 0.5, Math.min(this.WORLD_WIDTH - this.W * 0.5, this.cam.x));
      this.cam.y = Math.max(WORLD_TOP + this.H * 0.5, Math.min(WORLD_BOTTOM - this.H * 0.5, this.cam.y));
      if (this.cam.shakeTimer > 0) this.cam.shakeTimer = Math.max(0, this.cam.shakeTimer - dt);
    }
  }

  G.WorldManager = WorldManager;
})();
