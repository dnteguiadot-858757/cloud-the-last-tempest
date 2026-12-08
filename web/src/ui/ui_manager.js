(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  class UIManager {
    constructor(canvas, ctx, pixelArt) {
      this.canvas = canvas;
      this.ctx = ctx;
      this.pixelArt = pixelArt;
      this.W = canvas.width;
      this.H = canvas.height;
    }

    render(world, player, abilities, enemySystem, inpState) {
      const ctx = this.ctx;
      const W = this.W;
      const H = this.H;
      const cam = world.cam;
      const tNow = player.hoverTime;

      let sx = 0, sy = 0;
      if (cam.shakeTimer > 0) {
        const d = cam.shake * (cam.shakeTimer / cam.shakeDur);
        sx = (Math.random() * 2 - 1) * d;
        sy = (Math.random() * 2 - 1) * d;
      }
      const camLeft = Math.round(cam.x - W * 0.5 + sx);
      const camTop = Math.round(cam.y - H * 0.5 + sy);

      // Plan 0 : Ciel Jour -> Crépuscule selon progression du niveau
      ctx.drawImage(world.skyDayImg, 0, 0);
      const duskFactor = world.isBossLevel
        ? 0.9
        : Math.max(0, Math.min(1, (player.x - world.WORLD_WIDTH * 0.42) / (world.WORLD_WIDTH * 0.35)));
      if (duskFactor > 0.01) {
        ctx.save();
        ctx.globalAlpha = duskFactor;
        ctx.drawImage(world.skyDuskImg, 0, 0);
        ctx.restore();
      }

      for (const c of world.bgClouds) {
        const cx = Math.round(c.x - camLeft * 0.14);
        const cy = Math.round(c.y - camTop * 0.04);
        if (cx + c.w < -20 || cx > W + 20) continue;
        const cloudTint = duskFactor > 0.5 ? "rgba(194, 151, 222, 0.36)" : "rgba(255, 255, 255, 0.50)";
        const cloudShade = duskFactor > 0.5 ? "rgba(93, 83, 153, 0.20)" : "rgba(164, 222, 234, 0.28)";
        const cloudBase = Math.round(cy + c.h - 3);
        ctx.fillStyle = cloudShade;
        ctx.fillRect(cx + 8, cloudBase, c.w - 16, 3);
        ctx.fillRect(cx + 15, cloudBase + 2, c.w - 30, 2);
        ctx.fillRect(cx + 10, cy + 8, c.w - 20, Math.max(2, c.h - 9));
        ctx.fillStyle = cloudTint;
        ctx.fillRect(cx + 5, cy + 7, c.w - 10, c.h - 6);
        ctx.fillRect(cx + 10, cy + 4, Math.max(8, Math.round(c.w * 0.26)), c.h - 3);
        ctx.fillRect(cx + Math.round(c.w * 0.34), cy + 1, Math.max(8, Math.round(c.w * 0.30)), c.h - 1);
        ctx.fillRect(cx + Math.round(c.w * 0.64), cy + 4, Math.max(7, Math.round(c.w * 0.22)), c.h - 4);
        ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
        ctx.fillRect(cx + 12, cy + 3, Math.max(4, Math.round(c.w * 0.22)), 2);
        ctx.fillRect(cx + Math.round(c.w * 0.39), cy + 2, Math.max(4, Math.round(c.w * 0.13)), 1);
        ctx.fillRect(cx + 6, cy + 8, Math.max(4, Math.round(c.w * 0.12)), 1);
        ctx.fillStyle = cloudShade;
        ctx.fillRect(cx + Math.round(c.w * 0.73), cy + c.h - 4, Math.max(4, Math.round(c.w * 0.12)), 1);
      }

      const farOff = -((Math.round(camLeft * 0.18) % W + W) % W);
      const farY = Math.round(85 - camTop * 0.06);
      ctx.drawImage(world.farPeaksImg, farOff, farY);
      ctx.drawImage(world.farPeaksImg, farOff + W, farY);

      const midOff = -((Math.round(camLeft * 0.42) % W + W) % W);
      const midY = Math.round(118 - camTop * 0.14);
      ctx.drawImage(world.midHillsImg, midOff, midY);
      ctx.drawImage(world.midHillsImg, midOff + W, midY);

      ctx.save();
      ctx.translate(-camLeft, -camTop);

      // Cascades
      for (const wf of world.waterfalls) {
        if (wf.x + wf.w < camLeft - 20 || wf.x > camLeft + W + 20) continue;
        ctx.fillStyle = world.worldTheme.water || "rgba(56, 200, 245, 0.72)";
        ctx.globalAlpha = 0.72;
        ctx.fillRect(wf.x, wf.y, wf.w, wf.h);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = "#e6fcff";
        for (let i = 0; i < 6; i++) {
          const sx2 = wf.x + 2 + ((i * 5) % Math.max(2, wf.w - 4));
          const sy2 = wf.y + ((Math.floor(tNow * 95 + i * 29)) % wf.h);
          ctx.fillRect(sx2, sy2, 2, 10);
        }
        ctx.fillRect(wf.x - 2, wf.y - 1, wf.w + 4, 3);
        ctx.globalAlpha = 1;
      }

      // Décors & Halos lumineux des lanternes
      for (const pr of world.props) {
        if (pr.x < camLeft - 80 || pr.x > camLeft + W + 80) continue;
        if (pr.type === "treeBig") ctx.drawImage(world.treeBig, Math.round(pr.x - world.treeBig.width / 2), Math.round(pr.y - world.treeBig.height));
        else if (pr.type === "treeMed") ctx.drawImage(world.treeMed, Math.round(pr.x - world.treeMed.width / 2), Math.round(pr.y - world.treeMed.height));
        else if (pr.type === "treeGlow") ctx.drawImage(world.treeGlow, Math.round(pr.x - world.treeGlow.width / 2), Math.round(pr.y - world.treeGlow.height));
        else if (pr.type === "arch") ctx.drawImage(world.archImg, Math.round(pr.x - 26), Math.round(pr.y - 60));
        else if (pr.type === "sign") {
          ctx.fillStyle = "#5c3c2b"; ctx.fillRect(pr.x - 1, pr.y - 12, 3, 12);
          ctx.fillStyle = "#916446"; ctx.fillRect(pr.x - 7, pr.y - 18, 15, 8);
          ctx.fillStyle = "#d9b489"; ctx.fillRect(pr.x - 5, pr.y - 16, 11, 2);
        } else if (pr.type === "lantern") {
          ctx.fillStyle = "#484259"; ctx.fillRect(pr.x - 1, pr.y - 20, 2, 20); ctx.fillRect(pr.x - 1, pr.y - 20, 6, 2);
          ctx.fillStyle = "rgba(255, 225, 110, 0.14)";
          ctx.beginPath(); ctx.arc(pr.x + 5, pr.y - 16, 16 + Math.sin(tNow * 6) * 1.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffec8a"; ctx.fillRect(pr.x + 4, pr.y - 18, 3, 4);
        }
      }

      // Courants d'air
      for (const w of world.winds) {
        if (w.x + w.w < camLeft - 20 || w.x > camLeft + W + 20) continue;
        ctx.fillStyle = "rgba(158, 247, 212, 0.12)";
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.fillStyle = "rgba(184, 255, 240, 0.78)";
        for (let i = 0; i < 14; i++) {
          const px = w.x + 5 + ((i * 19) % Math.max(8, w.w - 10));
          const py = w.y + w.h - (((tNow * (85 + (i % 3) * 20) + i * 27) % w.h));
          ctx.fillRect(Math.round(px), Math.round(py), 2, 6);
        }
      }

      // Lierre
      ctx.fillStyle = world.worldTheme.grassTop || "#449c36";
      for (const v of world.vines) {
        if (v.x < camLeft - 10 || v.x > camLeft + W + 10) continue;
        const sway = Math.round(Math.sin(tNow * 2 + v.x * 0.1) * 1.2);
        ctx.fillRect(v.x, v.y, 1, Math.floor(v.len * 0.5));
        ctx.fillRect(v.x + sway, v.y + Math.floor(v.len * 0.5), 1, Math.ceil(v.len * 0.5));
      }

      // Plateformes fixes, mobiles, friables
      for (const p of world.platforms) {
        if (p.x + p.w < camLeft - 10 || p.x > camLeft + W + 10) continue;
        ctx.drawImage(p.tex, p.x, p.y);
      }
      for (const mp of world.movingPlatforms) {
        ctx.drawImage(mp.tex, Math.round(mp.x), Math.round(mp.y));
      }
      for (const cp of world.crumblingPlatforms) {
        if (cp.hidden) continue;
        const jx = cp.state === "shaking" ? (Math.random() - 0.5) * 3 : 0;
        ctx.drawImage(cp.tex, Math.round(cp.x + jx), Math.round(cp.y));
      }

      // Pièges à pics
      for (const sp of world.spikes) {
        ctx.drawImage(sp.tex, sp.x, sp.y);
      }

      // Caisses destructibles
      for (const cr of world.crates) {
        if (!cr.broken) ctx.drawImage(world.crateImg, cr.x - 7, cr.y - 14);
      }

      // Herbes en petits bouquets animés et fleurs à cœur lumineux.
      for (const fl of world.flora) {
        if (fl.x < camLeft - 10 || fl.x > camLeft + W + 10) continue;
        const sway = Math.round(Math.sin(tNow * 2.7 + fl.x * 0.13) * 1.2);
        const base = Math.round(fl.x);
        const height = 3 + fl.kind % 3;
        ctx.fillStyle = "rgba(20, 40, 36, 0.28)";
        ctx.fillRect(base - 3, fl.y - 1, 7, 1);
        ctx.fillStyle = world.worldTheme.grassTop || "#48995a";
        ctx.fillRect(base - 3 + sway, fl.y - height, 1, height);
        ctx.fillRect(base + sway, fl.y - height - 1, 1, height + 1);
        ctx.fillRect(base + 3 + sway, fl.y - height + 1, 1, height - 1);
        ctx.fillStyle = world.worldTheme.grassEdge || "#b8f244";
        ctx.fillRect(base - 3 + sway, fl.y - height, 1, 2);
        ctx.fillRect(base + sway, fl.y - height - 1, 1, 2);
        ctx.fillStyle = "#315d40";
        ctx.fillRect(base - 1 + sway, fl.y - 2, 2, 1);
        if (fl.kind >= 3) {
          const bloom = fl.kind === 3 ? "#ffe99b" : fl.kind === 4 ? "#d7b7ff" : "#a8f4ed";
          ctx.fillStyle = bloom;
          ctx.fillRect(base + sway, fl.y - height - 3, 3, 2);
          ctx.fillRect(base - 1 + sway, fl.y - height - 2, 1, 1);
          ctx.fillStyle = "#fff8d5";
          ctx.fillRect(base + 1 + sway, fl.y - height - 2, 1, 1);
        }
      }

      // Champignons rebondisseurs
      for (const m of world.mushrooms) {
        const sy2 = 1 - m.squash * 0.35;
        const mh = Math.round(10 * sy2);
        ctx.fillStyle = "rgba(17, 28, 34, 0.30)"; ctx.fillRect(m.x - 12, m.y - 1, 24, 2);
        ctx.fillStyle = "#765348"; ctx.fillRect(m.x - 4, m.y - 7, 8, 7);
        ctx.fillStyle = "#e8d6be"; ctx.fillRect(m.x - 3, m.y - 7, 5, 6);
        ctx.fillStyle = "#fff1d0"; ctx.fillRect(m.x - 2, m.y - 6, 2, 3);
        ctx.fillStyle = "#6b2949"; ctx.fillRect(m.x - 11, m.y - mh - 3, 22, 7);
        ctx.fillStyle = "#b73861"; ctx.fillRect(m.x - 9, m.y - mh - 4, 18, 6);
        ctx.fillStyle = "#ef7086"; ctx.fillRect(m.x - 7, m.y - mh - 5, 13, 2);
        ctx.fillStyle = "#fff0d2"; ctx.fillRect(m.x - 6, m.y - mh - 2, 3, 2);
        ctx.fillRect(m.x + 3, m.y - mh - 3, 3, 2);
        ctx.fillStyle = "#7c3150"; ctx.fillRect(m.x - 9, m.y - mh + 2, 18, 1);
      }

      // Coffres
      for (const ch of world.chests) {
        ctx.fillStyle = "#5c3824"; ctx.fillRect(ch.x - 8, ch.y - 11, 16, 11);
        ctx.fillStyle = ch.opened ? "#8a5a3c" : "#b87a4b";
        ctx.fillRect(ch.x - 7, ch.y - (ch.opened ? 8 : 10), 14, ch.opened ? 7 : 9);
        ctx.fillStyle = "#ffe478";
        ctx.fillRect(ch.x - 7, ch.y - 6, 14, 2);
        ctx.fillRect(ch.x - 1, ch.y - 7, 2, 4);
      }

      // Checkpoints
      for (const cp of world.checkpoints) {
        ctx.fillStyle = "#4b4a63"; ctx.fillRect(cp.x - 4, cp.y - 20, 8, 20);
        ctx.fillStyle = "#6e6d8a"; ctx.fillRect(cp.x - 3, cp.y - 19, 6, 18);
        ctx.fillStyle = cp.active ? "#8affd4" : "#3a3a4d";
        ctx.fillRect(cp.x - 2, cp.y - 16, 4, 6);
      }

      // Portail final
      const spPos = world.sanctuaryPos;
      const unlockedPortal = !world.isBossLevel || world.miniBossDefeated;
      if (unlockedPortal) {
        ctx.fillStyle = "rgba(95, 225, 255, 0.22)";
        ctx.fillRect(spPos.x - 8, -220, 16, spPos.y + 220);
        ctx.fillStyle = "rgba(195, 250, 255, 0.65)";
        ctx.fillRect(spPos.x - 2, -220, 4, spPos.y + 220);
      }
      ctx.fillStyle = "#46425e"; ctx.fillRect(spPos.x - 22, spPos.y - 52, 44, 52);
      ctx.fillStyle = "#696387"; ctx.fillRect(spPos.x - 19, spPos.y - 49, 38, 49);
      ctx.fillStyle = "#212e4f"; ctx.fillRect(spPos.x - 12, spPos.y - 38, 24, 38);
      ctx.fillStyle = unlockedPortal ? `rgba(148, 232, 255, ${0.5 + 0.3 * Math.sin(tNow * 4)})` : "rgba(200, 75, 255, 0.42)";
      ctx.fillRect(spPos.x - 10, spPos.y - 36, 20, 36);

      // Orbes
      for (const o of world.orbs) {
        if (o.collected) continue;
        const oy = Math.round(o.y + Math.sin(tNow * 3.2 + o.phase) * 3);
        ctx.fillStyle = "rgba(150, 245, 255, 0.28)"; ctx.fillRect(o.x - 5, oy - 5, 10, 10);
        ctx.fillStyle = "#8eeeff"; ctx.fillRect(o.x - 3, oy - 3, 6, 6);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(o.x - 1, oy - 2, 2, 2);
      }

      // Butins
      for (const l of world.loots) {
        if (l.kind === "gold") {
          ctx.fillStyle = "#ffd95e"; ctx.fillRect(Math.round(l.x - 2), Math.round(l.y - 2), 4, 4);
        } else if (l.kind === "crystal") {
          ctx.fillStyle = "#85f2ff"; ctx.fillRect(Math.round(l.x - 2), Math.round(l.y - 3), 4, 6);
        } else {
          ctx.fillStyle = "#ff6b8b"; ctx.fillRect(Math.round(l.x - 2), Math.round(l.y - 2), 5, 5);
        }
      }

      // Ennemis & Indicateur Bouclier
      for (const e of enemySystem.enemies) {
        if (e.dead && !(e.deathTimer > 0)) continue;
        if (e.x < camLeft - 60 || e.x > camLeft + W + 60) continue;
        const bossFrames = e.isBoss && enemySystem.sprites.reaperVariants
          ? enemySystem.sprites.reaperVariants[e.worldIdx]
          : null;
        const frames = bossFrames || enemySystem.sprites[e.type];
        const animRate = e.aiState === "ATTACK" || e.attackAnimationTimer > 0 ? 12 : e.aiState === "WINDUP" ? 5 : e.isFlying ? 9 : 7;
        const fi = Math.floor(e.animTime * animRate) % frames.length;
        const spr = frames[fi];
        const dying = e.dead ? 1 - e.deathTimer / 0.34 : 0;
        const strike = e.attackAnimationTimer > 0 ? Math.sin((1 - e.attackAnimationTimer / 0.30) * Math.PI) : 0;
        const flinch = !e.dead ? Math.min(1, e.flashTimer / 0.14) : 0;
        ctx.save();
        if (!e.dead) {
          const shadowW = Math.max(12, Math.round(spr.width * 0.66 * (e.isFlying ? 0.82 : 1)));
          const shadowY = Math.round(e.y + (e.isFlying ? e.h * 0.58 : e.h * 0.44));
          ctx.fillStyle = "rgba(13, 20, 31, 0.30)";
          ctx.fillRect(Math.round(e.x - shadowW * 0.42), shadowY, Math.round(shadowW * 0.84), 2);
          ctx.fillStyle = "rgba(13, 20, 31, 0.18)";
          ctx.fillRect(Math.round(e.x - shadowW * 0.28), shadowY + 2, Math.round(shadowW * 0.56), 1);
        }
        const bob = e.dead ? -dying * 10 : Math.sin(e.animTime * (e.isBoss ? 3.1 : 4.4)) * (e.isBoss ? 1.25 : 0.65);
        const squashX = e.dead ? 1 - dying * 0.38 : 1 + strike * 0.12 + flinch * 0.10;
        const squashY = e.dead ? 1 - dying * 0.38 : 1 - strike * 0.08 - flinch * 0.08;
        const attackTilt = e.attackAnimationTimer > 0 && !e.isFlying ? (e.isBoss ? 0.12 : 0.08) * strike : 0;
        ctx.translate(Math.round(e.x), Math.round(e.y + bob));
        ctx.rotate(e.dead ? (e.deathFacing || e.facing) * dying * 0.72 : e.facing * attackTilt);
        ctx.scale(e.facing * squashX, squashY);
        if (e.dead) ctx.globalAlpha = Math.max(0, 1 - dying);
        if (e.isBoss) {
          ctx.shadowColor = e.bossColor || "#d78cff";
          ctx.shadowBlur = 8 + Math.round(Math.sin(tNow * 3.5) * 2) + Math.round(strike * 5);
        }
        ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
        ctx.shadowBlur = 0;
        if (e.isBlocking && !e.dead) {
          ctx.fillStyle = "#b8c7de";
          ctx.fillRect(e.w * 0.4, -10, 4, 18);
          ctx.fillStyle = "#c92836";
          ctx.fillRect(e.w * 0.4 + 1, -6, 2, 10);
        }
        if (e.flashTimer > 0 && !e.dead) {
          ctx.fillStyle = "rgba(255,255,255,0.6)";
          ctx.fillRect(-spr.width / 2, -spr.height / 2, spr.width, spr.height);
        }
        if (e.freezeTimer > 0 && !e.dead) {
          ctx.fillStyle = "rgba(155, 240, 255, 0.45)";
          ctx.fillRect(-e.w / 2 - 2, -e.h / 2 - 2, e.w + 4, e.h + 4);
        }
        ctx.restore();

        if (e.attackAnimationTimer > 0 && !e.dead) {
          const facing = e.attackAnimationFacing || e.facing;
          const strikeProgress = Math.max(0, 1 - e.attackAnimationTimer / 0.30);
          ctx.save();
          ctx.globalAlpha = 0.82 * Math.sin(strikeProgress * Math.PI);
          ctx.translate(Math.round(e.x + facing * (e.w * 0.35)), Math.round(e.y - 2));
          ctx.scale(facing, 1);
          ctx.fillStyle = e.isBoss ? (e.bossColor || "#ff795f") : e.type === "knight_red" ? "#ff9c76" : "#fff0c4";
          ctx.fillRect(0, -5, 3, 2);
          ctx.fillRect(4, -2, 4, 2);
          ctx.fillRect(9, 2, 3, 2);
          if (e.type === "mage") {
            ctx.fillStyle = "#fff9cb";
            ctx.fillRect(5, -9, 2, 2);
            ctx.fillRect(10, -6, 1, 1);
          }
          ctx.restore();
        }

        if (e.aiState === "WINDUP" && !e.dead) {
          const pulse = 0.68 + 0.32 * Math.sin(tNow * 22);
          const alertY = Math.round(e.y - e.h / 2 - 12);
          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.fillStyle = e.isBoss ? (e.bossColor || "#ff795f") : "#ffd07b";
          ctx.fillRect(Math.round(e.x - 8), alertY, 16, 2);
          ctx.fillRect(Math.round(e.x - 5), alertY - 2, 10, 1);
          ctx.fillStyle = "#fff7d5";
          ctx.font = "bold 8px monospace";
          ctx.textAlign = "center";
          ctx.fillText("!", Math.round(e.x), alertY - 3);
          ctx.restore();
        }

        if (!e.dead && e.hp < e.maxHp && !e.isBoss && e.type !== "reaper") {
          const bw = Math.max(16, e.w);
          ctx.fillStyle = "rgba(10,12,24,0.8)";
          ctx.fillRect(Math.round(e.x - bw / 2), Math.round(e.y - e.h / 2 - 6), bw, 3);
          ctx.fillStyle = "#ff5c77";
          ctx.fillRect(Math.round(e.x - bw / 2), Math.round(e.y - e.h / 2 - 6), Math.round(bw * (e.hp / e.maxHp)), 3);
        }
      }

      // Projectiles ennemis
      for (const pr of enemySystem.projectiles) {
        ctx.fillStyle = pr.color;
        ctx.fillRect(Math.round(pr.x - pr.radius), Math.round(pr.y - pr.radius), pr.radius * 2, pr.radius * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(pr.x - 1), Math.round(pr.y - 1), 2, 2);
      }

      // VFX Sorts
      for (const rc of abilities.rainClouds) {
        ctx.fillStyle = "rgba(70, 110, 175, 0.85)";
        ctx.fillRect(Math.round(rc.x - rc.w * 0.4), Math.round(rc.y - 8), Math.round(rc.w * 0.8), 14);
        ctx.fillStyle = "#9ad6ff";
        ctx.fillRect(Math.round(rc.x - rc.w * 0.35), Math.round(rc.y - 6), Math.round(rc.w * 0.7), 4);
      }
      for (const t of abilities.tornadoes) {
        const w = 14 + Math.sin(tNow * 24) * 4;
        ctx.fillStyle = "rgba(125, 245, 195, 0.72)";
        ctx.fillRect(Math.round(t.x - w), Math.round(t.y - 26), Math.round(w * 2), 8);
        ctx.fillRect(Math.round(t.x - w * 0.7), Math.round(t.y - 16), Math.round(w * 1.4), 10);
        ctx.fillRect(Math.round(t.x - w * 0.4), Math.round(t.y - 4), Math.round(w * 0.8), 10);
      }
      for (const sl of abilities.slashes) {
        const fade = Math.max(0, sl.life / sl.maxLife);
        const size = sl.w / 34;
        ctx.globalAlpha = sl.life / sl.maxLife;
        ctx.save();
        ctx.translate(Math.round(sl.x), Math.round(sl.y));
        ctx.scale(sl.facing, 1);
        ctx.fillStyle = sl.color;
        const sweep = Math.round((1 - fade) * 4);
        ctx.fillRect(1 + sweep, -1, Math.round(5 * size), 2);
        ctx.fillRect(Math.round(6 * size) + sweep, -4, Math.round(6 * size), 2);
        ctx.fillRect(Math.round(13 * size) + sweep, -7, Math.round(6 * size), 2);
        ctx.fillRect(Math.round(21 * size) + sweep, -9, Math.round(5 * size), 2);
        ctx.fillStyle = "#fff9dd";
        ctx.fillRect(2 + sweep, -1, Math.max(2, Math.round(3 * size)), 1);
        ctx.fillRect(Math.round(14 * size) + sweep, -7, Math.max(2, Math.round(3 * size)), 1);
        if (sl.combo === 3) {
          ctx.fillStyle = "rgba(255,255,255,0.72)";
          ctx.fillRect(Math.round(10 * size) + sweep, 4, Math.round(8 * size), 1);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      for (const pr of abilities.projectiles) {
        ctx.fillStyle = pr.color;
        ctx.fillRect(Math.round(pr.x - pr.radius), Math.round(pr.y - pr.radius), pr.radius * 2, pr.radius * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(pr.x - pr.radius * 0.45), Math.round(pr.y - pr.radius * 0.45), Math.max(2, Math.round(pr.radius * 0.9)), Math.max(2, Math.round(pr.radius * 0.9)));
      }
      for (const b of abilities.bolts) {
        ctx.globalAlpha = b.life / b.maxLife;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.skyStrike ? 3 : 2;
        if (b.ring) {
          ctx.beginPath();
          ctx.arc(Math.round(b.x1), Math.round(b.y1), b.radius * (1 - (b.life / b.maxLife) * 0.3), 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo((b.x1 + b.x2) * 0.5 + (Math.random() - 0.5) * 14, (b.y1 + b.y2) * 0.5 + (Math.random() - 0.5) * 14);
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();
          if (b.skyStrike) {
            ctx.fillStyle = "rgba(140, 240, 255, 0.45)";
            ctx.fillRect(Math.round(b.x2 - 12), Math.round(b.y2 - 5), 24, 6);
          }
        }
      }
      ctx.globalAlpha = 1;

      // Météo réaliste par monde
      if (!G.settings || G.settings.data.particlesEnabled) {
        const wType = world.worldTheme.weather;
        for (const wp of world.weatherParticles) {
          if (wp.x < camLeft - 10 || wp.x > camLeft + W + 10) continue;
          if (wType === "snow") {
            ctx.fillStyle = "rgba(255,255,255,0.85)";
            ctx.fillRect(Math.round(wp.x), Math.round(wp.y), 2, 2);
          } else if (wType === "sand") {
            ctx.fillStyle = "rgba(255,220,145,0.6)";
            ctx.fillRect(Math.round(wp.x), Math.round(wp.y), 4, 1);
          } else if (wType === "wind") {
            ctx.fillStyle = "rgba(185,255,235,0.55)";
            ctx.fillRect(Math.round(wp.x), Math.round(wp.y), 7, 1);
          } else if (wType === "embers") {
            ctx.fillStyle = "rgba(255,115,75,0.85)";
            ctx.fillRect(Math.round(wp.x), Math.round(wp.y), 2, 2);
          } else if (wType === "sparks") {
            ctx.fillStyle = "rgba(225,140,255,0.85)";
            ctx.fillRect(Math.round(wp.x), Math.round(wp.y), 2, 2);
          } else {
            ctx.fillStyle = "#fff08a";
            ctx.globalAlpha = 0.45 + 0.45 * Math.sin(wp.phase * 1.4);
            ctx.fillRect(Math.round(wp.x), Math.round(wp.y), 2, 2);
          }
        }
        ctx.globalAlpha = 1;
      }

      // Fantômes & Particules
      for (const g of world.ghosts) {
        ctx.save();
        ctx.globalAlpha = (g.life / g.maxLife) * 0.5;
        ctx.translate(Math.round(g.x), Math.round(g.y - 4));
        ctx.scale(g.facing, 1);
        ctx.drawImage(g.frame, -16, -16);
        ctx.restore();
      }
      if (!G.settings || G.settings.data.particlesEnabled) {
        for (const p of world.particles) {
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
        ctx.globalAlpha = 1;
      }

      // Héros
      const anim = player.anims[player.anim] || player.anims.idle;
      let frameIdx = Math.floor(player.animTime * anim.fps);
      frameIdx = anim.loop ? frameIdx % anim.frames.length : Math.min(anim.frames.length - 1, frameIdx);
      if (player.anim === "idle") {
        const idleCycle = player.animTime % 3.6;
        if (idleCycle > 3.36) frameIdx = 3;
        else frameIdx = Math.round(1 - Math.cos((idleCycle / 3.36) * Math.PI * 2));
      }
      const sprite = this.pixelArt.getTintedSprite(anim.frames[frameIdx], player.getActivePower(), player.flashAmount);
      const hoverY = Math.sin(player.hoverTime * 3.8) * (player.onFloor ? 1.4 : 0.6);
      const cadence = player.animTime * Math.PI * 4;
      let poseX = 1, poseY = 1, tilt = 0;
      if (player.state === "Move") {
        const step = Math.sin(cadence);
        poseX += step * 0.035;
        poseY -= step * 0.035;
        tilt = Math.max(-0.08, Math.min(0.08, player.vx * 0.00035));
      } else if (player.state === "Jump") {
        const lift = Math.max(0, Math.min(1, -player.vy / 280));
        poseX -= lift * 0.08;
        poseY += lift * 0.14;
        tilt = -player.facing * 0.035;
      } else if (player.state === "Fall") {
        poseX = 1.03;
        poseY = 0.96;
        tilt = Math.max(-0.06, Math.min(0.06, player.vx * 0.00025));
      } else if (player.state === "Glide") {
        const flutter = Math.sin(player.hoverTime * 16) * 0.035;
        poseX = 1.12 + flutter;
        poseY = 0.86 - flutter;
      } else if (player.state === "Dodge") {
        poseX = 1.26;
        poseY = 0.72;
      }

      // Ombre pixelisée qui s'aplatit en l'air pour mieux lire la hauteur.
      ctx.fillStyle = player.onFloor ? "rgba(10, 16, 28, 0.32)" : "rgba(10, 16, 28, 0.13)";
      const shadowScale = player.onFloor ? 1 : 0.68;
      ctx.fillRect(Math.round(player.x - 8 * shadowScale), Math.round(player.y + 8), Math.round(16 * shadowScale), 2);
      ctx.fillRect(Math.round(player.x - 5 * shadowScale), Math.round(player.y + 10), Math.round(10 * shadowScale), 1);

      // Filets d'air en pixels pendant le vol plané et la ruée.
      if (player.state === "Glide" || player.state === "Dodge") {
        const direction = player.state === "Dodge" ? (player.dodgeDir || player.facing) : player.facing;
        ctx.save();
        ctx.globalAlpha = player.state === "Dodge" ? 0.72 : 0.46;
        ctx.fillStyle = player.state === "Dodge" ? "#eafcff" : "#a8f6e4";
        for (let i = 0; i < 3; i++) {
          const sway = Math.round(Math.sin(player.hoverTime * 13 + i * 1.7) * 2);
          const trailY = Math.round(player.y - 7 + i * 7 + sway);
          const trailX = Math.round(player.x - direction * (12 + i * 7));
          ctx.fillRect(trailX - 5, trailY, 4 + (i % 2) * 2, 1);
          if (player.state === "Glide") ctx.fillRect(trailX, trailY + 2, 2, 1);
        }
        ctx.restore();
      }

      if (!(player.invulnTimer > 0 && Math.floor(tNow * 22) % 2 === 0)) {
        ctx.save();
        ctx.translate(Math.round(player.x), Math.round(player.y - 4 + hoverY));
        ctx.rotate(tilt);
        ctx.scale(player.facing * player.scaleX * poseX, player.scaleY * poseY);
        ctx.drawImage(sprite, -16, -16);
        ctx.restore();
      }

      if (player.shieldTimer > 0) {
        ctx.strokeStyle = "rgba(180, 240, 255, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(Math.round(player.x), Math.round(player.y - 2), 14 + Math.sin(tNow * 8), 0, Math.PI * 2);
        ctx.stroke();
      }

      if (inpState && inpState.attackHoldRatio > 0.1) {
        const cr = Math.round(14 * inpState.attackHoldRatio);
        ctx.fillStyle = "rgba(255, 232, 107, 0.78)";
        ctx.fillRect(Math.round(player.x - cr), Math.round(player.y + 10), cr * 2, 2);
      }

      ctx.font = "8px monospace";
      for (const dtTxt of abilities.damageTexts) {
        ctx.fillStyle = "#0b0f1b"; ctx.fillText(dtTxt.text, Math.round(dtTxt.x) + 1, Math.round(dtTxt.y) + 1);
        ctx.fillStyle = dtTxt.color; ctx.fillText(dtTxt.text, Math.round(dtTxt.x), Math.round(dtTxt.y));
      }

      ctx.restore();

      // Vignette rouge si PV critiques
      if (player.hp <= player.maxHp * 0.3) {
        const p = 0.14 + 0.08 * Math.sin(tNow * 6);
        ctx.strokeStyle = `rgba(255, 35, 65, ${p})`;
        ctx.lineWidth = 8;
        ctx.strokeRect(0, 0, W, H);
      }

      // HUD Haut gauche : Niveau actuel (1..36)
      ctx.font = "8px monospace";
      ctx.fillStyle = "rgba(12,16,30,0.72)";
      ctx.fillRect(8, 6, 178, 13);
      ctx.fillStyle = "#ffe885";
      ctx.fillText(`${world.levelData.name} (${world.levelNum}/36)`, 12, 15);

      // 5 Cœurs Pixel Art en haut à droite (rouge = actif, noir = perdu)
      const drawHeart = (hx, hy, alive) => {
        ctx.fillStyle = alive ? "#4d0e1e" : "#0a0a0f";
        ctx.fillRect(hx + 1, hy, 3, 1); ctx.fillRect(hx + 6, hy, 3, 1);
        ctx.fillRect(hx, hy + 1, 10, 4);
        ctx.fillRect(hx + 1, hy + 5, 8, 2);
        ctx.fillRect(hx + 3, hy + 7, 4, 1);
        ctx.fillRect(hx + 4, hy + 8, 2, 1);

        ctx.fillStyle = alive ? "#ff2e55" : "#14151c";
        ctx.fillRect(hx + 1, hy + 1, 3, 3);
        ctx.fillRect(hx + 6, hy + 1, 3, 3);
        ctx.fillRect(hx + 2, hy + 2, 6, 3);
        ctx.fillRect(hx + 2, hy + 5, 6, 1);
        ctx.fillRect(hx + 3, hy + 6, 4, 1);
        ctx.fillRect(hx + 4, hy + 7, 2, 1);
        if (alive) {
          ctx.fillStyle = "#ffd6df";
          ctx.fillRect(hx + 2, hy + 2, 1, 1);
        }
      };
      ctx.fillStyle = "rgba(12, 16, 30, 0.65)";
      ctx.fillRect(W - 73, 5, 67, 13);
      for (let i = 0; i < (player.maxHearts || 5); i++) {
        drawHeart(W - 70 + i * 13, 7, i < player.hearts);
      }

      // HUD Bas gauche
      const pwr = player.getActivePower();
      const cd = abilities.getPowerCooldown(pwr.id);
      const hudY = H - 38;
      const drawSlot = (x, y, keyTag, fillCol, subText, cdRatio = 0) => {
        ctx.fillStyle = "rgba(14, 18, 32, 0.88)"; ctx.fillRect(x, y, 22, 22);
        ctx.strokeStyle = "#6c7ca6"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, 21, 21);
        ctx.fillStyle = fillCol; ctx.fillRect(x + 4, y + 4, 14, 12);
        if (cdRatio > 0) {
          ctx.fillStyle = "rgba(10, 12, 22, 0.75)";
          ctx.fillRect(x + 1, y + 1, 20, Math.round(20 * cdRatio));
        }
        ctx.fillStyle = "#161d33"; ctx.fillRect(x + 5, y + 17, 12, 7);
        ctx.font = "7px monospace"; ctx.fillStyle = "#ffe885"; ctx.fillText(keyTag, x + 8, y + 23);
        if (subText) { ctx.fillStyle = "#ffffff"; ctx.fillText(subText, x + 3, y + 11); }
      };

      drawSlot(8, hudY, "H", player.potions > 0 ? "#d93b58" : "#443a47", `x${player.potions}`);
      drawSlot(34, hudY, "J", "#4b6eb5", "ATK");
      drawSlot(60, hudY, "K", pwr.color, "", cd > 0 ? Math.min(1, cd / Math.max(0.2, pwr.cooldown)) : 0);

      const barX = 8, barY = H - 11;
      ctx.fillStyle = "rgba(14, 18, 32, 0.9)"; ctx.fillRect(barX, barY, 134, 8);
      ctx.fillStyle = "#31cf65"; ctx.fillRect(barX + 1, barY + 1, Math.round(132 * (player.hp / player.maxHp)), 6);
      ctx.font = "7px monospace"; ctx.fillStyle = "#ffffff";
      ctx.fillText(`${player.hp}/${player.maxHp}`, barX + 48, barY + 6.5);

      ctx.fillStyle = "rgba(14, 18, 32, 0.85)"; ctx.fillRect(88, hudY + 2, 54, 5);
      ctx.fillStyle = "#4ec6ff"; ctx.fillRect(89, hudY + 3, Math.round(52 * (player.energy / player.maxEnergy)), 3);
      ctx.fillStyle = "rgba(14, 18, 32, 0.85)"; ctx.fillRect(88, hudY + 9, 54, 4);
      ctx.fillStyle = "#c8ffe8"; ctx.fillRect(89, hudY + 10, Math.round(52 * (player.glideFuel / player.CFG.glideMaxFuel)), 2);

      const pLvl = player.powerLevels ? (player.powerLevels[pwr.id] || 1) : 1;
      ctx.font = "8px monospace";
      ctx.fillStyle = "#0b0f1b"; ctx.fillText(`${pwr.name} Nv.${pLvl}`, 89, hudY + 22);
      ctx.fillStyle = pwr.color; ctx.fillText(`${pwr.name} Nv.${pLvl}`, 88, hudY + 21);

      // Mini-carte
      const mmW = 92, mmH = 28, mmX = W - mmW - 8, mmY = H - mmH - 8;
      ctx.fillStyle = "rgba(12, 16, 30, 0.78)"; ctx.fillRect(mmX, mmY, mmW, mmH);
      ctx.strokeStyle = "#5b6d99"; ctx.strokeRect(mmX + 0.5, mmY + 0.5, mmW - 1, mmH - 1);
      const mapScaleX = mmW / world.WORLD_WIDTH;
      const mapScaleY = mmH / 460;
      ctx.fillStyle = "#6c7ea8";
      for (const p of world.platforms) {
        ctx.fillRect(Math.round(mmX + p.x * mapScaleX), Math.round(mmY + (p.y + 180) * mapScaleY), Math.max(1, Math.round(p.w * mapScaleX)), 2);
      }
      ctx.fillStyle = "#8affd4";
      for (const cp of world.checkpoints) {
        if (cp.active) ctx.fillRect(Math.round(mmX + cp.x * mapScaleX), Math.round(mmY + (cp.y + 170) * mapScaleY), 2, 3);
      }
      ctx.fillStyle = "#ffe885";
      ctx.fillRect(Math.round(mmX + player.x * mapScaleX) - 1, Math.round(mmY + (player.y + 175) * mapScaleY) - 1, 3, 3);

      ctx.font = "8px monospace";
      const resTxt = `Or:${player.gold}  Cris:${player.crystals}  Orbes:${player.orbsCollected}`;
      ctx.fillStyle = "#0b0f1b"; ctx.fillText(resTxt, W - 155, mmY - 4);
      ctx.fillStyle = "#ffe885"; ctx.fillText(resTxt, W - 156, mmY - 5);

      const boss = enemySystem.getActiveMiniBoss(player);
      if (boss) {
        const bw = 260, bx = Math.round(W / 2 - bw / 2);
        ctx.fillStyle = "rgba(12, 16, 30, 0.88)"; ctx.fillRect(bx - 2, 22, bw + 4, 10);
        ctx.fillStyle = boss.phase === 2 ? "#fff0bd" : (boss.bossColor || "#d93232");
        ctx.fillRect(bx, 24, Math.round(bw * (boss.hp / boss.maxHp)), 6);
        ctx.font = "8px monospace"; ctx.fillStyle = "#ffffff";
        ctx.fillText(`${boss.name} (${boss.hp}/${boss.maxHp})`, bx + 4, 42);
      }

      if (world.bannerTimer > 0) {
        const alpha = Math.min(1, world.bannerTimer * 1.5);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = "10px monospace";
        const tw = ctx.measureText(world.bannerText).width;
        ctx.fillStyle = "rgba(14, 20, 38, 0.84)";
        ctx.fillRect(Math.round(W / 2 - tw / 2 - 12), 48, Math.round(tw + 24), 20);
        ctx.fillStyle = "#ffe885";
        ctx.fillText(world.bannerText, Math.round(W / 2 - tw / 2), 62);
        ctx.restore();
      }
    }
  }

  G.UIManager = UIManager;
})();
