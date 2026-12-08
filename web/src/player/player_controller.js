(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  const POWERS = [
    { id: "none", name: "Vapeur Pure", abilityName: "Bouclier Brume", color: "#f7fbff", tintStrength: 0.0, cost: 16, cooldown: 3.5 },
    { id: "electricity", name: "Électricité", abilityName: "Chaîne d'Éclairs", color: "#ffe86b", tintStrength: 0.78, cost: 20, cooldown: 0.60 },
    { id: "rain", name: "Pluie", abilityName: "Pluie Magique", color: "#6bc5ff", tintStrength: 0.78, cost: 22, cooldown: 0.75 },
    { id: "wind", name: "Vent", abilityName: "Tornade Aspirante", color: "#9ef7d4", tintStrength: 0.78, cost: 18, cooldown: 0.55 },
    { id: "ice", name: "Glace", abilityName: "Lance de Givre", color: "#b8f3ff", tintStrength: 0.78, cost: 20, cooldown: 0.55 },
    { id: "tempest", name: "Tempête", abilityName: "Orage Ultime", color: "#d48cff", tintStrength: 0.85, cost: 40, cooldown: 1.60 }
  ];

  const CFG = {
    maxSpeed: 158,
    groundAccel: 1380,
    groundDecel: 1650,
    airAccel: 960,
    airDecel: 680,
    jumpVel: -280,
    doubleJumpVel: -248,
    jumpCut: 0.45,
    gravRise: 820,
    gravFall: 1120,
    maxFall: 315,
    coyoteTime: 0.11,
    jumpBuffer: 0.12,
    glideMaxFall: 44,
    glideGrav: 240,
    glideMaxFuel: 2.8,
    dodgeSpeed: 295,
    dodgeDuration: 0.16,
    dodgeCooldown: 0.42
  };

  class PlayerController {
    constructor(anims, heroType = "cloud") {
      this.anims = anims;
      this.heroType = heroType;
      this.CFG = CFG;
      this.reset({ x: 64, y: 184 });
    }

    setHero(heroType, anims) {
      this.heroType = heroType;
      this.anims = anims;
      this.anim = "idle";
      this.animTime = 0;
    }

    reset(spawnPos) {
      this.x = spawnPos.x;
      this.y = spawnPos.y;
      this.w = 13;
      this.h = 15;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.onFloor = false;
      this.wasOnFloor = false;
      this.state = "Idle";
      this.anim = "idle";
      this.animTime = 0;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.canDoubleJump = true;
      this.canAirDodge = true;
      this.dodgeCooldown = 0;
      this.dodgeTimer = 0;
      this.dodgeGhostTimer = 0;
      this.dodgeDir = 1;
      this.glideFuel = CFG.glideMaxFuel;
      this.updraft = 0;
      this.accelTimer = 0;
      this.overrideTimer = 0;
      this.hurtTimer = 0;
      this.invulnTimer = 0;
      this.shieldTimer = 0;
      this.flashAmount = 0;
      this.scaleX = 1;
      this.scaleY = 1;
      this.hoverTime = 0;
      this.powerIndex = 0;
      this.powerLevels = { none: 1, electricity: 1, rain: 1, wind: 1, ice: 1, tempest: 1 };
      this.hp = 100;
      this.maxHp = 100;
      this.hearts = 5;
      this.maxHearts = 5;
      this.energy = 100;
      this.maxEnergy = 100;
      this.potions = 2;
      this.maxPotions = 5;
      this.dustTimer = 0;
      this.orbsCollected = 0;
      this.gold = 0;
      this.crystals = 0;
      this.kills = 0;
      this.currentZone = "";
    }

    usePotion(world) {
      if (this.potions <= 0 || this.hp >= this.maxHp) return false;
      this.potions--;
      this.hp = Math.min(this.maxHp, this.hp + 45);
      this.spawnBurst(world.particles, this.x, this.y, 10, "#6eff9c");
      world.addBanner("Potion utilisée (+45 PV)", 1.3);
      G.audio.play("heal");
      return true;
    }

    upgradePower(powerId) {
      const lvl = this.powerLevels[powerId] || 1;
      const cost = lvl * 3;
      if (lvl >= 3 || this.crystals < cost) return false;
      this.crystals -= cost;
      this.powerLevels[powerId] = lvl + 1;
      G.audio.play("transform");
      return true;
    }

    getActivePower() {
      return POWERS[this.powerIndex];
    }

    setAnim(name) {
      if (this.overrideTimer > 0 && name !== "dodge" && name !== "hurt") return;
      if (this.anim !== name) {
        this.anim = name;
        this.animTime = 0;
      }
    }

    cyclePower(step, particles) {
      this.powerIndex = (this.powerIndex + step + POWERS.length) % POWERS.length;
      this.overrideTimer = 0.26;
      this.anim = "transform";
      this.animTime = 0;
      this.flashAmount = 0.85;
      this.scaleX = 1.22;
      this.scaleY = 1.22;
      this.spawnBurst(particles, this.x, this.y, 10);
      G.audio.play("transform");
    }

    spawnBurst(particles, x, y, count, customColor = null) {
      const col = customColor || this.getActivePower().color;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: x + (Math.random() - 0.5) * 12,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 56,
          vy: -20 + Math.random() * 28,
          life: 0.36,
          maxLife: 0.36,
          size: 3,
          color: col
        });
      }
    }

    canDodge() {
      return this.dodgeCooldown <= 0 && (this.onFloor || this.canAirDodge);
    }

    onLanded(particles) {
      this.canDoubleJump = true;
      this.canAirDodge = true;
      this.scaleX = 1.20;
      this.scaleY = 0.80;
      this.spawnBurst(particles, this.x, this.y + 6, 4);
      G.audio.play("land");
    }

    takeDamage(amount, sourceX, world) {
      if (this.invulnTimer > 0 || this.state === "Dodge") return false;
      if (this.shieldTimer > 0) {
        this.shieldTimer = 0;
        this.invulnTimer = 0.45;
        this.flashAmount = 0.7;
        this.spawnBurst(world.particles, this.x, this.y, 14, "#d8f5ff");
        G.audio.play("shield");
        world.addBanner("Bouclier absorbé !");
        return false;
      }

      const dmgMult = G.settings ? G.settings.getDifficultyMods().damageTakenMult : 1.0;
      const finalAmt = Math.max(1, Math.round(amount * dmgMult));
      this.hp = Math.max(0, this.hp - finalAmt);
      this.invulnTimer = 0.9;
      this.hurtTimer = 0.24;
      this.overrideTimer = 0.24;
      this.flashAmount = 0.9;
      const knockDir = this.x >= sourceX ? 1 : -1;
      this.vx = knockDir * 135;
      this.vy = -135;
      this.anim = "hurt";
      this.animTime = 0;
      this.scaleX = 0.8;
      this.scaleY = 1.22;
      world.shake(4.2, 0.24);
      if (world.triggerHitstop) world.triggerHitstop(0.055);
      this.spawnBurst(world.particles, this.x, this.y, 10, "#ff6b8b");
      G.audio.play("playerHurt");

      if (this.hp <= 0) {
        this.hearts = Math.max(0, this.hearts - 1);
        if (this.hearts <= 0) {
          this.vx = 0;
          this.vy = 0;
          this.anim = "defeat";
          this.animTime = 0;
          G.events.emit("game_over");
        } else {
          this.hp = this.maxHp;
          this.energy = this.maxEnergy;
          this.x = world.respawnPos.x;
          this.y = world.respawnPos.y;
          this.vx = 0;
          this.vy = 0;
          this.invulnTimer = 1.4;
          world.addBanner(`Cœur perdu ! (${this.hearts}/${this.maxHearts} restants)`, 2.2);
          G.events.emit("autosave_requested");
        }
      }
      return true;
    }

    enterState(newState, opts, particles) {
      this.state = newState;
      if (newState === "Idle") {
        this.setAnim("idle");
      } else if (newState === "Move") {
        if (opts.justStarted) {
          this.accelTimer = 0.14;
          this.setAnim("accelerate");
        } else {
          this.setAnim("move");
        }
      } else if (newState === "Jump") {
        this.coyote = 0;
        this.jumpBuffer = 0;
        if (opts.isDouble) {
          this.canDoubleJump = false;
          this.vy = CFG.doubleJumpVel;
          this.setAnim("double_jump");
          this.scaleX = 1.18;
          this.scaleY = 0.84;
          this.spawnBurst(particles, this.x, this.y + 4, 8);
          G.audio.play("doubleJump");
        } else {
          this.vy = CFG.jumpVel;
          this.setAnim("jump");
          this.scaleX = 0.82;
          this.scaleY = 1.22;
          this.spawnBurst(particles, this.x, this.y + 5, 5);
          G.audio.play("jump");
        }
      } else if (newState === "Fall") {
        this.setAnim("fall");
      } else if (newState === "Glide") {
        this.setAnim("glide");
        this.scaleX = 1.24;
        this.scaleY = 0.78;
      } else if (newState === "Dodge") {
        this.dodgeTimer = CFG.dodgeDuration;
        this.dodgeGhostTimer = 0;
        this.dodgeCooldown = CFG.dodgeCooldown;
        if (!this.onFloor) this.canAirDodge = false;
        this.dodgeDir = opts.dir !== 0 ? Math.sign(opts.dir) : this.facing;
        this.facing = this.dodgeDir;
        this.vx = this.dodgeDir * CFG.dodgeSpeed;
        this.vy = 0;
        this.setAnim("dodge");
        this.scaleX = 1.28;
        this.scaleY = 0.74;
        this.spawnBurst(particles, this.x, this.y, 6);
        G.audio.play("dodge");
      }
    }

    applyHoriz(dir, dt, onGround, frictionScale = 1.0) {
      const accel = (onGround ? CFG.groundAccel * Math.max(0.45, frictionScale) : CFG.airAccel);
      const decel = (onGround ? CFG.groundDecel * frictionScale : CFG.airDecel);
      const target = dir * CFG.maxSpeed;
      if (Math.abs(dir) > 0.05) {
        const diff = target - this.vx;
        const step = accel * dt;
        this.vx = Math.abs(diff) <= step ? target : this.vx + Math.sign(diff) * step;
      } else {
        const step = decel * dt;
        this.vx = Math.abs(this.vx) <= step ? 0 : this.vx - Math.sign(this.vx) * step;
      }
    }

    moveAndCollide(dt, platforms, worldWidth) {
      this.x += this.vx * dt;
      this.x = Math.max(8, Math.min(worldWidth - 12, this.x));
      const hx = this.w * 0.5;
      const hy = this.h * 0.5;
      for (const p of platforms) {
        if (p.hidden) continue;
        if (this.x + hx > p.x && this.x - hx < p.x + p.w &&
            this.y + hy > p.y && this.y - hy < p.y + p.h) {
          if (this.vx > 0) this.x = p.x - hx;
          else if (this.vx < 0) this.x = p.x + p.w + hx;
          this.vx = 0;
        }
      }
      this.y += this.vy * dt;
      this.onFloor = false;
      this.standingPlatform = null;
      for (const p of platforms) {
        if (p.hidden) continue;
        if (this.x + hx > p.x && this.x - hx < p.x + p.w &&
            this.y + hy > p.y && this.y - hy < p.y + p.h) {
          if (this.vy >= 0) {
            this.y = p.y - hy;
            this.vy = 0;
            this.onFloor = true;
            this.standingPlatform = p;
            if (p.isCrumble && p.state === "idle") {
              p.state = "shaking";
              p.timer = 0.60;
            }
          } else {
            this.y = p.y + p.h + hy;
            this.vy = 0;
          }
        }
      }
    }

    update(dt, inp, world) {
      this.hoverTime += dt;
      this.animTime += dt;
      if (this.coyote > 0) this.coyote = Math.max(0, this.coyote - dt);
      if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
      if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
      if (this.overrideTimer > 0) this.overrideTimer = Math.max(0, this.overrideTimer - dt);
      if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.shieldTimer > 0) this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      if (this.flashAmount > 0) this.flashAmount = Math.max(0, this.flashAmount - dt * 3.2);
      this.energy = Math.min(this.maxEnergy, this.energy + 9.5 * dt);

      if (inp.potionJust) this.usePotion(world);
      if (inp.powerPrev) this.cyclePower(-1, world.particles);
      if (inp.powerNext) this.cyclePower(1, world.particles);
      if (this.hurtTimer <= 0 && Math.abs(inp.moveX) > 0.1) {
        this.facing = inp.moveX > 0 ? 1 : -1;
      }

      if (this.onFloor) {
        this.coyote = CFG.coyoteTime;
        this.canDoubleJump = true;
        this.canAirDodge = true;
        this.glideFuel = Math.min(CFG.glideMaxFuel, this.glideFuel + dt * 3.5);
      } else if (this.wasOnFloor && this.vy >= 0) {
        this.coyote = CFG.coyoteTime;
      }
      this.wasOnFloor = this.onFloor;

      // Courants d'air
      this.updraft = 0;
      for (const w of world.winds) {
        if (this.x > w.x && this.x < w.x + w.w && this.y > w.y && this.y < w.y + w.h) {
          this.updraft = Math.max(this.updraft, w.force);
          this.canDoubleJump = true;
          this.canAirDodge = true;
        }
      }
      if (this.updraft > 0 && this.state !== "Glide" && this.state !== "Dodge") {
        this.vy = Math.min(this.vy, -this.updraft * 0.45);
      }

      // Plateforme mobile porte le joueur
      if (this.onFloor && this.standingPlatform && this.standingPlatform.dx !== undefined) {
        this.x += this.standingPlatform.dx;
        this.y += this.standingPlatform.dy;
      }

      const collidables = world.getCollidables ? world.getCollidables() : world.platforms;
      const fric = world.currentFriction || 1.0;

      // Recul si blessé
      if (this.hurtTimer > 0) {
        this.vy = Math.min(CFG.maxFall, this.vy + CFG.gravFall * dt);
        this.moveAndCollide(dt, collidables, world.WORLD_WIDTH);
      } else if (this.state === "Idle") {
        this.applyHoriz(0, dt, true, fric);
        this.vy = Math.min(CFG.maxFall, this.vy + CFG.gravFall * dt);
        this.moveAndCollide(dt, collidables, world.WORLD_WIDTH);
        if (!this.onFloor) this.enterState("Fall", {}, world.particles);
        else if (this.jumpBuffer > 0 || inp.jumpJust) this.enterState("Jump", { isDouble: false }, world.particles);
        else if (this.canDodge() && inp.dodgeJust) this.enterState("Dodge", { dir: inp.moveX }, world.particles);
        else if (Math.abs(inp.moveX) > 0.05) this.enterState("Move", { justStarted: true }, world.particles);
      } else if (this.state === "Move") {
        this.applyHoriz(inp.moveX, dt, true, fric);
        this.vy = Math.min(CFG.maxFall, this.vy + CFG.gravFall * dt);
        this.moveAndCollide(dt, collidables, world.WORLD_WIDTH);
        this.dustTimer -= dt;
        if (this.onFloor && Math.abs(this.vx) > 90 && this.dustTimer <= 0) {
          this.dustTimer = 0.16;
          this.spawnBurst(world.particles, this.x - this.facing * 5, this.y + 7, 1, "#d9cfc1");
        }
        if (this.accelTimer > 0) {
          this.accelTimer -= dt;
          if (this.accelTimer <= 0 && Math.abs(inp.moveX) > 0.05) this.setAnim("move");
        }
        if (!this.onFloor) this.enterState("Fall", {}, world.particles);
        else if (this.jumpBuffer > 0 || inp.jumpJust) this.enterState("Jump", { isDouble: false }, world.particles);
        else if (this.canDodge() && inp.dodgeJust) this.enterState("Dodge", { dir: inp.moveX }, world.particles);
        else if (Math.abs(inp.moveX) <= 0.05 && Math.abs(this.vx) < 8) this.enterState("Idle", {}, world.particles);
      } else if (this.state === "Jump") {
        this.applyHoriz(inp.moveX, dt, false);
        if (inp.jumpReleased && this.vy < 0) this.vy *= CFG.jumpCut;
        const g = this.vy < 0 ? CFG.gravRise : CFG.gravFall;
        this.vy = Math.min(CFG.maxFall, this.vy + g * dt);
        this.moveAndCollide(dt, collidables, world.WORLD_WIDTH);
        if (this.canDodge() && inp.dodgeJust) this.enterState("Dodge", { dir: inp.moveX }, world.particles);
        else if (inp.jumpJust && this.canDoubleJump) this.enterState("Jump", { isDouble: true }, world.particles);
        else if (this.onFloor && this.vy >= 0) {
          this.onLanded(world.particles);
          this.enterState(Math.abs(inp.moveX) > 0.05 ? "Move" : "Idle", {}, world.particles);
        } else if (this.vy >= 0) this.enterState("Fall", {}, world.particles);
      } else if (this.state === "Fall") {
        this.applyHoriz(inp.moveX, dt, false);
        const g = this.vy < 0 ? CFG.gravRise : CFG.gravFall;
        this.vy = Math.min(CFG.maxFall, this.vy + g * dt);
        this.moveAndCollide(dt, collidables, world.WORLD_WIDTH);
        if (this.canDodge() && inp.dodgeJust) this.enterState("Dodge", { dir: inp.moveX }, world.particles);
        else if (inp.jumpJust) {
          if (this.coyote > 0) this.enterState("Jump", { isDouble: false }, world.particles);
          else if (this.canDoubleJump) this.enterState("Jump", { isDouble: true }, world.particles);
          else this.jumpBuffer = CFG.jumpBuffer;
        } else if (inp.jumpHeld && this.vy > 24 && this.glideFuel > 0.05) {
          this.enterState("Glide", {}, world.particles);
        } else if (this.onFloor) {
          this.onLanded(world.particles);
          if (this.jumpBuffer > 0) this.enterState("Jump", { isDouble: false }, world.particles);
          else this.enterState(Math.abs(inp.moveX) > 0.05 ? "Move" : "Idle", {}, world.particles);
        }
      } else if (this.state === "Glide") {
        this.applyHoriz(inp.moveX, dt, false);
        if (this.updraft > 0) {
          const target = -this.updraft, step = 520 * dt;
          this.vy = Math.abs(target - this.vy) <= step ? target : this.vy + Math.sign(target - this.vy) * step;
          this.glideFuel = Math.min(CFG.glideMaxFuel, this.glideFuel + dt * 1.5);
        } else {
          this.vy = Math.min(CFG.glideMaxFall, this.vy + CFG.glideGrav * dt);
          this.glideFuel = Math.max(0, this.glideFuel - dt);
        }
        this.moveAndCollide(dt, collidables, world.WORLD_WIDTH);
        if (this.canDodge() && inp.dodgeJust) this.enterState("Dodge", { dir: inp.moveX }, world.particles);
        else if (inp.jumpJust && this.canDoubleJump) this.enterState("Jump", { isDouble: true }, world.particles);
        else if (this.onFloor) {
          this.onLanded(world.particles);
          this.enterState(Math.abs(inp.moveX) > 0.05 ? "Move" : "Idle", {}, world.particles);
        } else if (!inp.jumpHeld || this.glideFuel <= 0) {
          this.enterState("Fall", {}, world.particles);
        }
      } else if (this.state === "Dodge") {
        this.dodgeTimer -= dt;
        this.dodgeGhostTimer -= dt;
        this.vx = this.dodgeDir * CFG.dodgeSpeed;
        this.vy = 0;
        this.moveAndCollide(dt, collidables, world.WORLD_WIDTH);
        if (this.dodgeGhostTimer <= 0) {
          const a = this.anims[this.anim];
          const fi = Math.min(a.frames.length - 1, Math.floor(this.animTime * a.fps));
          world.ghosts.push({ x: this.x, y: this.y, facing: this.facing, frame: a.frames[fi], life: 0.22, maxLife: 0.22 });
          this.dodgeGhostTimer = 0.04;
        }
        if (this.dodgeTimer <= 0) {
          this.vx *= 0.62;
          if (this.onFloor) this.enterState(Math.abs(inp.moveX) > 0.05 ? "Move" : "Idle", {}, world.particles);
          else this.enterState("Fall", {}, world.particles);
        }
      }

      const k = 1 - Math.exp(-16 * dt);
      this.scaleX += (1 - this.scaleX) * k;
      this.scaleY += (1 - this.scaleY) * k;
    }
  }

  G.POWERS = POWERS;
  G.PlayerController = PlayerController;
})();
