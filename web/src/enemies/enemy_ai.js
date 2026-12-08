(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  /**
   * Intelligence artificielle modulaire multi-états :
   * PATROL -> DETECT -> CHASE -> WINDUP -> ATTACK -> GUARD -> DODGE / FLEE -> RETURN
   */
  class EnemyAI {
    static update(e, dt, player, enemySystem, world) {
      if (e.dead) return;
      if (e.attackAnimationTimer > 0) e.attackAnimationTimer = Math.max(0, e.attackAnimationTimer - dt);
      if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      if (e.dodgeCooldown > 0) e.dodgeCooldown = Math.max(0, e.dodgeCooldown - dt);
      if (e.guardTimer > 0) {
        e.guardTimer = Math.max(0, e.guardTimer - dt);
        if (e.guardTimer <= 0) e.isBlocking = false;
      }
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        e.vx *= 0.85;
        return;
      }
      if (e.freezeTimer > 0) {
        e.freezeTimer = Math.max(0, e.freezeTimer - dt);
        e.vx *= 0.7;
        return;
      }

      e.animTime += dt;
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy);
      const distHome = Math.abs(e.x - e.homeX);

      // Comportements dynamiques selon les PV restants
      const lowHp = e.hp <= e.maxHp * 0.28;
      if (e.type === "shroom" && lowHp && dist < 95) {
        e.aiState = "FLEE";
      } else if (e.type === "knight_blue" && e.hp <= e.maxHp * 0.5 && !e.enraged) {
        e.enraged = true;
        e.speed *= 1.35;
        enemySystem.spawnReinforcement(e.x - 36, e.y - 24);
        world.addBanner("Le Chevalier Cornu appelle une Chauve-souris !");
      } else if (e.type === "reaper" && e.hp <= e.maxHp * 0.5 && e.phase === 1) {
        e.phase = 2;
        e.speed *= 1.25;
        world.shake(4.2, 0.28);
        world.addBanner(`${e.name} — Phase 2 !`);
      }

      if (e.aiState !== "FLEE" && e.aiState !== "DODGE") {
        if (dist <= e.attackRange && e.attackCooldown <= 0) {
          if (e.aiState !== "WINDUP" && e.aiState !== "ATTACK") {
            e.aiState = "WINDUP";
            e.aiTimer = e.isBoss ? (e.phase === 2 ? 0.30 : 0.44) : e.type === "mage" ? 0.34 : 0.26;
          }
        } else if (dist <= e.detectRange && distHome <= e.leashRange) {
          e.aiState = "CHASE";
        } else if (distHome > 24 && dist > e.detectRange * 1.15) {
          e.aiState = "RETURN";
        } else {
          e.aiState = "PATROL";
        }
      }

      // Chevalier Rouge : alterne esquive ou garde de bouclier quand le joueur attaque devant lui
      if (e.type === "knight_red" && e.dodgeCooldown <= 0 && player.anim === "attack" && dist < 58) {
        if (Math.random() < 0.5) {
          e.isBlocking = true;
          e.guardTimer = 1.1;
          e.dodgeCooldown = 1.8;
          e.facing = dx >= 0 ? 1 : -1;
        } else {
          e.aiState = "DODGE";
          e.aiTimer = 0.22;
          e.dodgeCooldown = 1.4;
          e.vx = (e.x >= player.x ? 1 : -1) * 175;
          if (e.onFloor) e.vy = -125;
        }
      }

      if (e.aiState === "PATROL") {
        const targetX = e.homeX + e.patrolDir * e.patrolSpan;
        if (Math.abs(e.x - targetX) < 6) e.patrolDir *= -1;
        e.facing = e.patrolDir;
        e.vx = e.patrolDir * (e.speed * 0.6);
        if (e.isFlying) e.vy = Math.sin(e.animTime * 2.4) * 18;
      } else if (e.aiState === "CHASE") {
        e.facing = dx >= 0 ? 1 : -1;
        if (e.type === "mage") {
          if (dist < 68) e.vx = -e.facing * e.speed;
          else if (dist > 125) e.vx = e.facing * e.speed;
          else e.vx *= 0.85;
        } else if (e.type === "bat") {
          const targetY = player.y - 34 + Math.sin(e.animTime * 4) * 8;
          e.vx = e.facing * e.speed;
          e.vy = Math.max(-95, Math.min(95, (targetY - e.y) * 2.9));
        } else {
          e.vx = e.facing * (e.isBlocking ? e.speed * 0.45 : e.speed);
          if (e.type === "shroom" && e.onFloor && Math.random() < 0.06) e.vy = -168;
        }
      } else if (e.aiState === "WINDUP") {
        e.facing = dx >= 0 ? 1 : -1;
        e.vx *= 0.72;
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.aiState = "ATTACK";
          e.attackAnimationTimer = 0.30;
          e.attackAnimationFacing = e.facing;
        }
      } else if (e.aiState === "ATTACK") {
        e.facing = dx >= 0 ? 1 : -1;
        e.isBlocking = false;
        if (e.type === "mage") {
          e.vx *= 0.7;
          enemySystem.spawnEnemyProjectile(e.x + e.facing * 10, e.y - 6, e.facing * 175, dy * 0.35, e.damage, "#ffe478");
          e.attackCooldown = 1.2;
          e.aiState = "CHASE";
        } else if (e.type === "bat") {
          e.vx = e.facing * (e.speed * 1.75);
          e.vy = Math.max(-60, Math.min(160, dy * 3.4));
          e.attackCooldown = 0.95;
        } else if (e.type === "reaper") {
          // 3 patterns de Boss : Salve éventail, Charge rapide, Piliers de foudre du ciel (Phase 2)
          e.attackIndex = (e.attackIndex + 1) % 3;
          if (e.attackIndex === 0) {
            const spread = e.phase === 2 ? [-44, -20, 0, 20, 44] : [-28, 0, 28];
            spread.forEach((vy) => {
              enemySystem.spawnEnemyProjectile(e.x + e.facing * 18, e.y - 10, e.facing * 185, vy, e.damage, e.bossColor || "#c84bff");
            });
            e.attackCooldown = e.phase === 2 ? 0.85 : 1.20;
          } else if (e.attackIndex === 1) {
            e.vx = e.facing * (e.phase === 2 ? 205 : 155);
            if (e.onFloor) e.vy = -155;
            e.attackCooldown = e.phase === 2 ? 0.95 : 1.30;
          } else {
            // Pluie de projectiles célestes ciblant autour du joueur
            [-40, 0, 40].forEach((ox) => {
              enemySystem.spawnEnemyProjectile(player.x + ox, 30, 0, 175 + (e.worldIdx || 0) * 10, e.damage, e.bossColor || "#ff6b8b");
            });
            e.attackCooldown = e.phase === 2 ? 1.0 : 1.35;
          }
          e.aiState = "CHASE";
        } else {
          e.vx = e.facing * (e.speed * 1.55);
          if (e.onFloor && (e.type === "shroom" || e.type === "knight_red")) e.vy = -152;
          e.attackCooldown = 0.85;
          e.aiState = "CHASE";
        }
      } else if (e.aiState === "DODGE") {
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) e.aiState = "CHASE";
      } else if (e.aiState === "FLEE") {
        e.facing = dx >= 0 ? -1 : 1;
        e.vx = e.facing * (e.speed * 1.15);
        if (e.onFloor && Math.random() < 0.04) e.vy = -150;
        if (dist > 140) e.aiState = "RETURN";
      } else if (e.aiState === "RETURN") {
        const dirHome = e.homeX >= e.x ? 1 : -1;
        e.facing = dirHome;
        e.vx = dirHome * (e.speed * 0.8);
        if (e.isFlying) e.vy = (e.homeY - e.y) * 2.0;
        if (Math.abs(e.x - e.homeX) < 12) e.aiState = "PATROL";
      }
    }
  }

  G.EnemyAI = EnemyAI;
})();
