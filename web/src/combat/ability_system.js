(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  class AbilitySystem {
    constructor() {
      this.reset();
    }

    reset() {
      this.basicCooldown = 0;
      this.comboStep = 0;
      this.comboResetTimer = 0;
      this.powerCooldowns = {};
      this.projectiles = [];
      this.slashes = [];
      this.bolts = [];
      this.tornadoes = [];
      this.rainClouds = [];
      this.storms = [];
      this.damageTexts = [];
    }

    getPowerCooldown(powerId) {
      return this.powerCooldowns[powerId] || 0;
    }

    update(dt, inp, player, enemySystem, world) {
      if (this.basicCooldown > 0) this.basicCooldown = Math.max(0, this.basicCooldown - dt);
      if (this.comboResetTimer > 0) {
        this.comboResetTimer -= dt;
        if (this.comboResetTimer <= 0) this.comboStep = 0;
      }
      for (const pid of Object.keys(this.powerCooldowns)) {
        if (this.powerCooldowns[pid] > 0) {
          this.powerCooldowns[pid] = Math.max(0, this.powerCooldowns[pid] - dt);
        }
      }

      // 1. Attaque rapide (combo 3 temps)
      if (inp.attackJust && this.basicCooldown <= 0 && player.hurtTimer <= 0) {
        this._castBasicAttack(player, enemySystem, world);
      }

      // 2. Grosse boule électrique chargée (L/V ou maintien J)
      if (inp.chargeCastJust && player.hurtTimer <= 0 && player.energy >= 14) {
        this._castChargedOrb(player, world);
      }

      // 3. Pouvoir élémentaire actif (K / F / Y)
      if (inp.powerCastJust && player.hurtTimer <= 0) {
        this._castActiveElement(player, enemySystem, world);
      }

      this._updateEffects(dt, player, enemySystem, world);
    }

    _castBasicAttack(player, enemySystem, world) {
      this.comboStep = (this.comboStep % 3) + 1;
      this.comboResetTimer = 0.55;
      this.basicCooldown = this.comboStep === 3 ? 0.30 : 0.20;
      player.overrideTimer = 0.20;
      player.anim = "attack";
      player.animTime = 0;
      player.scaleX = 1.18;
      player.scaleY = 0.86;

      const pwr = player.getActivePower();
      const range = this.comboStep === 3 ? 42 : 34;
      const dmg = this.comboStep === 3 ? 24 : 15;
      const cx = player.x + player.facing * (range * 0.55);

      this.slashes.push({
        x: cx,
        y: player.y - 2,
        w: range,
        h: 22,
        facing: player.facing,
        color: pwr.color,
        life: 0.14,
        maxLife: 0.14,
        combo: this.comboStep
      });

      // Casse les caisses destructibles devant le joueur
      if (world.crates) {
        for (const cr of world.crates) {
          if (!cr.broken && Math.abs(cr.x - cx) < range * 0.65 + 8 && Math.abs((cr.y - 7) - player.y) < 22) {
            cr.broken = true;
            player.spawnBurst(world.particles, cr.x, cr.y - 7, 10, "#b57e56");
            world.spawnLoot(cr.x, cr.y - 8, cr.gold || 4, 0, cr.heal);
            G.audio.play("hitEnemy");
          }
        }
      }

      // Coup rapide touche les ennemis dans l'arc devant le nuage
      for (const e of enemySystem.enemies) {
        if (e.dead) continue;
        if (Math.abs(e.x - cx) < range * 0.65 + e.w * 0.5 && Math.abs(e.y - player.y) < 22 + e.h * 0.5) {
          this.damageEnemy(e, dmg, player.facing * 95, player, world, pwr.id, false);
        }
      }

      // Projectile éclair léger au 3e coup du combo
      if (this.comboStep === 3) {
        this.projectiles.push({
          kind: "spark",
          x: player.x + player.facing * 14,
          y: player.y - 2,
          vx: player.facing * 260,
          vy: 0,
          radius: 5,
          damage: 14,
          color: pwr.color,
          life: 0.45,
          pierce: false
        });
      }

      player.spawnBurst(world.particles, cx, player.y, 4, pwr.color);
      G.audio.play("attack");
    }

    _castChargedOrb(player, world) {
      player.energy -= 14;
      player.overrideTimer = 0.28;
      player.anim = "attack_charged";
      player.animTime = 0;
      player.scaleX = 1.24;
      player.scaleY = 0.82;
      world.shake(2.4, 0.14);

      this.projectiles.push({
        kind: "charged_orb",
        x: player.x + player.facing * 16,
        y: player.y - 3,
        vx: player.facing * 215,
        vy: 0,
        radius: 9,
        damage: 36,
        color: "#ffe86b",
        life: 1.1,
        pierce: true,
        hitIds: new Set()
      });

      player.spawnBurst(world.particles, player.x + player.facing * 12, player.y, 8, "#ffe86b");
      G.audio.play("chargeAttack");
    }

    _castActiveElement(player, enemySystem, world) {
      const pwr = player.getActivePower();
      const lvl = player.powerLevels ? (player.powerLevels[pwr.id] || 1) : 1;
      const mult = 1 + (lvl - 1) * 0.35;
      if (this.getPowerCooldown(pwr.id) > 0) return;
      if (player.energy < pwr.cost) {
        world.addBanner("Énergie insuffisante !");
        return;
      }

      player.energy -= pwr.cost;
      this.powerCooldowns[pwr.id] = pwr.cooldown;
      player.overrideTimer = 0.26;
      player.anim = "attack_charged";
      player.animTime = 0;

      if (pwr.id === "none") {
        // Bouclier magique de brume
        player.shieldTimer = 3.5 + lvl * 0.8;
        player.spawnBurst(world.particles, player.x, player.y, 10, "#e6f7ff");
        G.audio.play("shield");
      } else if (pwr.id === "electricity") {
        // Éclairs en chaîne + pilier vertical foudre (Image 3 & 4)
        const targets = enemySystem.enemies
          .filter((e) => !e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 195)
          .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))
          .slice(0, 3 + lvl);

        let prev = { x: player.x, y: player.y - 4 };
        for (const t of targets) {
          this.bolts.push({ x1: prev.x, y1: prev.y, x2: t.x, y2: t.y, life: 0.24, maxLife: 0.24, color: "#6be8ff" });
          this.bolts.push({ x1: t.x, y1: t.y - 120, x2: t.x, y2: t.y + 6, life: 0.26, maxLife: 0.26, color: "#b5f7ff", skyStrike: true });
          this.damageEnemy(t, Math.round(30 * mult), (t.x >= player.x ? 1 : -1) * 70, player, world, "electricity");
          t.stunTimer = Math.max(t.stunTimer, 0.8);
          prev = { x: t.x, y: t.y };
        }
        this.bolts.push({
          ring: true, x1: player.x, y1: player.y, radius: 56, life: 0.24, maxLife: 0.24, color: "#7ce8ff"
        });
        world.shake(3.0, 0.16);
        G.audio.play("lightning");
      } else if (pwr.id === "wind") {
        // Tornade (Typhoon Image 3) qui aspire puis repousse les ennemis
        this.tornadoes.push({
          x: player.x + player.facing * 20,
          y: player.y,
          vx: player.facing * 95,
          damage: Math.round(10 * mult),
          life: 1.5,
          maxLife: 1.5,
          tickTimer: 0
        });
        G.audio.play("wind");
      } else if (pwr.id === "rain") {
        // Nuée de pluie magique
        this.rainClouds.push({
          x: player.x + player.facing * 56,
          y: player.y - 68,
          w: 96 + lvl * 12,
          damage: Math.round(10 * mult),
          life: 2.2,
          dropTimer: 0
        });
        G.audio.play("rain");
      } else if (pwr.id === "ice") {
        // Lance de givre
        this.projectiles.push({
          kind: "ice_lance",
          x: player.x + player.facing * 14,
          y: player.y - 2,
          vx: player.facing * 245,
          vy: 0,
          radius: 7,
          damage: Math.round(24 * mult),
          color: "#b8f3ff",
          life: 0.9,
          pierce: false
        });
        G.audio.play("ice");
      } else if (pwr.id === "tempest") {
        // Orage ultime
        this.storms.push({
          x: player.x,
          y: player.y - 40,
          damage: Math.round(28 * mult),
          life: 2.0,
          strikeTimer: 0
        });
        world.shake(4.5, 0.28);
        G.audio.play("tempest");
      }
    }

    damageEnemy(enemy, amount, knockX, player, world, elementId = "none", isHeavyHit = true) {
      if (enemy.dead) return;
      let finalAmt = amount;
      let blocked = false;

      // Parade de bouclier du Chevalier Écarlate face aux attaques basiques frontales
      if (enemy.isBlocking && !isHeavyHit && elementId === "none" && Math.sign(player.x - enemy.x) === enemy.facing) {
        finalAmt = Math.max(2, Math.round(amount * 0.25));
        blocked = true;
        knockX *= 0.25;
      } else if (isHeavyHit || elementId !== "none") {
        enemy.isBlocking = false;
      }

      enemy.hp = Math.max(0, enemy.hp - finalAmt);
      enemy.flashTimer = 0.14;
      enemy.vx += knockX * (enemy.isHeavy ? 0.3 : 1.0);
      if (!enemy.isFlying && !enemy.isHeavy && !blocked) enemy.vy = Math.min(enemy.vy, -75);

      if (elementId === "ice") {
        enemy.freezeTimer = 2.6;
      }
      if (!blocked && isHeavyHit && world.triggerHitstop) {
        world.triggerHitstop(0.036);
      }

      this.damageTexts.push({
        x: enemy.x + (Math.random() - 0.5) * 8,
        y: enemy.y - enemy.h * 0.6,
        vy: -26,
        text: blocked ? `BLOQUÉ (${finalAmt})` : String(finalAmt),
        color: blocked ? "#b8c7de" : (elementId === "electricity" ? "#ffe86b" : elementId === "ice" ? "#b8f3ff" : "#ffffff"),
        life: 0.55
      });

      player.spawnBurst(world.particles, enemy.x, enemy.y, blocked ? 3 : 6, blocked ? "#ffe8a6" : "#ffffff");
      G.audio.play("hitEnemy");

      if (enemy.hp <= 0) {
        enemy.dead = true;
        enemy.deathTimer = 0.34;
        enemy.deathFacing = enemy.facing;
        player.kills++;
        player.spawnBurst(world.particles, enemy.x, enemy.y, 16, enemy.lootColor || "#ffe86b");
        G.audio.play("enemyDie");
        world.spawnLoot(enemy.x, enemy.y - 6, enemy.goldDrop || 3, enemy.crystalDrop || 1);
        if (enemy.type === "reaper") {
          world.onMiniBossDefeated(enemy, player);
        }
      }
    }

    _updateEffects(dt, player, enemySystem, world) {
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        this.slashes[i].life -= dt;
        if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
      }

      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].life -= dt;
        if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
      }

      for (let i = this.damageTexts.length - 1; i >= 0; i--) {
        const d = this.damageTexts[i];
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0) this.damageTexts.splice(i, 1);
      }

      // Projectiles joueurs
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;

        let remove = p.life <= 0;
        for (const e of enemySystem.enemies) {
          if (e.dead) continue;
          if (p.hitIds && p.hitIds.has(e)) continue;
          if (Math.abs(p.x - e.x) < e.w * 0.5 + p.radius && Math.abs(p.y - e.y) < e.h * 0.5 + p.radius) {
            const elem = p.kind === "ice_lance" ? "ice" : p.kind === "charged_orb" ? "electricity" : "none";
            this.damageEnemy(e, p.damage, Math.sign(p.vx) * 110, player, world, elem);
            if (p.pierce) {
              p.hitIds.add(e);
            } else {
              remove = true;
              break;
            }
          }
        }
        if (remove) this.projectiles.splice(i, 1);
      }

      // Tornades aspirantes
      for (let i = this.tornadoes.length - 1; i >= 0; i--) {
        const t = this.tornadoes[i];
        t.x += t.vx * dt;
        t.life -= dt;
        t.tickTimer -= dt;
        for (const e of enemySystem.enemies) {
          if (e.dead) continue;
          const dist = Math.hypot(e.x - t.x, e.y - t.y);
          if (dist < 68) {
            const pull = (t.x - e.x) * (e.isHeavy ? 1.2 : 3.2);
            e.vx += pull * dt;
            if (t.tickTimer <= 0) {
              this.damageEnemy(e, t.damage || 9, Math.sign(t.vx) * 55, player, world, "wind");
            }
          }
        }
        if (t.tickTimer <= 0) t.tickTimer = 0.25;
        if (t.life <= 0) this.tornadoes.splice(i, 1);
      }

      // Pluie magique
      for (let i = this.rainClouds.length - 1; i >= 0; i--) {
        const rc = this.rainClouds[i];
        rc.life -= dt;
        rc.dropTimer -= dt;
        if (rc.dropTimer <= 0) {
          rc.dropTimer = 0.09;
          this.projectiles.push({
            kind: "rain_drop",
            x: rc.x + (Math.random() - 0.5) * rc.w,
            y: rc.y + 8,
            vx: 0,
            vy: 230,
            radius: 4,
            damage: rc.damage || 10,
            color: "#6bc5ff",
            life: 0.75,
            pierce: false
          });
        }
        if (rc.life <= 0) this.rainClouds.splice(i, 1);
      }

      // Orage ultime
      for (let i = this.storms.length - 1; i >= 0; i--) {
        const st = this.storms[i];
        st.life -= dt;
        st.strikeTimer -= dt;
        if (st.strikeTimer <= 0) {
          st.strikeTimer = 0.24;
          const targets = enemySystem.enemies.filter((e) => !e.dead && Math.abs(e.x - st.x) < 220);
          if (targets.length > 0) {
            const target = targets[Math.floor(Math.random() * targets.length)];
            this.bolts.push({
              x1: target.x + (Math.random() - 0.5) * 18,
              y1: st.y - 60,
              x2: target.x,
              y2: target.y,
              life: 0.20,
              maxLife: 0.20,
              color: "#d48cff"
            });
            this.damageEnemy(target, st.damage || 28, (target.x >= player.x ? 1 : -1) * 80, player, world, "electricity");
            G.audio.play("lightning");
          } else {
            const rx = st.x + (Math.random() - 0.5) * 180;
            this.bolts.push({ x1: rx, y1: st.y - 60, x2: rx, y2: st.y + 85, life: 0.18, maxLife: 0.18, color: "#d48cff" });
          }
        }
        if (st.life <= 0) this.storms.splice(i, 1);
      }
    }
  }

  G.AbilitySystem = AbilitySystem;
})();
