(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  const ENEMY_TEMPLATES = {
    shroom: {
      name: "Champignon Monstre", w: 18, h: 20, hp: 44, speed: 60, damage: 14,
      detectRange: 145, attackRange: 46, leashRange: 170, patrolSpan: 48,
      isFlying: false, isHeavy: false, goldDrop: 4, crystalDrop: 1, lootColor: "#b82a46"
    },
    bat: {
      name: "Chauve-souris d'Éther", w: 22, h: 16, hp: 48, speed: 88, damage: 15,
      detectRange: 185, attackRange: 66, leashRange: 230, patrolSpan: 65,
      isFlying: true, isHeavy: false, goldDrop: 5, crystalDrop: 1, lootColor: "#694c8a"
    },
    knight_red: {
      name: "Chevalier Écarlate", w: 18, h: 24, hp: 72, speed: 106, damage: 18,
      detectRange: 175, attackRange: 50, leashRange: 220, patrolSpan: 60,
      isFlying: false, isHeavy: false, goldDrop: 7, crystalDrop: 2, lootColor: "#c92836"
    },
    mage: {
      name: "Mage des Heures", w: 18, h: 24, hp: 54, speed: 58, damage: 15,
      detectRange: 205, attackRange: 165, leashRange: 190, patrolSpan: 40,
      isFlying: false, isHeavy: false, goldDrop: 7, crystalDrop: 2, lootColor: "#ffe478"
    },
    knight_blue: {
      name: "Chevalier Cornu", w: 22, h: 24, hp: 145, speed: 54, damage: 24,
      detectRange: 155, attackRange: 50, leashRange: 160, patrolSpan: 42,
      isFlying: false, isHeavy: true, goldDrop: 15, crystalDrop: 4, lootColor: "#359ec4"
    },
    reaper: {
      name: "Faucheur des Saisons", w: 36, h: 44, hp: 280, speed: 78, damage: 20,
      detectRange: 290, attackRange: 175, leashRange: 340, patrolSpan: 65,
      isFlying: false, isHeavy: true, goldDrop: 45, crystalDrop: 12, lootColor: "#c84bff"
    }
  };

  class EnemySystem {
    constructor(sprites) {
      this.sprites = sprites;
      this.enemies = [];
      this.projectiles = [];
    }

    loadFromLevel(levelData, bossAlreadyDefeated = false) {
      this.enemies = [];
      this.projectiles = [];
      const mult = 1 + (levelData.worldIdx || 0) * 0.16;

      (levelData.enemies || []).forEach((s) => {
        if (s.isBoss && bossAlreadyDefeated) return;
        const e = this.spawn(s.type, s.x, s.y, mult);
        if (e && s.isBoss) {
          e.name = s.customName || e.name;
          e.hp = Math.round((s.bossHp || e.hp) * (G.settings ? G.settings.getDifficultyMods().enemyHpMult : 1.0));
          e.maxHp = e.hp;
          e.damage = s.bossDamage || e.damage;
          e.worldIdx = s.worldIdx || 0;
          e.bossColor = levelData.world.bossColor || "#c84bff";
          e.isBoss = true;
        }
      });
    }

    spawn(type, x, y, worldScale = 1.0) {
      const tpl = ENEMY_TEMPLATES[type];
      if (!tpl) return null;
      const hpMult = (G.settings ? G.settings.getDifficultyMods().enemyHpMult : 1.0) * worldScale;
      const scaledHp = Math.max(12, Math.round(tpl.hp * hpMult));
      const e = {
        type,
        name: tpl.name,
        x, y,
        homeX: x, homeY: y,
        w: tpl.w, h: tpl.h,
        vx: 0, vy: 0,
        facing: -1,
        hp: scaledHp, maxHp: scaledHp,
        speed: tpl.speed * Math.min(1.35, 0.95 + worldScale * 0.08),
        damage: Math.round(tpl.damage * Math.min(1.5, 0.9 + worldScale * 0.12)),
        detectRange: tpl.detectRange,
        attackRange: tpl.attackRange,
        leashRange: tpl.leashRange,
        patrolSpan: tpl.patrolSpan,
        patrolDir: 1,
        isFlying: tpl.isFlying,
        isHeavy: tpl.isHeavy,
        goldDrop: tpl.goldDrop,
        crystalDrop: tpl.crystalDrop,
        lootColor: tpl.lootColor,
        aiState: "PATROL",
        aiTimer: 0,
        attackCooldown: 0.4,
        dodgeCooldown: 0,
        guardTimer: 0,
        isBlocking: false,
        stunTimer: 0,
        freezeTimer: 0,
        flashTimer: 0,
        attackAnimationTimer: 0,
        attackAnimationFacing: -1,
        deathTimer: 0,
        animTime: Math.random() * 2,
        onFloor: false,
        dead: false,
        enraged: false,
        phase: 1,
        attackIndex: 0
      };
      this.enemies.push(e);
      return e;
    }

    spawnReinforcement(x, y) {
      this.spawn("bat", x, y);
    }

    spawnEnemyProjectile(x, y, vx, vy, damage, color) {
      this.projectiles.push({ x, y, vx, vy, damage, color, radius: 4, life: 2.2 });
    }

    getActiveMiniBoss(player) {
      return this.enemies.find((e) => !e.dead && (e.isBoss || e.type === "reaper") && Math.abs(e.x - player.x) < 380) || null;
    }

    update(dt, player, world) {
      const collidables = world.getCollidables ? world.getCollidables() : world.platforms;
      for (const e of this.enemies) {
        if (e.dead) {
          e.deathTimer = Math.max(0, (e.deathTimer || 0) - dt);
          e.animTime += dt * 14;
          continue;
        }
        G.EnemyAI.update(e, dt, player, this, world);

        if (!e.isFlying) e.vy = Math.min(310, e.vy + 780 * dt);

        e.x += e.vx * dt;
        const hx = e.w * 0.5, hy = e.h * 0.5;
        for (const p of collidables) {
          if (p.hidden) continue;
          if (e.x + hx > p.x && e.x - hx < p.x + p.w &&
              e.y + hy > p.y && e.y - hy < p.y + p.h) {
            if (e.vx > 0) e.x = p.x - hx;
            else if (e.vx < 0) e.x = p.x + p.w + hx;
            e.vx = 0;
            if (e.aiState === "PATROL") e.patrolDir *= -1;
          }
        }

        e.y += e.vy * dt;
        e.onFloor = false;
        for (const p of collidables) {
          if (p.hidden) continue;
          if (e.x + hx > p.x && e.x - hx < p.x + p.w &&
              e.y + hy > p.y && e.y - hy < p.y + p.h) {
            if (e.vy >= 0) { e.y = p.y - hy; e.vy = 0; e.onFloor = true; }
            else { e.y = p.y + p.h + hy; e.vy = 0; }
          }
        }

        if (e.freezeTimer <= 0 &&
            Math.abs(e.x - player.x) < (e.w + player.w) * 0.45 &&
            Math.abs(e.y - player.y) < (e.h + player.h) * 0.45) {
          player.takeDamage(e.damage, e.x, world);
        }
      }
      this.enemies = this.enemies.filter((e) => !e.dead || e.deathTimer > 0);

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
        if (Math.hypot(pr.x - player.x, pr.y - player.y) < pr.radius + 7) {
          player.takeDamage(pr.damage, pr.x, world);
          this.projectiles.splice(i, 1);
          continue;
        }
        // Collision réaliste des projectiles contre les murs/plateformes
        let hitWall = false;
        for (const p of world.platforms) {
          if (pr.x > p.x && pr.x < p.x + p.w && pr.y > p.y && pr.y < p.y + p.h) {
            hitWall = true;
            break;
          }
        }
        if (hitWall || pr.life <= 0) this.projectiles.splice(i, 1);
      }
    }
  }

  G.EnemySystem = EnemySystem;
})();
