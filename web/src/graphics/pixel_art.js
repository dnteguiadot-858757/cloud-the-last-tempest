(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  const PALETTE = {
    skyDayTop: "#1f54d6",
    skyDayMid: "#39a8c9",
    skyDayHorizon: "#a8f0e8",
    skyDuskTop: "#1b1438",
    skyDuskMid: "#3c2359",
    skyDuskHorizon: "#753c73",
    farMountain: "#315170",
    farHighlight: "#6097a8",
    midMountain: "#233c54",
    midHighlight: "#3b7549",
    grassEdge: "#b8f244",
    grassTop: "#6bc938",
    grassDark: "#38852c",
    brickTop: "#7d295c",
    brickFill: "#5c1d45",
    brickDark: "#38112b",
    stone: "#6e6e82",
    stoneLight: "#9898ad",
    stoneDark: "#454557",
    wood: "#7c523c",
    woodLight: "#a67553",
    water: "#38e8ff",
    waterDeep: "#1487a8",
    accentGlow: "#fff08a"
  };

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  // ---------------------------------------------------------------------------
  // Générateur des 3 Héros jouables (32x32 Pixel Art) :
  // 1. "cloud" (Le Nuage)
  // 2. "wizard_hat" (Le Chapeau de Magicien)
  // 3. "star" (L'Étoile)
  // ---------------------------------------------------------------------------
  const C_OUTLINE = hexToRgb("#4e6288");
  const C_SHADOW = hexToRgb("#c4d7f0");
  const C_BASE = hexToRgb("#f2f8ff");
  const C_HIGH = hexToRgb("#ffffff");
  const C_EYE = hexToRgb("#192038");
  const C_SHINE = hexToRgb("#ffffff");
  const C_CHEEK = hexToRgb("#f7b7d2");

  function drawEyes(setPx, exL, exR, ey, eyeMood, eyeColor = C_EYE, showCheeks = true) {
    if (eyeMood === "blink") {
      for (const dx of [-1, 0]) { setPx(exL + dx, ey + 1, eyeColor); setPx(exR + dx, ey + 1, eyeColor); }
    } else if (eyeMood === "hurt") {
      setPx(exL - 1, ey, eyeColor); setPx(exL, ey + 1, eyeColor); setPx(exL - 1, ey + 2, eyeColor);
      setPx(exR + 1, ey, eyeColor); setPx(exR, ey + 1, eyeColor); setPx(exR + 1, ey + 2, eyeColor);
    } else if (eyeMood === "happy") {
      setPx(exL - 1, ey + 1, eyeColor); setPx(exL, ey, eyeColor); setPx(exL + 1, ey + 1, eyeColor);
      setPx(exR - 1, ey + 1, eyeColor); setPx(exR, ey, eyeColor); setPx(exR + 1, ey + 1, eyeColor);
      if (showCheeks) { setPx(exL - 2, ey + 2, C_CHEEK); setPx(exR + 2, ey + 2, C_CHEEK); }
    } else if (eyeMood === "squint") {
      setPx(exL - 1, ey + 1, eyeColor); setPx(exL, ey + 1, eyeColor);
      setPx(exR, ey + 1, eyeColor); setPx(exR + 1, ey + 1, eyeColor);
    } else if (eyeMood === "wide") {
      for (const dy of [0, 1, 2]) for (const dx of [0, 1]) {
        setPx(exL + dx, ey + dy - 1, eyeColor); setPx(exR + dx, ey + dy - 1, eyeColor);
      }
      setPx(exL, ey - 1, C_SHINE); setPx(exR, ey - 1, C_SHINE);
    } else {
      for (const dy of [0, 1, 2]) { setPx(exL, ey + dy, eyeColor); setPx(exR, ey + dy, eyeColor); }
      setPx(exL, ey, C_SHINE); setPx(exR, ey, C_SHINE);
      if (showCheeks) { setPx(exL - 2, ey + 2, C_CHEEK); setPx(exR + 2, ey + 2, C_CHEEK); }
    }
  }

  function buildCloudFrame(ox, oy, sx, sy, eyeMood, phase, trailWisps = false, vaporRing = false) {
    const SIZE = 32;
    const off = makeCanvas(SIZE, SIZE);
    const octx = off.getContext("2d");
    const img = octx.createImageData(SIZE, SIZE);
    const d = img.data;
    const cx = 16 + ox, cy = 17 + oy;
    const puffShift = phase % 2 === 0 ? -1 : 1;
    const lobes = [
      [cx - 4.8 * sx, cy + 1.0 * sy, 4.6 * sx, 4.4 * sy],
      [cx + 4.8 * sx, cy + 1.0 * sy, 4.6 * sx, 4.4 * sy],
      [cx - 1.8 * sx, cy - 3.2 * sy, 5.2 * sx, 4.8 * sy],
      [cx + 2.4 * sx, cy - 2.3 * sy, 4.4 * sx, 4.2 * sy],
      [cx, cy + 1.4 * sy, 6.2 * sx, 4.6 * sy],
      [cx - 3.2 * sx, cy + (4.2 + puffShift * 0.4) * sy, 2.5 * sx, 2.2 * sy],
      [cx + 3.2 * sx, cy + (4.2 - puffShift * 0.4) * sy, 2.5 * sx, 2.2 * sy]
    ];
    const mask = new Uint8Array(SIZE * SIZE);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        for (const l of lobes) {
          const dx = (x - l[0]) / Math.max(0.5, l[2]);
          const dy = (y - l[1]) / Math.max(0.5, l[3]);
          if (dx * dx + dy * dy <= 1.0) { mask[y * SIZE + x] = 1; break; }
        }
      }
    }
    const setPx = (x, y, rgb, a = 255) => {
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
      const i = (y * SIZE + x) * 4;
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = a;
    };
    const hasN = (x, y) => {
      for (let oy2 = -1; oy2 <= 1; oy2++) for (let ox2 = -1; ox2 <= 1; ox2++) {
        if (!ox2 && !oy2) continue;
        const nx = x + ox2, ny = y + oy2;
        if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE && mask[ny * SIZE + nx] === 1) return true;
      }
      return false;
    };
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        if (mask[y * SIZE + x] === 1) {
          const relY = y - cy;
          setPx(x, y, relY < -2.6 * sy ? C_HIGH : relY > 2.2 * sy ? C_SHADOW : C_BASE);
        } else if (hasN(x, y)) {
          setPx(x, y, C_OUTLINE);
        }
      }
    }
    if (trailWisps) {
      const tx = Math.round(cx - 10 * sx), ty = Math.round(cy + 1);
      setPx(tx, ty - 1, C_SHADOW); setPx(tx - 1, ty, C_HIGH); setPx(tx - 3, ty + 2, C_SHADOW);
    }
    if (vaporRing) {
      const ry = Math.round(cy + 8.5);
      for (let rx = Math.floor(cx) - 5; rx <= Math.floor(cx) + 5; rx++) {
        if (Math.abs(rx - Math.floor(cx)) >= 2) setPx(rx, ry, (rx + phase) % 2 === 0 ? C_HIGH : C_SHADOW);
      }
    }
    drawEyes(setPx, Math.round(cx - 2.0 + ox * 0.4), Math.round(cx + 3.0 + ox * 0.4), Math.round(cy - 0.5), eyeMood);
    octx.putImageData(img, 0, 0);
    return off;
  }

  function buildWizardHatFrame(ox, oy, sx, sy, eyeMood, phase, trailWisps = false, vaporRing = false) {
    const SIZE = 32;
    const off = makeCanvas(SIZE, SIZE);
    const octx = off.getContext("2d");
    const img = octx.createImageData(SIZE, SIZE);
    const d = img.data;

    const HAT_OUT = hexToRgb("#1d1638");
    const HAT_DARK = hexToRgb("#3c2c73");
    const HAT_BASE = hexToRgb("#5a44a8");
    const HAT_HIGH = hexToRgb("#866ee0");
    const BAND = hexToRgb("#e8a838");
    const BAND_HIGH = hexToRgb("#fff099");
    const EYE_GLOW = hexToRgb("#fff275");

    const cx = 16 + ox;
    const cy = 18 + oy;
    const tipBend = (phase % 2 === 0 ? -2.2 : -0.6) - ox * 0.8;

    const mask = new Uint8Array(SIZE * SIZE);
    const part = new Uint8Array(SIZE * SIZE); // 1=cone, 2=band, 3=brim, 4=shadow face

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const rx = (x - cx) / sx;
        const ry = (y - cy) / sy;

        // Large bord du chapeau (ellipse en bas)
        if ((rx * rx) / (11.2 * 11.2) + ((ry - 2.0) * (ry - 2.0)) / (3.3 * 3.3) <= 1.0) {
          mask[y * SIZE + x] = 1;
          part[y * SIZE + x] = ry > 2.2 ? 4 : 3;
          continue;
        }
        // Cône pointu recourbé vers l'arrière
        if (ry >= -12.5 && ry <= 1.5) {
          const t = (ry + 12.5) / 14.0; // 0 pointe -> 1 base
          const coneCenter = tipBend * (1 - t) * (1 - t);
          const halfW = 1.0 + t * 5.8;
          if (Math.abs(rx - coneCenter) <= halfW) {
            mask[y * SIZE + x] = 1;
            part[y * SIZE + x] = (ry >= -1.2 && ry <= 1.4) ? 2 : 1;
          }
        }
      }
    }

    const setPx = (x, y, rgb, a = 255) => {
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
      const i = (y * SIZE + x) * 4;
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = a;
    };
    const hasN = (x, y) => {
      for (let oy2 = -1; oy2 <= 1; oy2++) for (let ox2 = -1; ox2 <= 1; ox2++) {
        if (!ox2 && !oy2) continue;
        const nx = x + ox2, ny = y + oy2;
        if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE && mask[ny * SIZE + nx] === 1) return true;
      }
      return false;
    };

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const idx = y * SIZE + x;
        if (mask[idx] === 1) {
          const p = part[idx];
          if (p === 2) {
            setPx(x, y, Math.abs(x - cx) < 2 ? BAND_HIGH : BAND);
          } else if (p === 4) {
            setPx(x, y, HAT_OUT);
          } else if (p === 3) {
            setPx(x, y, (x - cx) < -2 ? HAT_HIGH : HAT_BASE);
          } else {
            setPx(x, y, (x - cx) < -1 ? HAT_HIGH : (x - cx) > 2 ? HAT_DARK : HAT_BASE);
          }
        } else if (hasN(x, y)) {
          setPx(x, y, HAT_OUT);
        }
      }
    }

    // Petite étoile décorative sur le cône + boucle dorée
    setPx(Math.round(cx), Math.round(cy - 6 * sy), BAND_HIGH);
    setPx(Math.round(cx), Math.round(cy), BAND_HIGH);

    // Petites étincelles sous le chapeau
    if (trailWisps || vaporRing) {
      setPx(Math.round(cx - 8), Math.round(cy + 5), BAND_HIGH);
      setPx(Math.round(cx + 8), Math.round(cy + 4), BAND_HIGH);
    }

    // Yeux magiques brillants sous le bord du chapeau
    drawEyes(setPx, Math.round(cx - 2.2 + ox * 0.4), Math.round(cx + 2.8 + ox * 0.4), Math.round(cy + 2.0), eyeMood, EYE_GLOW, false);
    octx.putImageData(img, 0, 0);
    return off;
  }

  function buildStarFrame(ox, oy, sx, sy, eyeMood, phase, trailWisps = false, vaporRing = false) {
    const SIZE = 32;
    const off = makeCanvas(SIZE, SIZE);
    const octx = off.getContext("2d");
    const img = octx.createImageData(SIZE, SIZE);
    const d = img.data;

    const ST_OUT = hexToRgb("#734219");
    const ST_DARK = hexToRgb("#e08b28");
    const ST_BASE = hexToRgb("#ffd447");
    const ST_HIGH = hexToRgb("#fff7b2");

    const cx = 16 + ox;
    const cy = 16.5 + oy;
    const mask = new Uint8Array(SIZE * SIZE);

    // Étoile dodue à 5 branches (forme douce type Kirby/Mario Star)
    const outerR = 10.6;
    const innerR = 5.4;
    const rot = (phase % 2 === 0 ? 0.0 : 0.04) - Math.PI / 2;

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const dx = (x - cx) / sx;
        const dy = (y - cy) / sy;
        const dist = Math.hypot(dx, dy);
        let ang = Math.atan2(dy, dx) - rot;
        while (ang < 0) ang += Math.PI * 2;
        const sector = (Math.PI * 2) / 5;
        const local = Math.abs((ang % sector) - sector * 0.5) / (sector * 0.5);
        const maxR = innerR + (outerR - innerR) * (1 - local);
        if (dist <= maxR) mask[y * SIZE + x] = 1;
      }
    }

    const setPx = (x, y, rgb, a = 255) => {
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
      const i = (y * SIZE + x) * 4;
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = a;
    };
    const hasN = (x, y) => {
      for (let oy2 = -1; oy2 <= 1; oy2++) for (let ox2 = -1; ox2 <= 1; ox2++) {
        if (!ox2 && !oy2) continue;
        const nx = x + ox2, ny = y + oy2;
        if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE && mask[ny * SIZE + nx] === 1) return true;
      }
      return false;
    };

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        if (mask[y * SIZE + x] === 1) {
          const relY = y - cy;
          setPx(x, y, relY < -2.2 * sy ? ST_HIGH : relY > 2.8 * sy ? ST_DARK : ST_BASE);
        } else if (hasN(x, y)) {
          setPx(x, y, ST_OUT);
        }
      }
    }

    if (trailWisps || vaporRing) {
      setPx(Math.round(cx - 9), Math.round(cy + 2), ST_HIGH);
      setPx(Math.round(cx + 9), Math.round(cy - 3), ST_HIGH);
    }

    drawEyes(setPx, Math.round(cx - 2.0 + ox * 0.4), Math.round(cx + 2.8 + ox * 0.4), Math.round(cy - 0.5), eyeMood, C_EYE, true);
    octx.putImageData(img, 0, 0);
    return off;
  }

  function createHeroAnims(heroType = "cloud") {
    const fn = heroType === "wizard_hat" ? buildWizardHatFrame
      : heroType === "star" ? buildStarFrame
      : buildCloudFrame;

    return {
      idle: { fps: 6, loop: true, frames: [
        fn(0, 0, 1.0, 1.0, "normal", 0),
        fn(0, -1, 1.02, 0.98, "normal", 1),
        fn(0, -1, 1.0, 1.0, "normal", 2),
        fn(0, 0, 0.98, 1.02, "blink", 3)
      ]},
      move: { fps: 10, loop: true, frames: [
        fn(1, 0, 1.06, 0.94, "focus", 0, true),
        fn(1, -1, 1.03, 0.97, "focus", 1, true),
        fn(1, 0, 1.08, 0.92, "focus", 2, true),
        fn(1, -1, 1.02, 0.98, "focus", 3, true)
      ]},
      accelerate: { fps: 12, loop: false, frames: [
        fn(2, 0, 1.14, 0.88, "focus", 0, true),
        fn(2, -1, 1.10, 0.92, "focus", 1, true)
      ]},
      jump: { fps: 10, loop: false, frames: [
        fn(0, -1, 0.84, 1.18, "wide", 0),
        fn(0, -2, 0.90, 1.10, "wide", 1)
      ]},
      double_jump: { fps: 14, loop: false, frames: [
        fn(0, -1, 1.14, 0.88, "wide", 0, false, true),
        fn(0, -2, 0.92, 1.12, "wide", 1, false, true),
        fn(0, -1, 1.00, 1.00, "normal", 2, false, false)
      ]},
      fall: { fps: 8, loop: true, frames: [
        fn(0, 1, 0.90, 1.12, "normal", 0),
        fn(0, 1, 0.88, 1.14, "normal", 1)
      ]},
      glide: { fps: 8, loop: true, frames: [
        fn(0, -1, 1.28, 0.74, "normal", 0),
        fn(0, 0, 1.32, 0.72, "normal", 1),
        fn(0, -1, 1.26, 0.76, "normal", 2)
      ]},
      dodge: { fps: 14, loop: false, frames: [
        fn(2, 0, 1.22, 0.76, "squint", 0, true),
        fn(2, 0, 1.18, 0.80, "squint", 1, true)
      ]},
      attack: { fps: 14, loop: false, frames: [
        fn(2, 0, 1.16, 0.88, "focus", 0, true),
        fn(3, 0, 1.20, 0.86, "wide", 1, true),
        fn(1, 0, 1.02, 0.98, "normal", 2)
      ]},
      attack_charged: { fps: 12, loop: false, frames: [
        fn(-1, 0, 0.84, 1.14, "squint", 0),
        fn(3, -1, 1.26, 0.82, "wide", 1, true, true),
        fn(1, 0, 1.04, 0.96, "normal", 2)
      ]},
      hurt: { fps: 10, loop: false, frames: [
        fn(-1, 0, 0.82, 1.15, "hurt", 0),
        fn(0, 1, 1.10, 0.88, "hurt", 1)
      ]},
      victory: { fps: 8, loop: true, frames: [
        fn(0, -2, 0.95, 1.08, "happy", 0),
        fn(0, -3, 1.00, 1.02, "happy", 1),
        fn(0, -1, 1.04, 0.96, "happy", 2)
      ]},
      defeat: { fps: 6, loop: false, frames: [
        fn(0, 1, 0.92, 0.92, "hurt", 0),
        fn(0, 3, 0.78, 0.78, "blink", 1),
        fn(0, 5, 0.60, 0.55, "blink", 2)
      ]},
      transform: { fps: 12, loop: false, frames: [
        fn(0, 0, 0.85, 0.85, "squint", 0),
        fn(0, -2, 1.18, 1.16, "wide", 1, false, true),
        fn(0, -1, 1.08, 1.06, "wide", 2, false, true),
        fn(0, 0, 1.00, 1.00, "normal", 3)
      ]}
    };
  }

  // ---------------------------------------------------------------------------
  // Ennemis Pixel Art inspirés des visuels fournis (Images 2, 6, 8, 9, 10)
  // ---------------------------------------------------------------------------
  function buildEnemySprites() {
    // 1. Champignon Monstre (Image 10)
    const shroomFrames = [0, 1].map((f) => {
      const c = makeCanvas(24, 24);
      const g = c.getContext("2d");
      const sq = f === 1 ? 1 : 0;
      // Chapeau rouge à pois blancs
      g.fillStyle = "#5c1424"; g.fillRect(3, 2 + sq, 18, 8);
      g.fillStyle = "#b82a46"; g.fillRect(4, 3 + sq, 16, 6);
      g.fillStyle = "#f2dfce"; g.fillRect(6, 3 + sq, 3, 2); g.fillRect(14, 4 + sq, 3, 2);
      // Pied beige & visage grinçant
      g.fillStyle = "#c4b099"; g.fillRect(7, 10 + sq, 10, 13 - sq);
      g.fillStyle = "#e0ceb8"; g.fillRect(8, 10 + sq, 8, 12 - sq);
      // Yeux blancs & bouche dentée
      g.fillStyle = "#ffffff"; g.fillRect(9, 12 + sq, 2, 2); g.fillRect(13, 12 + sq, 2, 2);
      g.fillStyle = "#2b1016"; g.fillRect(9, 16 + sq, 6, 3);
      g.fillStyle = "#ffffff"; g.fillRect(9, 16 + sq, 1, 1); g.fillRect(11, 16 + sq, 1, 1); g.fillRect(13, 16 + sq, 1, 1);
      // Petits bras griffus
      g.fillStyle = "#c4b099"; g.fillRect(4, 14 + sq, 3, 3); g.fillRect(17, 14 + sq, 3, 3);
      return c;
    });

    // 2. Chauve-souris d'Éther à 3 yeux (Image 6)
    const batFrames = [0, 1].map((f) => {
      const c = makeCanvas(28, 20);
      const g = c.getContext("2d");
      // Corps violet arrondi + oreilles
      g.fillStyle = "#191124"; g.fillRect(10, 5, 8, 10);
      g.fillStyle = "#694c8a"; g.fillRect(11, 6, 6, 8);
      g.fillRect(11, 4, 2, 2); g.fillRect(15, 4, 2, 2);
      // 3 yeux ambre lumineux
      g.fillStyle = "#ffbf5e";
      g.fillRect(13, 7, 2, 2);
      g.fillRect(11, 10, 2, 2);
      g.fillRect(15, 10, 2, 2);
      // Grandes ailes déployées
      g.fillStyle = "#483366";
      if (f === 0) {
        g.fillRect(2, 5, 8, 5); g.fillRect(18, 5, 8, 5);
        g.fillStyle = "#2b1d40"; g.fillRect(4, 10, 4, 2); g.fillRect(20, 10, 4, 2);
      } else {
        g.fillRect(3, 10, 7, 5); g.fillRect(18, 10, 7, 5);
      }
      return c;
    });

    // 3. Chevalier Rouge Corrompu (Image 9)
    const knightRedFrames = [0, 1].map((f) => {
      const c = makeCanvas(24, 28);
      const g = c.getContext("2d");
      // Panache rouge + cape
      g.fillStyle = "#c92836";
      g.fillRect(9, 1 + f, 7, 3);
      g.fillRect(4, 11, 4, 12);
      // Casque sombre & visière incandescente
      g.fillStyle = "#2d3242"; g.fillRect(8, 4, 8, 8);
      g.fillStyle = "#565e78"; g.fillRect(9, 5, 6, 5);
      g.fillStyle = "#ff6a2b"; g.fillRect(10, 7, 2, 2); g.fillRect(13, 7, 2, 2);
      // Armure & épée
      g.fillStyle = "#3f465c"; g.fillRect(7, 12, 10, 10);
      g.fillStyle = "#8a95b2"; g.fillRect(17, 10 - f, 6, 2);
      g.fillStyle = "#c92836"; g.fillRect(8, 16, 8, 3);
      // Jambes
      g.fillStyle = "#1f2330";
      g.fillRect(8 + f, 22, 3, 6); g.fillRect(13 - f, 22, 3, 6);
      return c;
    });

    // 4. Chevalier Cornu Azur (Image 8)
    const knightBlueFrames = [0, 1].map((f) => {
      const c = makeCanvas(26, 26);
      const g = c.getContext("2d");
      // Cornes dorées
      g.fillStyle = "#f2b830";
      g.fillRect(7, 2, 3, 5); g.fillRect(16, 2, 3, 5);
      // Casque & armure turquoise
      g.fillStyle = "#192638"; g.fillRect(8, 5, 10, 8);
      g.fillStyle = "#359ec4"; g.fillRect(9, 6, 8, 6);
      g.fillStyle = "#101624"; g.fillRect(12, 8, 3, 4);
      g.fillStyle = "#23789c"; g.fillRect(6, 13, 14, 8);
      g.fillStyle = "#5cd2f5"; g.fillRect(7, 14, 12, 4);
      // Hallebarde lumineuse
      g.fillStyle = "#7a5338"; g.fillRect(19, 14 - f, 5, 2);
      g.fillStyle = "#c9f7ff"; g.fillRect(22, 11 - f, 4, 7);
      // Pieds
      g.fillStyle = "#1e1f3d";
      g.fillRect(8 + f, 21, 4, 5); g.fillRect(14 - f, 21, 4, 5);
      return c;
    });

    // 5. Mage des Heures (distance)
    const mageFrames = [0, 1].map((f) => {
      const c = makeCanvas(22, 26);
      const g = c.getContext("2d");
      const bob = f === 1 ? -1 : 0;
      g.fillStyle = "#4d2f45"; g.fillRect(6, 7 + bob, 10, 17);
      g.fillStyle = "#7d4868"; g.fillRect(7, 8 + bob, 8, 13);
      g.fillStyle = "#3b2236"; g.fillRect(6, 2 + bob, 10, 7);
      g.fillStyle = "#ffcf69"; g.fillRect(11, 5 + bob, 3, 2);
      g.fillStyle = "#8a6445"; g.fillRect(17, 6 + bob, 2, 18);
      g.fillStyle = f === 0 ? "#ffe478" : "#ff85b3"; g.fillRect(16, 3 + bob, 4, 4);
      return c;
    });

    // 6. Faucheur aux Flammes Violettes (Mini-Boss / Boss inspiré Image 2)
    const reaperFrames = [0, 1].map((f) => {
      const c = makeCanvas(48, 48);
      const g = c.getContext("2d");
      const bob = f === 1 ? -1 : 0;
      // Flammes magiques violettes/jaunes
      g.fillStyle = "#6222bf";
      g.fillRect(14, 2 + bob, 8, 10);
      g.fillRect(28, 14 - bob, 7, 10);
      g.fillStyle = "#c84bff";
      g.fillRect(12, 8 + bob, 10, 12);
      g.fillRect(26, 18 + bob, 8, 8);
      g.fillStyle = "#fff58c";
      g.fillRect(16, 13 + bob, 5, 6);
      // Armure sombre massive
      g.fillStyle = "#181d2b";
      g.fillRect(14, 14 + bob, 18, 22);
      g.fillStyle = "#36415c";
      g.fillRect(16, 16 + bob, 14, 16);
      g.fillStyle = "#596a91";
      g.fillRect(12, 15 + bob, 6, 7);
      g.fillRect(26, 15 + bob, 6, 7);
      // Jambes
      g.fillStyle = "#131724";
      g.fillRect(12, 36, 7, 10);
      g.fillRect(27, 36, 7, 10);
      // Grande Faux Runique
      g.fillStyle = "#2b3242";
      g.fillRect(6, 28 + bob, 32, 3);
      g.fillStyle = "#7a8da6";
      g.fillRect(34, 14 + bob, 6, 26);
      g.fillRect(28, 36 + bob, 10, 5);
      g.fillStyle = "#b5cce6";
      g.fillRect(38, 16 + bob, 4, 20);
      return c;
    });

    return {
      shroom: shroomFrames,
      bat: batFrames,
      knight_red: knightRedFrames,
      knight_blue: knightBlueFrames,
      mage: mageFrames,
      reaper: reaperFrames
    };
  }

  // ---------------------------------------------------------------------------
  // Décors inspirés des Images 1, 5, 11 (Jour vibrant -> Crépuscule observatoire)
  // ---------------------------------------------------------------------------
  function makeSkyStrip(W, H, mode = "day", worldTheme = null) {
    const c = makeCanvas(W, H);
    const g = c.getContext("2d");
    const wt = worldTheme || {};
    const grad = g.createLinearGradient(0, 0, 0, H);
    if (mode === "dusk") {
      grad.addColorStop(0, wt.duskTop || PALETTE.skyDuskTop);
      grad.addColorStop(0.55, wt.duskMid || PALETTE.skyDuskMid);
      grad.addColorStop(1, wt.duskHorizon || PALETTE.skyDuskHorizon);
    } else {
      grad.addColorStop(0, wt.skyTop || PALETTE.skyDayTop);
      grad.addColorStop(0.55, wt.skyMid || PALETTE.skyDayMid);
      grad.addColorStop(1, wt.skyHorizon || PALETTE.skyDayHorizon);
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    if (mode === "dusk") {
      for (let i = 0; i < 48; i++) {
        const sx = (i * 73 + 19) % W;
        const sy = (i * 41 + 7) % 120;
        g.fillStyle = i % 3 === 0 ? "rgba(255,248,190,0.8)" : "rgba(210,220,255,0.45)";
        g.fillRect(sx, sy, 1, 1);
      }
      // Grande Lune dorée ou Éclipse cosmique (Image 7 & 11)
      const mx = 240, my = 86;
      const isEclipse = wt.id === "aetheria_finale";
      g.fillStyle = isEclipse ? "rgba(255, 85, 85, 0.20)" : "rgba(255, 240, 165, 0.14)";
      g.beginPath(); g.arc(mx, my, 46, 0, Math.PI * 2); g.fill();
      g.fillStyle = isEclipse ? "rgba(255, 110, 90, 0.38)" : "rgba(255, 242, 180, 0.30)";
      g.beginPath(); g.arc(mx, my, 32, 0, Math.PI * 2); g.fill();
      g.fillStyle = isEclipse ? "#1a0814" : "#fff6bd";
      g.beginPath(); g.arc(mx, my, 22, 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = "rgba(235, 250, 255, 0.72)";
      const clouds = [[30, 178, 44], [95, 162, 52], [175, 182, 42], [260, 166, 56], [355, 152, 62], [440, 174, 48]];
      for (const [cx, cy, r] of clouds) {
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = "rgba(195, 232, 245, 0.45)";
      g.fillRect(0, 185, W, H - 185);
    }
    return c;
  }

  function makeFarPeaksStrip(W) {
    const c = makeCanvas(W, 185);
    const g = c.getContext("2d");
    for (let x = 0; x < W; x++) {
      const wave = Math.sin(x * 0.025) * 20 + Math.cos(x * 0.068) * 10;
      const topY = Math.max(12, Math.min(175, Math.floor(96 + wave)));
      g.fillStyle = "rgba(88, 128, 176, 0.45)";
      g.fillRect(x, topY, 1, 185 - topY);
    }
    // Silhouette lointaine d'observatoire / remparts (Image 5)
    g.fillStyle = "rgba(44, 34, 78, 0.65)";
    g.fillRect(320, 62, 34, 65);
    g.beginPath(); g.arc(337, 62, 17, Math.PI, 0); g.fill();
    g.fillStyle = "rgba(255, 175, 75, 0.85)";
    g.fillRect(331, 78, 3, 9);
    g.fillRect(338, 78, 3, 9);
    return c;
  }

  function makeMidHillsStrip(W) {
    const c = makeCanvas(W, 155);
    const g = c.getContext("2d");
    for (let x = 0; x < W; x++) {
      const wave = Math.sin(x * 0.036 + 1.2) * 14 + Math.cos(x * 0.09) * 7;
      const topY = Math.max(24, Math.min(145, Math.floor(82 + wave)));
      g.fillStyle = "rgba(43, 66, 98, 0.65)";
      g.fillRect(x, topY, 1, 155 - topY);
    }
    return c;
  }

  function makePlatformCanvas(w, h, style = "grass", worldTheme = null) {
    const c = makeCanvas(w, h);
    const g = c.getContext("2d");
    const wt = worldTheme || {};
    const grassEdge = wt.grassEdge || PALETTE.grassEdge;
    const grassTop = wt.grassTop || PALETTE.grassTop;
    const brickTop = wt.brickTop || PALETTE.brickTop;
    const brickFill = wt.brickFill || PALETTE.brickFill;
    const brickDark = wt.brickDark || PALETTE.brickDark;

    if (style === "moving") {
      g.fillStyle = "#2d3b59"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#7cf5ff"; g.fillRect(0, 0, w, 2);
      g.fillStyle = "#48689c"; g.fillRect(2, 3, w - 4, h - 5);
      g.fillStyle = "#ffe885"; g.fillRect(Math.floor(w / 2) - 4, 4, 8, 4);
      return c;
    }
    if (style === "crumble") {
      g.fillStyle = "#6e4e3d"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#c9a37d"; g.fillRect(0, 0, w, 2);
      g.fillStyle = "#3b271d";
      for (let x = 6; x < w; x += 12) {
        g.fillRect(x, 2, 1, 5);
        g.fillRect(x + 2, 7, 1, 4);
      }
      return c;
    }
    if (style === "bridge") {
      g.fillStyle = PALETTE.stoneDark; g.fillRect(0, 0, w, h);
      g.fillStyle = PALETTE.stoneLight; g.fillRect(0, 0, w, 2);
      g.fillStyle = PALETTE.stone;
      for (let x = 0; x < w; x += 12) g.fillRect(x + 1, 2, 10, h - 3);
      return c;
    }
    if (style === "stone") {
      g.fillStyle = PALETTE.stone; g.fillRect(0, 0, w, h);
      g.fillStyle = PALETTE.stoneLight; g.fillRect(0, 0, w, 2);
      g.fillStyle = PALETTE.stoneDark; g.fillRect(0, h - 1, w, 1);
      for (let y = 3; y < h - 2; y += 6) {
        for (let x = (y % 12 === 3 ? 0 : 6); x < w; x += 12) g.fillRect(x, y, 1, 5);
        g.fillRect(0, y, w, 1);
      }
      for (let x = 2; x < w - 4; x += 11) {
        g.fillStyle = grassTop; g.fillRect(x, 0, 5, 2);
        g.fillStyle = grassEdge; g.fillRect(x + 1, 0, 3, 1);
      }
      return c;
    }

    g.fillStyle = brickFill;
    g.fillRect(0, 0, w, h);

    const brickH = Math.min(h, 24);
    for (let y = 4; y < brickH; y += 5) {
      g.fillStyle = brickDark;
      g.fillRect(0, y, w, 1);
      const off = (Math.floor(y / 5) % 2) * 5;
      for (let x = off; x < w; x += 10) g.fillRect(x, y, 1, 5);
      g.fillStyle = brickTop;
      g.fillRect(1, y + 1, w - 2, 1);
    }

    if (h > 26) {
      g.fillStyle = PALETTE.stone;
      g.fillRect(2, 24, w - 4, h - 24);
      g.fillStyle = PALETTE.stoneLight;
      g.fillRect(2, 24, w - 4, 2);
      g.fillStyle = PALETTE.stoneDark;
      for (let y = 30; y < h; y += 10) g.fillRect(2, y, w - 4, 2);
    }

    for (let x = 0; x < w; x++) {
      g.fillStyle = grassEdge; g.fillRect(x, 0, 1, 2);
      g.fillStyle = grassTop; g.fillRect(x, 2, 1, 2);
      if (x % 7 === 0 && h > 10) {
        const hang = 3 + (x % 4);
        g.fillStyle = brickDark;
        g.fillRect(x, 4, 2, Math.min(h - 4, hang));
      }
    }
    return c;
  }

  function makeCrateSprite() {
    const c = makeCanvas(14, 14);
    const g = c.getContext("2d");
    g.fillStyle = "#4d2f1e"; g.fillRect(0, 0, 14, 14);
    g.fillStyle = "#8c5b3b"; g.fillRect(1, 1, 12, 12);
    g.fillStyle = "#b57e56"; g.fillRect(2, 2, 10, 2);
    g.fillStyle = "#5c3924";
    for (let i = 2; i < 12; i++) g.fillRect(i, i, 1, 1);
    return c;
  }

  function makeSpikesSprite(w) {
    const c = makeCanvas(w, 8);
    const g = c.getContext("2d");
    for (let x = 0; x < w - 5; x += 7) {
      g.fillStyle = "#454c66";
      g.fillRect(x, 5, 6, 3);
      g.fillRect(x + 1, 3, 4, 2);
      g.fillStyle = "#d9e8ff";
      g.fillRect(x + 2, 0, 2, 4);
    }
    return c;
  }

  function makeTreeSprite(scale = 1, canopy = "green") {
    const w = Math.round(56 * scale), h = Math.round(76 * scale);
    const c = makeCanvas(w, h);
    const g = c.getContext("2d");
    const tw = Math.max(5, Math.round(9 * scale));
    const tx = Math.floor(w / 2 - tw / 2);

    // Tronc détaillé
    g.fillStyle = "#48455c"; g.fillRect(tx, Math.round(h * 0.40), tw, Math.round(h * 0.60));
    g.fillStyle = "#6c6885"; g.fillRect(tx + 1, Math.round(h * 0.42), Math.max(2, Math.floor(tw / 2)), Math.round(h * 0.56));
    g.fillStyle = "#353345"; g.fillRect(tx - 4, h - 3, tw + 8, 3);

    const cDark = canopy === "violet" ? "#2d1a38" : "#223b3b";
    const cMid = canopy === "violet" ? "#54295e" : "#3a7347";
    const cLight = canopy === "violet" ? "#8c3d7a" : "#c8eb57";

    const blobs = [
      [w * 0.5, h * 0.24, w * 0.36],
      [w * 0.28, h * 0.35, w * 0.26],
      [w * 0.72, h * 0.34, w * 0.26],
      [w * 0.5, h * 0.40, w * 0.29]
    ];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        for (const [bx, by, br] of blobs) {
          if (Math.hypot(x - bx, y - by) <= br) {
            if (x > bx + br * 0.1 && y < by + br * 0.15) g.fillStyle = cLight;
            else if (y > by + br * 0.28) g.fillStyle = cDark;
            else g.fillStyle = cMid;
            g.fillRect(x, y, 1, 1);
            break;
          }
        }
      }
    }
    // Yeux runiques bleus si arbre crépusculaire (Image 5)
    if (canopy === "violet") {
      g.fillStyle = "#66e8ff";
      g.fillRect(tx + 2, Math.round(h * 0.55), 3, 3);
      g.fillRect(tx + 4, Math.round(h * 0.68), 2, 2);
    }
    return c;
  }

  function makeArchSprite() {
    const c = makeCanvas(52, 60);
    const g = c.getContext("2d");
    g.fillStyle = PALETTE.stoneDark;
    g.fillRect(4, 10, 10, 50); g.fillRect(38, 10, 10, 50); g.fillRect(2, 6, 48, 10);
    g.fillStyle = PALETTE.stone;
    g.fillRect(5, 11, 8, 48); g.fillRect(39, 11, 8, 48); g.fillRect(4, 7, 44, 8);
    g.fillStyle = PALETTE.stoneLight; g.fillRect(4, 7, 44, 2);
    g.fillStyle = PALETTE.grassTop;
    g.fillRect(6, 6, 18, 3); g.fillRect(30, 6, 12, 2);
    g.fillStyle = "#66e8ff"; g.fillRect(24, 9, 4, 4);
    return c;
  }

  const tintCanvas = makeCanvas(32, 32);
  const tintCtx = tintCanvas.getContext("2d");

  function getTintedSprite(baseFrame, power, flashAmount) {
    if (power.tintStrength <= 0.01 && flashAmount <= 0.01) return baseFrame;
    tintCtx.clearRect(0, 0, 32, 32);
    tintCtx.drawImage(baseFrame, 0, 0);
    const img = tintCtx.getImageData(0, 0, 32, 32);
    const d = img.data;
    const pRgb = hexToRgb(power.color);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      if (lum > 0.45 && power.tintStrength > 0.01) {
        const m = Math.min(1, (lum - 0.45) / 0.45) * power.tintStrength;
        d[i] = Math.round(d[i] * (1 - m) + (d[i] * pRgb[0] / 230) * m);
        d[i + 1] = Math.round(d[i + 1] * (1 - m) + (d[i + 1] * pRgb[1] / 230) * m);
        d[i + 2] = Math.round(d[i + 2] * (1 - m) + (d[i + 2] * pRgb[2] / 230) * m);
      }
      if (flashAmount > 0.01) {
        d[i] = Math.round(d[i] + (255 - d[i]) * flashAmount);
        d[i + 1] = Math.round(d[i + 1] + (255 - d[i + 1]) * flashAmount);
        d[i + 2] = Math.round(d[i + 2] + (255 - d[i + 2]) * flashAmount);
      }
    }
    tintCtx.putImageData(img, 0, 0);
    return tintCanvas;
  }

  G.PALETTE = PALETTE;
  G.pixelArt = {
    createHeroAnims,
    createCloudAnims: () => createHeroAnims("cloud"),
    buildEnemySprites,
    makeSkyStrip,
    makeFarPeaksStrip,
    makeMidHillsStrip,
    makePlatformCanvas,
    makeCrateSprite,
    makeSpikesSprite,
    makeTreeSprite,
    makeArchSprite,
    getTintedSprite
  };
})();
