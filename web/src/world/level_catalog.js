(() => {
  "use strict";
  const G = (window.CloudGame = window.CloudGame || {});

  const WORLDS = [
    {
      id: "vallee_des_nuages",
      name: "Monde 1 : La Vallée des Nuages",
      weather: "fireflies",
      friction: 1.0,
      skyTop: "#2a3f82",
      skyMid: "#507aa7",
      skyHorizon: "#bdc6c0",
      duskTop: "#181a3a",
      duskMid: "#49345f",
      duskHorizon: "#a85f77",
      auroraColor: "#a4f1d1",
      farMountain: "#657392",
      midMountain: "#33445f",
      midForest: "#243b49",
      treePalette: "dream",
      glowPalette: "mint",
      bossColor: "#80e6b0",
      grassEdge: "#a8f0c7",
      grassTop: "#548b70",
      soilTop: "#78604b",
      soilMid: "#55433f",
      soilDeep: "#302b37",
      stoneBase: "#5e6476",
      stoneLight: "#a3aeaa",
      stoneDark: "#34394c",
      brickTop: "#65476c",
      brickFill: "#49364f",
      brickDark: "#2e243c",
      water: "#79d9d4",
      bossName: "Le Gardien des Saisons",
      bossSprite: "reaper",
      rewardPower: "Électricité"
    },
    {
      id: "royaume_des_sables",
      name: "Monde 2 : Le Royaume des Sables",
      weather: "sand",
      friction: 0.95,
      skyTop: "#8c3b20",
      skyMid: "#d97b38",
      skyHorizon: "#ffe08c",
      duskTop: "#4d1a1c",
      duskMid: "#8f3c2e",
      duskHorizon: "#e69c5c",
      grassEdge: "#ffe382",
      grassTop: "#d9a248",
      brickTop: "#b5693a",
      brickFill: "#874728",
      brickDark: "#542815",
      water: "#48b8d0",
      farMountain: "#8b5945",
      midMountain: "#644334",
      midForest: "#55372e",
      treePalette: "amber",
      glowPalette: "gold",
      bossColor: "#ffc86f",
      soilTop: "#9a6845",
      soilMid: "#754a36",
      soilDeep: "#4d2d2c",
      stoneBase: "#7c6656",
      stoneLight: "#ba9b70",
      stoneDark: "#4b3b39",
      bossName: "Le Seigneur des Heures",
      bossSprite: "reaper",
      rewardPower: "Pluie"
    },
    {
      id: "terres_gelees",
      name: "Monde 3 : Les Terres Gelées",
      weather: "snow",
      friction: 0.36, // Sol glissant réaliste !
      skyTop: "#152b4f",
      skyMid: "#2d5d8c",
      skyHorizon: "#b8ecff",
      duskTop: "#0e1a36",
      duskMid: "#203d66",
      duskHorizon: "#659ec7",
      grassEdge: "#ffffff",
      grassTop: "#9ee8ff",
      brickTop: "#4979a8",
      brickFill: "#2d5278",
      brickDark: "#19314a",
      water: "#7ef5ff",
      farMountain: "#8caac0",
      midMountain: "#55788f",
      midForest: "#365570",
      treePalette: "ice",
      glowPalette: "ice",
      bossColor: "#8eeeff",
      soilTop: "#607b91",
      soilMid: "#3e5b73",
      soilDeep: "#263a55",
      stoneBase: "#738da2",
      stoneLight: "#c4e6ef",
      stoneDark: "#3c5b76",
      bossName: "La Reine de l'Hiver Éternel",
      bossSprite: "reaper",
      rewardPower: "Glace"
    },
    {
      id: "dimension_du_vent",
      name: "Monde 4 : La Dimension du Vent",
      weather: "wind",
      friction: 0.92,
      skyTop: "#144f4c",
      skyMid: "#2ca38b",
      skyHorizon: "#c4ffeb",
      duskTop: "#133638",
      duskMid: "#256962",
      duskHorizon: "#67b89f",
      grassEdge: "#a8ffce",
      grassTop: "#4ec48b",
      brickTop: "#548c7a",
      brickFill: "#356156",
      brickDark: "#1c3b34",
      water: "#8affdf",
      farMountain: "#79a9a2",
      midMountain: "#497c76",
      midForest: "#285e59",
      treePalette: "jade",
      glowPalette: "mint",
      bossColor: "#8af5d0",
      soilTop: "#648b75",
      soilMid: "#426c61",
      soilDeep: "#27484d",
      stoneBase: "#63877f",
      stoneLight: "#b2ebcc",
      stoneDark: "#34595a",
      bossName: "Le Dieu des Courants",
      bossSprite: "reaper",
      rewardPower: "Vent"
    },
    {
      id: "domaine_du_temps",
      name: "Monde 5 : Le Domaine du Temps",
      weather: "sparks",
      friction: 1.0,
      skyTop: "#1e1233",
      skyMid: "#47216b",
      skyHorizon: "#bd69b8",
      duskTop: "#120921",
      duskMid: "#2e1247",
      duskHorizon: "#752e7d",
      grassEdge: "#ffb8ff",
      grassTop: "#9e4dc4",
      brickTop: "#633880",
      brickFill: "#3f2057",
      brickDark: "#210e30",
      water: "#e38cff",
      farMountain: "#886ba2",
      midMountain: "#5e427d",
      midForest: "#402754",
      treePalette: "violet",
      glowPalette: "gold",
      bossColor: "#e5a0ff",
      soilTop: "#805879",
      soilMid: "#573b65",
      soilDeep: "#302044",
      stoneBase: "#6e5d86",
      stoneLight: "#c1a9d3",
      stoneDark: "#443252",
      bossName: "Le Dieu Suprême du Temps",
      bossSprite: "reaper",
      rewardPower: "Tempête"
    },
    {
      id: "aetheria_finale",
      name: "Monde 6 : Aetheria — Cœur Brisé",
      weather: "embers",
      friction: 1.0,
      skyTop: "#120814",
      skyMid: "#3b1126",
      skyHorizon: "#a82d3b",
      duskTop: "#0a040c",
      duskMid: "#260818",
      duskHorizon: "#6b1526",
      grassEdge: "#ff9973",
      grassTop: "#bf3f4a",
      brickTop: "#6e293d",
      brickFill: "#471726",
      brickDark: "#240912",
      water: "#ff5c47",
      farMountain: "#9a5a60",
      midMountain: "#673544",
      midForest: "#482532",
      treePalette: "ember",
      glowPalette: "ember",
      bossColor: "#ff795f",
      soilTop: "#855246",
      soilMid: "#5f3440",
      soilDeep: "#321d2c",
      stoneBase: "#74515a",
      stoneLight: "#cb8a79",
      stoneDark: "#462b3c",
      bossName: "Chronos — Maître Absolu du Temps",
      bossSprite: "reaper",
      rewardPower: "Équilibre Restauré"
    }
  ];

  const LEVEL_SUBTITLES = [
    // M1 (1-6)
    "Prairie de l'Éveil", "Cascades Suspendues", "Ponts de Brume", "Forêt Lumineuse", "Bastion Moussu", "Sanctuaire des Saisons",
    // M2 (7-12)
    "Dunes d'Or", "Temple Enseveli", "Canyon des Rafales", "Catacombes Sablées", "Citadelle des Heures", "Trône du Seigneur des Heures",
    // M3 (13-18)
    "Sentiers Givrés", "Lacs de Cristal", "Abîme des Stalactites", "Village Gelé", "Remparts Boréals", "Palais de l'Hiver Éternel",
    // M4 (19-24)
    "Îles Célestes", "Flèches d'Azur", "Gouffre des Zéphyrs", "Cité Suspendue", "Tour des Tempêtes", "Autel du Dieu des Courants",
    // M5 (25-30)
    "Horloges Brisées", "Engrenages Infinis", "Faille Temporelle", "Labyrinthe d'Éternité", "Garde Chronos", "Cœur du Domaine du Temps",
    // M6 (31-36)
    "Portes d'Aetheria", "Ruines de Braise", "Pont du Crépuscule", "Salles du Jugement", "Ascension Finale", "L'Ultime Tempête"
  ];

  // Pseudo-aléatoire déterministe par niveau (chaque niveau 1..36 a sa géométrie propre)
  function makeRng(seed) {
    let s = (seed * 2654435761) >>> 0;
    return () => {
      s = (1664525 * s + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function pickEnemyTypes(worldIdx, rng) {
    const pools = [
      ["shroom", "bat", "knight_red"],
      ["shroom", "mage", "knight_red", "bat"],
      ["bat", "knight_blue", "mage", "shroom"],
      ["bat", "knight_red", "mage", "knight_blue"],
      ["knight_red", "mage", "knight_blue", "bat"],
      ["knight_blue", "knight_red", "mage", "bat"]
    ];
    const pool = pools[worldIdx] || pools[0];
    return pool[Math.floor(rng() * pool.length)];
  }

  function buildBossLevel(levelNum, worldIdx, world) {
    const W_LEN = 980;
    const platforms = [
      { x: 0, y: 204, w: 980, h: 76, style: "stone" },
      { x: 180, y: 146, w: 96, h: 14, style: "bridge" },
      { x: 700, y: 146, w: 96, h: 14, style: "bridge" },
      { x: 425, y: 112, w: 130, h: 14, style: "stone" }
    ];
    const movingPlatforms = worldIdx >= 2 ? [
      { x: 310, y: 162, w: 68, h: 12, axis: "x", min: 270, max: 390, speed: 46 }
    ] : [];
    const crumblingPlatforms = [];
    const spikes = worldIdx >= 1 ? [
      { x: 130, y: 196, w: 28 },
      { x: 820, y: 196, w: 28 }
    ] : [];
    const winds = [
      { x: 64, y: 78, w: 42, h: 126, force: 195 },
      { x: 874, y: 78, w: 42, h: 126, force: 195 }
    ];
    const mushrooms = [{ x: 490, y: 204, power: -345, squash: 0 }];
    const crates = [
      { x: 96, y: 204, broken: false, gold: 8, heal: true },
      { x: 884, y: 204, broken: false, gold: 8, heal: true }
    ];
    const chests = [];
    const orbs = [
      { x: 490, y: 90 },
      { x: 228, y: 126 },
      { x: 748, y: 126 }
    ];
    const checkpoints = [{ x: 56, y: 204, active: true, label: "Arène" }];

    const bossHp = 260 + worldIdx * 95;
    const bossDamage = 18 + worldIdx * 4;
    const enemies = [
      {
        type: world.bossSprite,
        customName: world.bossName,
        x: 680,
        y: 168,
        isBoss: true,
        bossHp,
        bossDamage,
        worldIdx
      }
    ];
    if (worldIdx >= 3) {
      enemies.push({ type: "bat", x: 340, y: 92 });
    }

    const props = [
      { type: "arch", x: 95, y: 204 },
      { type: "lantern", x: 240, y: 204 },
      { type: "lantern", x: 740, y: 204 },
      { type: "arch", x: 885, y: 204 }
    ];

    return {
      levelNum,
      worldIdx,
      world,
      name: `Niv.${levelNum} — ${LEVEL_SUBTITLES[levelNum - 1]}`,
      isBossLevel: true,
      worldWidth: W_LEN,
      spawnPos: { x: 56, y: 184 },
      sanctuaryPos: { x: 905, y: 204 },
      platforms,
      movingPlatforms,
      crumblingPlatforms,
      spikes,
      winds,
      mushrooms,
      crates,
      chests,
      orbs,
      checkpoints,
      enemies,
      props,
      waterfalls: [{ x: 482, y: 204, w: 16, h: 110 }]
    };
  }

  function buildStandardLevel(levelNum, worldIdx, localIdx, world) {
    const rng = makeRng(levelNum * 97 + worldIdx * 13);
    const platforms = [];
    const movingPlatforms = [];
    const crumblingPlatforms = [];
    const spikes = [];
    const winds = [];
    const mushrooms = [];
    const crates = [];
    const chests = [];
    const orbs = [];
    const checkpoints = [];
    const enemies = [];
    const props = [];
    const waterfalls = [];

    // Zone de départ sûre
    platforms.push({ x: 0, y: 204, w: 260, h: 76, style: "grass" });
    checkpoints.push({ x: 64, y: 204, active: true, label: "Départ" });
    props.push({ type: worldIdx >= 4 ? "treeGlow" : "treeBig", x: 115, y: 204 });
    props.push({ type: "sign", x: 175, y: 204 });
    crates.push({ x: 215, y: 204, broken: false, gold: 5, heal: false });

    // Segmentations uniques selon localIdx (0..4) + difficulté croissante
    const segmentCount = 7 + Math.min(4, Math.floor(levelNum / 9)) + (localIdx === 4 ? 2 : 0);
    let cursorX = 260;
    let currentY = 196;

    for (let s = 0; s < segmentCount; s++) {
      const gap = 42 + Math.floor(rng() * 44); // toujours franchissable (< 86 px)
      cursorX += gap;

      // Dénivelé varié selon l'archétype du niveau
      let deltaY = Math.round((rng() - 0.5) * 62);
      if (localIdx === 1) deltaY = -28 + Math.round(rng() * 14); // Ascension verticale
      if (localIdx === 3 && s % 2 === 1) deltaY = 24; // Temple en escaliers
      currentY = Math.max(96, Math.min(212, currentY + deltaY));

      const segRoll = rng();
      const pw = 115 + Math.floor(rng() * 110);
      const isBridge = segRoll < 0.22;
      const isCrumble = !isBridge && segRoll >= 0.22 && segRoll < 0.36 && (worldIdx >= 1 || localIdx >= 2);
      const isMoving = !isBridge && !isCrumble && segRoll >= 0.36 && segRoll < 0.52 && (worldIdx >= 1 || localIdx >= 1);

      if (isMoving) {
        const moveW = 68;
        const span = 55;
        movingPlatforms.push({
          x: cursorX,
          y: currentY,
          w: moveW,
          h: 12,
          axis: s % 2 === 0 ? "x" : "y",
          min: (s % 2 === 0 ? cursorX : currentY - 34),
          max: (s % 2 === 0 ? cursorX + span : currentY + 26),
          speed: 38 + worldIdx * 6
        });
        orbs.push({ x: cursorX + moveW * 0.5, y: currentY - 24 });
        cursorX += moveW + span * 0.6;
        continue;
      }

      if (isCrumble) {
        const cw = 54;
        crumblingPlatforms.push({ x: cursorX, y: currentY, w: cw, h: 12, state: "idle", timer: 0 });
        crumblingPlatforms.push({ x: cursorX + 82, y: currentY - 12, w: cw, h: 12, state: "idle", timer: 0 });
        orbs.push({ x: cursorX + 95, y: currentY - 34 });
        cursorX += 140;
        continue;
      }

      const style = isBridge ? "bridge" : (s % 3 === 1 || worldIdx >= 4 ? "stone" : "grass");
      const ph = isBridge ? 10 : (42 + Math.floor(rng() * 34));
      platforms.push({ x: cursorX, y: currentY, w: pw, h: ph, style });

      // Plateforme haute secrète ou courant ascendant
      if (s % 2 === 1) {
        const highY = Math.max(46, currentY - 72);
        platforms.push({ x: cursorX + 20, y: highY, w: 72, h: 14, style: "stone" });
        orbs.push({ x: cursorX + 56, y: highY - 18 });
        if (s === 3) {
          chests.push({ x: cursorX + 56, y: highY, gold: 15 + worldIdx * 6, crystals: 3 + worldIdx, opened: false });
        }
        if (rng() < 0.55 || localIdx === 2) {
          winds.push({ x: cursorX - 30, y: highY + 8, w: 42, h: 170, force: 195 + worldIdx * 6 });
        } else {
          mushrooms.push({ x: cursorX + 18, y: currentY, power: -355, squash: 0 });
        }
      } else {
        orbs.push({ x: cursorX + pw * 0.5, y: currentY - 22 });
      }

      // Pièges à pics sur plateformes assez larges
      if (!isBridge && pw >= 145 && (levelNum >= 2) && rng() < 0.55) {
        spikes.push({ x: cursorX + Math.floor(pw * 0.45), y: currentY - 8, w: 28 });
      }

      // Caisses destructibles & Décors
      if (!isBridge) {
        if (rng() < 0.65) {
          props.push({
            type: rng() < 0.4 ? "arch" : (worldIdx >= 4 || rng() < 0.45 ? "treeGlow" : "treeMed"),
            x: cursorX + Math.floor(pw * 0.25),
            y: currentY
          });
        }
        if (rng() < 0.6) {
          props.push({ type: "lantern", x: cursorX + pw - 22, y: currentY });
        }
        if (rng() < 0.55) {
          crates.push({ x: cursorX + Math.floor(pw * 0.72), y: currentY, broken: false, gold: 4 + worldIdx * 2, heal: rng() < 0.35 });
        }
        if (s % 3 === 2 && worldIdx <= 3) {
          waterfalls.push({ x: cursorX + pw - 20, y: currentY, w: 14, h: 150 });
        }
      }

      // Ennemis adaptés au monde + progression
      if (pw >= 120) {
        const eType = pickEnemyTypes(worldIdx, rng);
        enemies.push({
          type: eType,
          x: cursorX + Math.floor(pw * 0.6),
          y: eType === "bat" ? currentY - 56 : currentY - 18
        });
        if (levelNum >= 8 && pw >= 170 && rng() < 0.65) {
          const eType2 = pickEnemyTypes(worldIdx, rng);
          enemies.push({
            type: eType2,
            x: cursorX + Math.floor(pw * 0.25),
            y: eType2 === "bat" ? currentY - 48 : currentY - 18
          });
        }
      }

      // Checkpoint à mi-parcours
      if (s === Math.floor(segmentCount / 2) && !isBridge) {
        checkpoints.push({ x: cursorX + 26, y: currentY, active: false, label: `Mi-parcours` });
      }

      cursorX += pw;
    }

    // Esplanade finale + Gardien de sortie à partir du Monde 2 + Portail
    cursorX += 48;
    const endY = 164;
    platforms.push({ x: cursorX, y: endY, w: 280, h: 86, style: "stone" });
    props.push({ type: "arch", x: cursorX + 55, y: endY });
    props.push({ type: "lantern", x: cursorX + 165, y: endY });
    props.push({ type: "lantern", x: cursorX + 245, y: endY });
    chests.push({ x: cursorX + 95, y: endY, gold: 18 + worldIdx * 5, crystals: 3 + worldIdx, opened: false });

    const eliteType = worldIdx >= 2 ? "knight_blue" : "knight_red";
    enemies.push({ type: eliteType, x: cursorX + 150, y: endY - 18 });

    const sanctuaryPos = { x: cursorX + 215, y: endY };
    const worldWidth = cursorX + 300;

    return {
      levelNum,
      worldIdx,
      world,
      name: `Niv.${levelNum} — ${LEVEL_SUBTITLES[levelNum - 1]}`,
      isBossLevel: false,
      worldWidth,
      spawnPos: { x: 64, y: 184 },
      sanctuaryPos,
      platforms,
      movingPlatforms,
      crumblingPlatforms,
      spikes,
      winds,
      mushrooms,
      crates,
      chests,
      orbs,
      checkpoints,
      enemies,
      props,
      waterfalls
    };
  }

  // Génère les 36 niveaux (6 Mondes × 6 Niveaux)
  const LEVELS = [];
  for (let i = 1; i <= 36; i++) {
    const worldIdx = Math.floor((i - 1) / 6);
    const localIdx = (i - 1) % 6;
    const world = WORLDS[worldIdx];
    if (localIdx === 5) {
      LEVELS.push(buildBossLevel(i, worldIdx, world));
    } else {
      LEVELS.push(buildStandardLevel(i, worldIdx, localIdx, world));
    }
  }

  G.WORLDS = WORLDS;
  G.LEVELS = LEVELS;
  G.getLevelData = (levelNum) => LEVELS[Math.max(0, Math.min(35, levelNum - 1))];
})();
