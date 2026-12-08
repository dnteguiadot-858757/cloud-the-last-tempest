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
      move: { fps: 12, loop: true, frames: [
        fn(1, 0, 1.06, 0.94, "focus", 0, true),
        fn(2, -2, 1.02, 0.98, "focus", 1, true),
        fn(0, -1, 0.96, 1.08, "focus", 2),
        fn(-1, 0, 1.06, 0.94, "focus", 3, true),
        fn(0, -2, 1.02, 0.98, "focus", 4, true),
        fn(1, -1, 0.96, 1.08, "focus", 5)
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

  // Créatures dessinées en couches de pixels : contour, matière, lumière,
  // reflets et détails d'animation restent lisibles à l'échelle du jeu.
  function buildEnemySprites() {
    const frame = (w, h, paint) => {
      const c = makeCanvas(w, h), g = c.getContext("2d");
      g.imageSmoothingEnabled = false;
      paint(g);
      return c;
    };
    const box = (g, color, x, y, w, h) => {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    };

    const shroomFrames = Array.from({ length: 4 }, (_, f) => {
      const bob = f === 1 ? -2 : f === 2 ? 1 : 0;
      const squash = f === 2 ? 2 : 0;
      return frame(32, 38, (g) => {
        box(g, "rgba(14, 23, 31, 0.35)", 7, 34, 19, 2);
        // Pied charnu, ombre à droite et reflets crème.
        box(g, "#493034", 10, 17 + bob, 13, 17 - squash);
        box(g, "#c3ad8d", 11, 18 + bob, 10, 14 - squash);
        box(g, "#ead6b0", 12, 18 + bob, 5, 12 - squash);
        box(g, "#8c745f", 20, 20 + bob, 3, 12 - squash);
        box(g, "#f4e4c4", 13, 19 + bob, 2, 2);
        box(g, "#493034", 7, 23 + bob, 4, 5);
        box(g, "#493034", 22, 22 + bob, 4, 6);
        box(g, "#c3ad8d", 6, 21 + bob, 5, 3);
        box(g, "#ead6b0", 23, 21 + bob, 4, 3);
        box(g, "#493034", 4, 22 + bob, 3, 2);
        box(g, "#493034", 25, 22 + bob, 3, 2);
        // Chapeau rouge en plusieurs rangées pour une silhouette de champignon.
        box(g, "#351b2b", 8, 9 + bob + squash, 16, 3);
        box(g, "#351b2b", 5, 12 + bob + squash, 22, 3);
        box(g, "#351b2b", 3, 15 + bob + squash, 26, 3);
        box(g, "#5a1e36", 7, 10 + bob + squash, 18, 6);
        box(g, "#a82d4c", 5, 13 + bob + squash, 20, 4);
        box(g, "#e45469", 7, 10 + bob + squash, 13, 2);
        box(g, "#f18a86", 9, 10 + bob + squash, 7, 1);
        box(g, "#4e1e35", 4, 16 + bob + squash, 24, 2);
        // Taches ivoire, ombrées en dessous.
        for (const [x, y, w] of [[8, 12, 4], [18, 11, 4], [13, 15, 3]]) {
          box(g, "#842743", x + 1, y + 1 + bob + squash, w, 2);
          box(g, "#fff0d2", x, y + bob + squash, w, 2);
          box(g, "#fffaf0", x, y + bob + squash, Math.max(1, w - 1), 1);
        }
        // Visage malicieux : yeux vert d'or et petites dents.
        box(g, "#422330", 12, 23 + bob, 3, 4);
        box(g, "#422330", 19, 23 + bob, 3, 4);
        box(g, "#f8d977", 13, 24 + bob, 2, 2);
        box(g, "#f8d977", 20, 24 + bob, 2, 2);
        box(g, "#261d2a", 13, 29 + bob, 9, 3);
        box(g, "#fff0d2", 14, 29 + bob, 2, 2);
        box(g, "#fff0d2", 18, 29 + bob, 2, 2);
        box(g, "#e45469", 10, 27 + bob, 2, 1);
        box(g, "#e45469", 23, 27 + bob, 2, 1);
        if (f === 3) {
          box(g, "rgba(255, 228, 140, 0.55)", 2, 8, 2, 2);
          box(g, "#fff5c4", 1, 7, 1, 1);
        }
      });
    });

    const batFrames = Array.from({ length: 4 }, (_, f) => frame(40, 30, (g) => {
      const wings = [
        [[3, 7, 12, 6], [25, 7, 12, 6], [6, 13, 8, 4], [26, 13, 8, 4]],
        [[2, 4, 12, 5], [26, 4, 12, 5], [6, 9, 8, 5], [26, 9, 8, 5]],
        [[5, 10, 10, 7], [25, 10, 10, 7], [8, 16, 7, 3], [25, 16, 7, 3]],
        [[7, 13, 9, 5], [24, 13, 9, 5], [10, 18, 6, 2], [24, 18, 6, 2]]
      ][f];
      box(g, "rgba(40, 20, 59, 0.25)", 9, 26, 22, 2);
      for (const [x, y, w, h] of wings) box(g, "#201b35", x, y, w, h);
      const wingTint = f % 2 ? "#66477f" : "#795497";
      box(g, wingTint, 4, wings[0][1] + 1, 10, 3);
      box(g, wingTint, 26, wings[1][1] + 1, 10, 3);
      box(g, "#382b52", 7, 14, 8, 3);
      box(g, "#382b52", 25, 14, 8, 3);
      box(g, "#171729", 14, 6, 12, 18);
      box(g, "#3a2c5e", 15, 7, 10, 15);
      box(g, "#705493", 16, 8, 4, 9);
      box(g, "#9b79b7", 17, 8, 2, 4);
      box(g, "#211a34", 14, 3, 4, 6);
      box(g, "#211a34", 22, 3, 4, 6);
      box(g, "#a77cb8", 15, 3, 2, 3);
      box(g, "#a77cb8", 23, 3, 2, 3);
      box(g, "rgba(255, 173, 85, 0.24)", 17, 11, 9, 8);
      box(g, "#ffc66e", 17, 11, 2, 2);
      box(g, "#ffc66e", 21, 15, 2, 2);
      box(g, "#fff2bd", 17, 11, 1, 1);
      box(g, "#fff2bd", 21, 15, 1, 1);
      box(g, "#211a34", 16, 23, 3, 4);
      box(g, "#211a34", 22, 23, 3, 4);
      box(g, "#d9a6ef", 12, 11, 2, 1);
      box(g, "#d9a6ef", 26, 11, 2, 1);
    }));

    const redKnightFrames = Array.from({ length: 4 }, (_, f) => frame(34, 42, (g) => {
      const step = f === 1 ? 2 : f === 3 ? -2 : 0;
      const swordY = f === 2 ? 9 : f === 3 ? 13 : 11;
      box(g, "rgba(17, 20, 31, 0.34)", 8, 39, 20, 2);
      box(g, "#301d2a", 5, 15, 8, 22);
      box(g, "#791f35", 6, 15, 6, 19);
      box(g, "#c63a48", 6, 16, 2, 12);
      box(g, "#f08069", 8, 18, 1, 5);
      box(g, "#201e2d", 11 + step, 33, 5, 7);
      box(g, "#201e2d", 20 - step, 33, 5, 7);
      box(g, "#746c76", 10 + step, 38, 7, 2);
      box(g, "#746c76", 19 - step, 38, 7, 2);
      // Armure segmentée, avec plaques et reflets de métal.
      box(g, "#211f31", 9, 14, 17, 20);
      box(g, "#48495d", 10, 16, 15, 15);
      box(g, "#79829a", 11, 16, 5, 5);
      box(g, "#596174", 16, 17, 8, 8);
      box(g, "#b7a989", 12, 17, 2, 2);
      box(g, "#303045", 11, 23, 13, 7);
      box(g, "#9e3447", 12, 25, 11, 4);
      box(g, "#e25455", 13, 25, 5, 2);
      box(g, "#211f31", 7, 16, 5, 9);
      box(g, "#898697", 7, 16, 4, 5);
      box(g, "#211f31", 23, 16, 5, 9);
      box(g, "#777789", 24, 17, 4, 4);
      // Casque en trois plans et braises à la place du visage.
      box(g, "#211f31", 11, 5, 15, 12);
      box(g, "#737487", 12, 6, 12, 8);
      box(g, "#a7a2a0", 13, 6, 4, 4);
      box(g, "#363548", 17, 7, 7, 7);
      box(g, "#1d1d2c", 13, 10, 10, 4);
      box(g, "#ff784e", 14, 11, 3, 2);
      box(g, "#ff784e", 20, 11, 3, 2);
      box(g, "#fff2b4", 15, 11, 1, 1);
      box(g, "#fff2b4", 21, 11, 1, 1);
      box(g, "#8e263d", 16, 2, 6, 4);
      box(g, "#d94a4a", 18, 1, 4, 3);
      box(g, "#ffab70", 20, 2, 2, 1);
      // Épée et garde.
      box(g, "#3a2a2b", 27, swordY + 7, 3, 13);
      box(g, "#c6cad4", 28, swordY, 2, 11);
      box(g, "#f9efd1", 28, swordY + 1, 1, 8);
      box(g, "#d49a54", 25, swordY + 9, 7, 2);
      box(g, "#f3c77a", 28, swordY + 9, 2, 4);
    }));

    const blueKnightFrames = Array.from({ length: 4 }, (_, f) => frame(38, 44, (g) => {
      const step = f === 1 ? 2 : f === 3 ? -2 : 0;
      const bob = f === 2 ? -1 : 0;
      box(g, "rgba(13, 25, 36, 0.38)", 7, 41, 24, 2);
      box(g, "#d5a64c", 9, 4, 4, 8);
      box(g, "#f5d681", 10, 2, 3, 5);
      box(g, "#d5a64c", 25, 4, 4, 8);
      box(g, "#f5d681", 25, 2, 3, 5);
      box(g, "#142838", 11, 8 + bob, 16, 12);
      box(g, "#287c9a", 12, 9 + bob, 14, 9);
      box(g, "#54c3d4", 13, 9 + bob, 6, 4);
      box(g, "#a1f3e8", 14, 10 + bob, 3, 2);
      box(g, "#132436", 17, 13 + bob, 8, 5);
      box(g, "#ffdc7b", 16, 14 + bob, 3, 2);
      box(g, "#ffdc7b", 22, 14 + bob, 3, 2);
      box(g, "#152838", 8, 19, 22, 15);
      box(g, "#287c9a", 10, 20, 18, 12);
      box(g, "#51b8d0", 11, 20, 14, 4);
      box(g, "#90e4e1", 12, 21, 7, 2);
      box(g, "#195671", 20, 22, 6, 8);
      box(g, "#d9aa55", 17, 20, 3, 13);
      box(g, "#f6d478", 18, 20, 1, 11);
      box(g, "#172536", 9 + step, 33, 7, 8);
      box(g, "#172536", 22 - step, 33, 7, 8);
      box(g, "#596c7b", 8 + step, 39, 9, 3);
      box(g, "#596c7b", 21 - step, 39, 9, 3);
      // Hallebarde, métal froid et bord lumineux.
      box(g, "#624a39", 32, 14 - bob, 2, 26);
      box(g, "#b9d6dc", 30, 11 - bob, 6, 7);
      box(g, "#efffff", 32, 10 - bob, 3, 5);
      box(g, "#67d8e8", 30, 16 - bob, 5, 2);
      box(g, "#dcae62", 29, 24, 5, 2);
    }));

    const mageFrames = Array.from({ length: 4 }, (_, f) => frame(34, 44, (g) => {
      const bob = f === 1 ? -2 : f === 3 ? 1 : 0;
      const orb = f % 2 ? "#ffeaa1" : "#9ef6ff";
      box(g, "rgba(24, 19, 39, 0.30)", 8, 41, 18, 2);
      box(g, "#211c31", 8, 19 + bob, 20, 18);
      box(g, "#633454", 10, 20 + bob, 16, 15);
      box(g, "#9b526a", 11, 21 + bob, 7, 12);
      box(g, "#4e294b", 18, 22 + bob, 6, 13);
      box(g, "#2b2338", 10, 31 + bob, 16, 5);
      box(g, "#b56876", 11, 32 + bob, 7, 2);
      box(g, "#221d31", 10, 8 + bob, 15, 14);
      box(g, "#54304d", 11, 9 + bob, 12, 10);
      box(g, "#1d1a2b", 12, 14 + bob, 11, 5);
      box(g, "#f8c963", 14, 15 + bob, 3, 2);
      box(g, "#f8c963", 19, 15 + bob, 3, 2);
      box(g, "#fff3bd", 15, 15 + bob, 1, 1);
      box(g, "#fff3bd", 20, 15 + bob, 1, 1);
      box(g, "#261c31", 8, 8 + bob, 19, 4);
      box(g, "#402445", 7, 6 + bob, 20, 4);
      box(g, "#714263", 9, 5 + bob, 15, 3);
      box(g, "#be7180", 11, 5 + bob, 7, 2);
      box(g, "#f1d68c", 18, 19 + bob, 4, 3);
      // Bâton incrusté d'une gemme, avec petite lueur en damier.
      box(g, "#47332f", 28, 12, 2, 29);
      box(g, "#b58b5a", 28, 15, 1, 20);
      box(g, "rgba(137, 229, 255, 0.20)", 25, 3 + bob, 8, 8);
      box(g, "#4fcce0", 27, 5 + bob, 5, 5);
      box(g, orb, 28, 4 + bob, 3, 4);
      box(g, "#fff7d0", 28, 4 + bob, 1, 1);
      box(g, "#f2d184", 25, 39, 6, 2);
    }));

    const reaperFrames = Array.from({ length: 6 }, (_, f) => frame(68, 68, (g) => {
      const bob = f === 1 || f === 4 ? -2 : f === 3 ? 1 : 0;
      const armLift = f === 2 || f === 5 ? -5 : 0;
      const hem = f % 2;
      box(g, "rgba(12, 10, 25, 0.34)", 10, 63, 49, 3);
      // Halo en fragments, jamais un disque lisse.
      box(g, "rgba(174, 57, 255, 0.14)", 16, 11 + bob, 36, 39);
      box(g, "rgba(255, 117, 104, 0.16)", 22, 5 + bob, 24, 47);
      // Bras et manteau en pans déchirés.
      box(g, "#191624", 17, 22 + bob, 34, 31);
      box(g, "#2d2136", 13, 27 + bob, 8, 25);
      box(g, "#2d2136", 48, 25 + bob + armLift, 9, 26);
      box(g, "#54283f", 16, 30 + bob, 8, 21);
      box(g, "#6b3449", 50, 29 + bob + armLift, 5, 19);
      box(g, "#120f1d", 17, 49 + bob, 7, 11 + hem);
      box(g, "#120f1d", 25, 52 + bob + hem, 7, 9);
      box(g, "#120f1d", 34, 50 + bob, 7, 12 - hem);
      box(g, "#120f1d", 43, 52 + bob + hem, 8, 9);
      box(g, "#bd4959", 21, 47 + bob, 2, 7);
      box(g, "#bd4959", 39, 48 + bob, 2, 7);
      box(g, "#e86d70", 22, 51 + bob, 1, 4);
      box(g, "#e86d70", 40, 52 + bob, 1, 4);
      // Capuche pointue, doublure rouge et visage de crâne.
      box(g, "#171421", 23, 5 + bob, 21, 5);
      box(g, "#171421", 19, 10 + bob, 29, 5);
      box(g, "#171421", 22, 15 + bob, 24, 4);
      box(g, "#332139", 25, 7 + bob, 15, 8);
      box(g, "#583047", 28, 9 + bob, 10, 5);
      box(g, "#100e18", 27, 14 + bob, 15, 12);
      box(g, "#29202e", 29, 15 + bob, 11, 7);
      box(g, "#ff795f", 29, 17 + bob, 4, 3);
      box(g, "#ff795f", 36, 17 + bob, 4, 3);
      box(g, "#fff0c8", 30, 17 + bob, 2, 1);
      box(g, "#fff0c8", 37, 17 + bob, 2, 1);
      box(g, "#e7c895", 32, 22 + bob, 5, 2);
      box(g, "#f4dfaf", 33, 24 + bob, 3, 2);
      // Bois flottant et bois d'os sculpté.
      box(g, "#3a2638", 8, 24 + armLift, 2, 40);
      box(g, "#8b5d58", 8, 25 + armLift, 1, 31);
      box(g, "#d6bd8b", 10, 26 + armLift, 22, 3);
      box(g, "#f1dda7", 11, 25 + armLift, 17, 1);
      box(g, "#473043", 9, 29 + armLift, 17, 2);
      box(g, "#a43d61", 24, 26 + armLift, 7, 4);
      box(g, "#f29b82", 25, 27 + armLift, 4, 2);
      // Corne-couronne et éclats d'énergie.
      box(g, "#211b30", 24, 3 + bob, 3, 7);
      box(g, "#211b30", 40, 3 + bob, 3, 7);
      box(g, "#765173", 22, 1 + bob, 3, 3);
      box(g, "#765173", 42, 1 + bob, 3, 3);
      box(g, "#d76eaa", 25, 4 + bob, 2, 3);
      box(g, "#d76eaa", 40, 4 + bob, 2, 3);
      if (f === 2 || f === 5) {
        box(g, "#ffb16f", 53, 18 + bob, 3, 3);
        box(g, "#fff0bd", 55, 19 + bob, 2, 2);
      }
    }));

    const bossAccents = ["#91efbd", "#ffd083", "#9beaff", "#91f3df", "#f4d281", "#ff806a"];
    const reaperVariants = bossAccents.map((accent, variant) => reaperFrames.map((base, f) => frame(68, 68, (g) => {
      g.drawImage(base, 0, 0);
      g.fillStyle = accent;
      if (variant === 0) {
        // Le Gardien des Saisons porte des bois de racine et des pousses.
        box(g, "#293b37", 21, 5, 3, 9); box(g, "#293b37", 44, 5, 3, 9);
        box(g, accent, 18, 3, 4, 2); box(g, accent, 46, 3, 4, 2);
        box(g, "#c7f4bf", 20, 2, 2, 2); box(g, "#c7f4bf", 46, 2, 2, 2);
        box(g, "#d4f5b8", 46, 35 + (f % 2), 3, 2);
      } else if (variant === 1) {
        // Le Seigneur des Heures est coiffé d'un diadème de sable et d'or.
        box(g, "#6c3d31", 23, 5, 22, 4); box(g, accent, 24, 3, 20, 3);
        box(g, accent, 25, 0, 3, 5); box(g, "#fff0ae", 33, 0, 3, 5); box(g, accent, 41, 0, 3, 5);
        box(g, "#fff2be", 31, 4, 5, 2); box(g, "#f2aa70", 48, 36, 3, 3);
      } else if (variant === 2) {
        // La Reine d'Hiver porte des éclats de glace en guise de cornes.
        box(g, "#315f83", 18, 8, 5, 9); box(g, accent, 19, 3, 3, 8);
        box(g, "#d9fbff", 20, 2, 2, 4); box(g, "#315f83", 45, 8, 5, 9);
        box(g, accent, 46, 3, 3, 8); box(g, "#d9fbff", 47, 2, 2, 4);
        box(g, "#e3ffff", 26, 31, 2, 2); box(g, "#e3ffff", 40, 38, 2, 2);
      } else if (variant === 3) {
        // Le Dieu des Courants est entouré d'un anneau brisé par le vent.
        box(g, "#234c4d", 23, 0, 19, 2); box(g, accent, 27, 1, 12, 2);
        box(g, accent, 18, 4, 2, 5); box(g, "#c8fff1", 16, 2, 2, 3);
        box(g, accent, 47, 6, 2, 7); box(g, "#c8fff1", 49, 4, 2, 3);
        box(g, accent, 51, 34 + (f % 2), 8, 1); box(g, "#c8fff1", 55, 37, 5, 1);
      } else if (variant === 4) {
        // Chronos porte une couronne-horloge marquée de quatre repères.
        box(g, "#4d385d", 23, 2, 22, 2); box(g, accent, 25, 0, 18, 2);
        box(g, accent, 21, 4, 2, 4); box(g, accent, 45, 4, 2, 4);
        box(g, "#fff0b6", 33, 2, 2, 5); box(g, "#fff0b6", 31, 5, 5, 1);
        box(g, accent, 53, 21, 2, 2); box(g, "#fff0b6", 55, 20, 1, 4);
      } else {
        // L'Ultime Tempête est fendue par un halo d'éclipse rouge.
        box(g, "#501f36", 22, 1, 8, 3); box(g, accent, 23, 0, 6, 2);
        box(g, accent, 39, 0, 8, 3); box(g, "#ffd19a", 44, 1, 3, 2);
        box(g, "#ffbd83", 18, 5, 2, 3); box(g, "#ffbd83", 49, 7, 2, 3);
        box(g, accent, 31, 31, 7, 3); box(g, "#ffd19a", 33, 32, 3, 1);
        if (f % 2 === 0) box(g, "#ffbd83", 50, 42, 4, 2);
      }
    })));

    return {
      shroom: shroomFrames,
      bat: batFrames,
      knight_red: redKnightFrames,
      knight_blue: blueKnightFrames,
      mage: mageFrames,
      reaper: reaperFrames,
      reaperVariants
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
      // Soleil en mosaïque et brume d'altitude : des formes nettes gardent
      // l'aspect pixel art au lieu de grands disques flous.
      const sunX = Math.round(W * 0.78), sunY = Math.round(H * 0.28);
      g.fillStyle = "rgba(255, 238, 157, 0.08)";
      g.fillRect(sunX - 22, sunY - 22, 44, 44);
      g.fillStyle = "rgba(255, 244, 183, 0.16)";
      g.fillRect(sunX - 14, sunY - 14, 28, 28);
      g.fillStyle = "rgba(255, 249, 211, 0.68)";
      g.fillRect(sunX - 6, sunY - 6, 12, 12);
      g.fillStyle = "rgba(255, 255, 235, 0.75)";
      g.fillRect(sunX - 3, sunY - 5, 4, 2);

      // Grain lumineux discret dans le ciel.
      for (let y = 18; y < H - 58; y += 13) {
        for (let x = (y * 7) % 17; x < W; x += 23) {
          if (((x * 3 + y * 5) % 7) < 2) {
            g.fillStyle = "rgba(230, 255, 236, 0.28)";
            g.fillRect(x, y, 1, 1);
          }
        }
      }
      if (wt.auroraColor) {
        for (let band = 0; band < 2; band++) {
          g.fillStyle = wt.auroraColor;
          for (let x = 0; x < W; x += 8) {
            if ((x + band * 13) % 48 > 38) continue;
            const wave = Math.sin(x * 0.024 + band * 1.8) * 12 + Math.sin(x * 0.052 + band) * 4;
            const y = 34 + band * 17 + Math.round(wave);
            const width = 5 + ((x + band * 7) % 3) * 3;
            g.globalAlpha = 0.08 + 0.055 * (0.5 + 0.5 * Math.sin(x * 0.018 + band));
            g.fillRect(x, y, width, 1);
            if ((x + band * 5) % 32 < 18) {
              g.globalAlpha *= 0.55;
              g.fillRect(x + 2, y + 2, Math.max(3, width - 3), 1);
            }
          }
        }
        g.globalAlpha = 1;
        for (const [x, y] of [[42, 43], [121, 70], [361, 50], [416, 97]]) {
          g.fillStyle = "rgba(230, 255, 232, 0.72)";
          g.fillRect(x, y, 1, 1);
          g.fillRect(x - 1, y, 3, 1);
          g.fillRect(x, y - 1, 1, 3);
        }
      }
      g.fillStyle = "rgba(207, 242, 231, 0.20)";
      g.fillRect(0, H - 54, W, 54);
    }
    return c;
  }

  function makeFarPeaksStrip(W, worldTheme = null) {
    const c = makeCanvas(W, 185);
    const g = c.getContext("2d");
    const wt = worldTheme || {};
    for (let x = 0; x < W; x++) {
      const wave = Math.sin(x * 0.025) * 20 + Math.cos(x * 0.068) * 10;
      const topY = Math.max(12, Math.min(175, Math.floor(96 + wave)));
      g.globalAlpha = 0.50;
      g.fillStyle = wt.farMountain || "#587aa0";
      g.fillRect(x, topY, 1, 185 - topY);
    }
    g.globalAlpha = 1;
    // Tours lointaines en gradins, éclairées par de petites fenêtres.
    const ruin = wt.midMountain || "#2c3655";
    g.fillStyle = ruin;
    g.fillRect(62, 92, 12, 42); g.fillRect(58, 88, 20, 6); g.fillRect(65, 79, 6, 10);
    g.fillRect(157, 106, 10, 31); g.fillRect(154, 102, 16, 5);
    g.fillRect(416, 96, 13, 39); g.fillRect(412, 91, 21, 6); g.fillRect(420, 83, 5, 8);
    g.fillStyle = wt.auroraColor || "#8de6d5";
    g.globalAlpha = 0.62;
    for (const [x, y] of [[66, 103], [66, 115], [160, 114], [421, 105], [421, 118]]) g.fillRect(x, y, 2, 3);
    g.globalAlpha = 1;
    // Silhouette lointaine d'observatoire / remparts (Image 5)
    g.fillStyle = ruin;
    g.globalAlpha = 0.82;
    g.fillRect(320, 62, 34, 65);
    g.beginPath(); g.arc(337, 62, 17, Math.PI, 0); g.fill();
    g.fillStyle = "rgba(255, 175, 75, 0.85)";
    g.fillRect(331, 78, 3, 9);
    g.fillRect(338, 78, 3, 9);
    g.globalAlpha = 1;
    return c;
  }

  function makeMidHillsStrip(W, worldTheme = null) {
    const c = makeCanvas(W, 155);
    const g = c.getContext("2d");
    const wt = worldTheme || {};
    for (let x = 0; x < W; x++) {
      const wave = Math.sin(x * 0.036 + 1.2) * 14 + Math.cos(x * 0.09) * 7;
      const topY = Math.max(24, Math.min(145, Math.floor(82 + wave)));
      g.globalAlpha = 0.72;
      g.fillStyle = wt.midMountain || "#2b4262";
      g.fillRect(x, topY, 1, 155 - topY);
    }
    g.globalAlpha = 1;
    // Une lisière de petits arbres donne une échelle aux îles en arrière-plan.
    g.fillStyle = wt.midForest || "#1c3348";
    for (let i = 0; i < 13; i++) {
      const x = (i * 41 + 13) % W;
      const base = 68 + ((i * 17) % 13);
      const crownW = 18 + (i % 3) * 5;
      const crownH = 15 + (i % 4) * 3;
      g.fillRect(x + Math.floor(crownW * 0.42), base - 1, 3, 34);
      g.fillRect(x + 5, base - crownH + 4, crownW - 10, 4);
      g.fillRect(x + 2, base - crownH + 8, crownW - 4, 5);
      g.fillRect(x, base - crownH + 13, crownW, 5);
      g.fillRect(x + 4, base - crownH + 18, crownW - 8, 4);
      if (i % 3 === 0) {
        g.fillStyle = wt.auroraColor || "#85d7c0";
        g.globalAlpha = 0.48;
        g.fillRect(x + 7, base - crownH + 9, 2, 2);
        g.globalAlpha = 1;
        g.fillStyle = wt.midForest || "#1c3348";
      }
    }
    return c;
  }

  function makePlatformCanvas(w, h, style = "grass", worldTheme = null, seed = 0) {
    const c = makeCanvas(w, h);
    const g = c.getContext("2d");
    const wt = worldTheme || {};
    const textureSeed = Math.abs(Math.trunc(seed));
    const grassEdge = wt.grassEdge || PALETTE.grassEdge;
    const grassTop = wt.grassTop || PALETTE.grassTop;
    const brickTop = wt.brickTop || PALETTE.brickTop;
    const brickFill = wt.brickFill || PALETTE.brickFill;
    const brickDark = wt.brickDark || PALETTE.brickDark;
    const stoneBase = wt.stoneBase || PALETTE.stone;
    const stoneLight = wt.stoneLight || PALETTE.stoneLight;
    const stoneDark = wt.stoneDark || PALETTE.stoneDark;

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
      g.fillStyle = stoneDark; g.fillRect(0, 0, w, h);
      g.fillStyle = stoneLight; g.fillRect(0, 0, w, 2);
      for (let x = 0; x < w; x += 12) {
        g.fillStyle = stoneBase;
        g.fillRect(x + 1, 2, 10, h - 3);
        g.fillStyle = stoneLight;
        g.fillRect(x + 2, 3, 7, 1);
        g.fillStyle = stoneDark;
        g.fillRect(x + 10, 3, 1, h - 4);
      }
      g.fillStyle = wt.auroraColor || "#a5e8d7";
      g.fillRect(4 + (textureSeed % 13), 1, 3, 1);
      return c;
    }
    if (style === "stone") {
      g.fillStyle = stoneBase; g.fillRect(0, 0, w, h);
      g.fillStyle = stoneLight; g.fillRect(0, 0, w, 2);
      g.fillStyle = stoneDark; g.fillRect(0, h - 1, w, 1);
      for (let y = 3; y < h - 2; y += 6) {
        const rowStart = (y % 12 === 3 ? 0 : 6) + (textureSeed % 5);
        g.fillStyle = stoneDark;
        for (let x = rowStart; x < w; x += 12) g.fillRect(x, y, 1, 5);
        g.fillRect(0, y, w, 1);
        g.fillStyle = stoneLight;
        for (let x = (rowStart + 2) % 13; x < w; x += 17) g.fillRect(x, y + 2, 2, 1);
      }
      for (let x = 2 + (textureSeed % 7); x < w - 4; x += 11) {
        g.fillStyle = grassTop; g.fillRect(x, 0, 5, 2);
        g.fillStyle = grassEdge; g.fillRect(x + 1, 0, 3, 1);
      }
      return c;
    }

    // Terre en couches avec une croûte d'herbe, des strates et des cailloux.
    // Les ombres décalées donnent du volume sans lisser les pixels.
    const soilTop = wt.soilTop || "#805b42";
    const soilMid = wt.soilMid || "#604332";
    const soilDeep = wt.soilDeep || "#382c30";
    g.fillStyle = soilDeep;
    g.fillRect(0, 0, w, h);
    g.fillStyle = soilMid;
    g.fillRect(0, 6, w, Math.max(0, h - 6));
    g.fillStyle = soilTop;
    g.fillRect(1, 7, Math.max(0, w - 2), Math.max(0, Math.min(h - 7, 15)));

    for (let y = 23; y < h; y += 12) {
      g.fillStyle = (y + textureSeed) % 24 < 12 ? soilDeep : soilMid;
      g.fillRect(0, y, w, 2);
      g.fillStyle = (y + textureSeed) % 24 < 12 ? soilTop : soilMid;
      g.fillRect(3, y + 2, Math.max(0, w - 6), 1);
      for (let x = (y % 24 === 11 ? 4 : 12) + (textureSeed % 9); x < w; x += 24) {
        g.fillStyle = "#30282c";
        g.fillRect(x, y + 2, 1, 7);
        g.fillStyle = stoneLight;
        g.fillRect(x + 1, y + 3, 2, 1);
      }
    }

    // Surface irrégulière, éclairée par le soleil sur le bord gauche.
    for (let x = 0; x < w; x += 4) {
      const nib = ((x * 13 + h * 7 + textureSeed * 3) % 5 === 0) ? 1 : 0;
      g.fillStyle = grassTop;
      g.fillRect(x, nib, Math.min(4, w - x), 3 - nib);
      g.fillStyle = grassEdge;
      if ((x * 7 + h + textureSeed) % 9 < 4) g.fillRect(x, nib, 2, 1);
      g.fillStyle = "#315b36";
      g.fillRect(x + 1, 4, 1, 2);
      if ((x + h) % 7 === 0 && h > 12) {
        g.fillStyle = soilDeep;
        g.fillRect(x + 2, 6, 2, 3 + ((x * 3) % 4));
      }
    }

    // Petites inclusions minérales, disposées de façon déterministe.
    for (let y = 10; y < h; y += 7) {
      for (let x = ((y * 11 + textureSeed * 7) % 17) + 4; x < w - 2; x += 19) {
        if ((x * 5 + y * 3 + textureSeed) % 4 === 0) {
          g.fillStyle = wt.auroraColor || "#c19a68";
          g.fillRect(x, y, 2, 1);
          g.fillStyle = soilDeep;
          g.fillRect(x + 1, y + 1, 2, 1);
        }
      }
    }
    // Racines fines sous les îlots: elles cassent la répétition des tranches.
    if (h > 28 && style !== "bridge") {
      for (let x = 14 + (textureSeed % 19); x < w - 5; x += 31) {
        const len = 4 + ((x + textureSeed) % 9);
        g.fillStyle = soilDeep;
        g.fillRect(x, 22, 1, Math.min(len, h - 22));
        if (len > 8 && x + 2 < w) {
          g.fillRect(x, 28, 3, 1);
          g.fillStyle = wt.grassTop || grassTop;
          g.fillRect(x + 1, 29, 1, 2);
        }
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
    const w = Math.round(64 * scale), h = Math.round(82 * scale);
    const c = makeCanvas(w, h);
    const g = c.getContext("2d");
    const tw = Math.max(6, Math.round(10 * scale));
    const tx = Math.floor(w / 2 - tw / 2);
    const isViolet = canopy === "violet";
    const palettes = {
      green: { outline: "#173b3b", shadow: "#285744", mid: "#448754", light: "#78b955", shine: "#c8e978", accent: "#f5da83" },
      dream: { outline: "#18383d", shadow: "#28534f", mid: "#3c7567", light: "#69a184", shine: "#c1e4ad", accent: "#f4dda0" },
      mint: { outline: "#173b43", shadow: "#24645f", mid: "#368b81", light: "#68c7a7", shine: "#c5f3c4", accent: "#fff0a5" },
      amber: { outline: "#49302f", shadow: "#745039", mid: "#a77744", light: "#d1a653", shine: "#f1d887", accent: "#ffd58e" },
      gold: { outline: "#4a3031", shadow: "#84553a", mid: "#bf7740", light: "#e1aa56", shine: "#ffe69a", accent: "#fff2bd" },
      ice: { outline: "#263d5a", shadow: "#385d78", mid: "#568cab", light: "#86c4d7", shine: "#d8f7ff", accent: "#a9edff" },
      jade: { outline: "#1d4545", shadow: "#286c5b", mid: "#3a9672", light: "#71c591", shine: "#c8f0a8", accent: "#a9fff0" },
      violet: { outline: "#272239", shadow: "#423252", mid: "#754878", light: "#c275a6", shine: "#ffd19a", accent: "#e8a8d0" },
      ember: { outline: "#3a202e", shadow: "#663240", mid: "#9c4350", light: "#cf6657", shine: "#ffb17e", accent: "#ffd28e" }
    };
    const leaf = palettes[canopy] || palettes.green;
    const isLuminous = !["green", "dream"].includes(canopy);

    // Ombre portée en marches, puis tronc en trois valeurs.
    g.fillStyle = "rgba(16, 25, 32, 0.32)";
    g.fillRect(Math.round(w * 0.22), h - 4, Math.round(w * 0.58), 2);
    g.fillRect(Math.round(w * 0.30), h - 2, Math.round(w * 0.42), 2);
    g.fillStyle = "#3a2c30";
    g.fillRect(tx - 7, h - 8, tw + 14, 5);
    g.fillRect(tx - 4, h - 3, tw + 8, 2);
    g.fillStyle = "#704b37";
    g.fillRect(tx + 1, Math.round(h * 0.40), tw - 2, Math.round(h * 0.60) - 7);
    g.fillStyle = "#9a6845";
    g.fillRect(tx + 2, Math.round(h * 0.42), Math.max(2, Math.floor(tw * 0.36)), Math.round(h * 0.51));
    g.fillStyle = "#513b34";
    g.fillRect(tx + Math.floor(tw * 0.62), Math.round(h * 0.43), Math.max(2, Math.ceil(tw * 0.3)), Math.round(h * 0.53));

    // Branches visibles au travers de la couronne.
    g.fillStyle = "#523a32";
    g.fillRect(tx - 11, Math.round(h * 0.48), 13, 3);
    g.fillRect(tx + tw - 2, Math.round(h * 0.44), 13, 3);
    g.fillRect(tx - 7, Math.round(h * 0.34), 3, 10);
    g.fillRect(tx + tw + 4, Math.round(h * 0.31), 3, 11);
    g.fillStyle = "#a9774b";
    g.fillRect(tx - 8, Math.round(h * 0.49), 8, 1);
    g.fillRect(tx + tw + 3, Math.round(h * 0.45), 8, 1);

    const clusters = [
      [w * 0.50, h * 0.20, w * 0.22, h * 0.18],
      [w * 0.32, h * 0.29, w * 0.22, h * 0.19],
      [w * 0.68, h * 0.29, w * 0.22, h * 0.19],
      [w * 0.50, h * 0.34, w * 0.28, h * 0.20],
      [w * 0.24, h * 0.38, w * 0.16, h * 0.14],
      [w * 0.76, h * 0.38, w * 0.16, h * 0.14]
    ];
    const insideCanopy = (x, y) => clusters.some(([cx, cy, rx, ry]) => {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      return dx * dx + dy * dy <= 1;
    });
    const hash = (x, y) => ((x * 374761393 + y * 668265263 + (isViolet ? 127 : 53)) >>> 0) % 97;
    for (let y = 3; y < Math.round(h * 0.57); y++) {
      for (let x = 1; x < w - 1; x++) {
        if (!insideCanopy(x, y)) continue;
        const edge = !insideCanopy(x - 1, y) || !insideCanopy(x + 1, y) ||
          !insideCanopy(x, y - 1) || !insideCanopy(x, y + 1);
        const n = hash(x, y);
        if (edge) g.fillStyle = leaf.outline;
        else if (y > h * 0.39 || x > w * 0.64) g.fillStyle = leaf.shadow;
        else if (n < 8) g.fillStyle = leaf.shine;
        else if (n < 22) g.fillStyle = leaf.light;
        else if (n < 39) g.fillStyle = leaf.mid;
        else g.fillStyle = leaf.shadow;
        g.fillRect(x, y, 1, 1);
      }
    }

    // Touffes de feuilles, nervures et quelques fruits lumineux.
    for (let y = 10; y < h * 0.51; y += 7) {
      for (let x = 8 + ((y * 3) % 6); x < w - 8; x += 11) {
        if (!insideCanopy(x, y)) continue;
        const n = hash(x * 2, y * 3);
        g.fillStyle = n < 42 ? leaf.light : leaf.mid;
        g.fillRect(x, y, 3, 2);
        g.fillStyle = leaf.shine;
        if (n < 24) g.fillRect(x, y, 2, 1);
        g.fillStyle = leaf.shadow;
        g.fillRect(x + 2, y + 2, 2, 1);
      }
    }
    if (isLuminous) {
      for (const [fx, fy] of [[w * 0.30, h * 0.31], [w * 0.69, h * 0.36], [w * 0.49, h * 0.46]]) {
        g.fillStyle = "rgba(210, 245, 255, 0.18)";
        g.fillRect(Math.round(fx) - 3, Math.round(fy) - 3, 7, 7);
        g.fillStyle = leaf.accent;
        g.fillRect(Math.round(fx), Math.round(fy), 2, 2);
        g.fillStyle = "#e4ffff";
        g.fillRect(Math.round(fx), Math.round(fy), 1, 1);
      }
    } else {
      g.fillStyle = leaf.accent;
      g.fillRect(Math.round(w * 0.31), Math.round(h * 0.35), 2, 2);
      g.fillRect(Math.round(w * 0.68), Math.round(h * 0.30), 2, 2);
      g.fillStyle = leaf.shine;
      g.fillRect(Math.round(w * 0.50), Math.round(h * 0.22), 2, 2);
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
