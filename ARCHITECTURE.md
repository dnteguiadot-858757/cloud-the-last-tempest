# CLOUD: THE LAST TEMPEST — Architecture Technique & Direction Artistique (Phase 1)

## 1. Justification du moteur : Godot 4.3+ (GDScript, Renderer GL Compatibility)
- **Rendu Pixel Art natif** : Viewport interne verrouillé en **480×270** (ratio 16:9, mise à l'échelle entière parfaite jusqu'à 1920×1080 en x4), filtrage `Nearest`, snapping 2D par pixel activé.
- **Architecture orientée composants & signaux** : Découplage strict entre physique, animations, pouvoirs, combat, audio, sauvegarde et UI grâce à des `Node` modulaires et un bus d'événements global (`GameEvents`).
- **Extensibilité par `Resource`** : Chaque pouvoir élémentaire, ennemi, monde et dialogue sera défini par des `.tres` sans modifier le code cœur.
- **Performances & Portabilité** : Le backend `GL Compatibility` garantit 60 FPS stables sur PC, Web (HTML5/WebGL2) et appareils modestes, tout en supportant les shaders 2D (`CanvasItem`) et `GPUParticles2D`.

---

## 2. Arborescence du projet

```text
cloud-the-last-tempest/
├── project.godot
├── ARCHITECTURE.md
├── README.md
├── assets/
│   └── shaders/
│       ├── cloud_aura.gdshader        # Halo élémentaire, flash dégâts, distorsion vapeur
│       └── pixel_water_mist.gdshader  # Effet brume/atmosphère légère en arrière-plan
├── resources/
│   ├── powers/                        # Données des 5 pouvoirs (Phase 2+)
│   │   └── power_data.gd
│   └── worlds/
│       └── world_palette_data.gd      # Palettes de couleurs par monde
├── scenes/
│   ├── player/
│   │   └── cloud_player.tscn          # Scène modulaire du personnage Nuage
│   ├── world/
│   │   └── wind_current.tscn          # Courant ascendant interactif
│   ├── ui/
│   │   └── prototype_hud.tscn         # HUD minimaliste (vie, énergie, pouvoir, debug état)
│   └── levels/
│       └── prototype_arena.tscn       # Zone test Vallée des Nuages (Phase 1)
└── scripts/
    ├── autoload/
    │   ├── game_events.gd             # Bus de signaux global (zéro couplage fort)
    │   ├── game_manager.gd            # Mapping clavier/manette, pause, états globaux
    │   ├── power_manager.gd           # Déblocage, sélection, amélioration des pouvoirs
    │   ├── save_manager.gd            # Sauvegarde/Chargement JSON sécurisé (user://)
    │   └── audio_manager.gd           # Pool AudioStreamPlayer + transitions musicales
    ├── graphics/
    │   └── pixel_art_factory.gd       # Générateur Pixel Art procédural (sprites 32x32, tuiles, décors)
    ├── player/
    │   ├── cloud_player.gd            # Contrôleur principal & coordination composants
    │   ├── player_movement_config.gd  # Resource paramétrable (vitesse, gravité, coyote, glide)
    │   ├── state_machine.gd           # Machine à états finie (FSM) générique
    │   └── states/
    │       ├── player_state.gd        # Classe de base des états du joueur
    │       ├── idle_state.gd
    │       ├── move_state.gd
    │       ├── jump_state.gd
    │       ├── fall_state.gd
    │       ├── glide_state.gd
    │       └── dodge_state.gd
    ├── camera/
    │   └── cloud_camera_2d.gd         # Caméra horizontale fluide (look-ahead, deadzone, shake, limites)
    ├── components/                    # Briques réutilisables (Prêtes pour Phase 2)
    │   ├── health_component.gd
    │   ├── energy_component.gd
    │   └── combat_component.gd
    ├── world/
    │   ├── wind_current.gd            # Courant aérien ascendant + particules
    │   └── prototype_arena.gd         # Assemblage décors parallaxe, plateformes, particules d'ambiance
    └── ui/
        └── prototype_hud.gd           # Affichage réactif via GameEvents
```

---

## 3. Direction Artistique & Spécifications Pixel Art

### Résolution & Grille
- **Résolution logique** : `480 × 270` px (tuiles `16 × 16` px, personnage `32 × 32` px).
- **Ratio écran** : 16:9 natif, rendu net (`CanvasItem` Nearest).
- **Parallaxe multi-plans (4 couches)** :
  1. Ciel dégradé + soleil/brume lointaine (`motion_scale = 0.05`)
  2. Montagnes flottantes et cascades lointaines (`motion_scale = 0.2`)
  3. Nuages intermédiaires & silhouettes d'arbres lumineux (`motion_scale = 0.45`)
  4. Plan de jeu principal + herbes/lucioles premier plan (`motion_scale = 1.0`)

### Palette Monde 1 — La Vallée des Nuages
- Ciel azur doux -> turquoise pâle : `#1E2B48`, `#2D4C6E`, `#4C829B`, `#8AD1D6`
- Nuage (héros) : Blanc perle `#F7FBFF`, ombre lavande-bleu `#C3D4EC`, contour doux `#5C6F94`, yeux `#1B2038` avec reflet `#FFFFFF`
- Végétation & Prairies magiques : `#1E4D3B`, `#317A52`, `#5BB36A`, `#A5E67A`, fleurs/lucioles `#FFF08A`
- Terre / Roche flottante : `#3B3447`, `#594D63`, `#7E6E85`

### Liste des animations du Nuage (toutes câblées dès Phase 1)
1. `idle` (4 frames) — Flottement sinus + clignement expressif des yeux
2. `move` (4 frames) — Inclinaison vers l'avant, traînée de vapeur
3. `accelerate` (2 frames) — Élan initial + étirement horizontal
4. `jump` (2 frames) — Squash & stretch vertical à l'impulsion
5. `double_jump` (3 frames) — Petit tourbillon de vapeur sous le nuage
6. `fall` (2 frames) — Étirement léger vers le bas, regard attentif
7. `glide` (3 frames) — Nuage étalé en parachute, ondulation douce
8. `dodge` (2 frames) — Boule condensée rapide + traînée fantôme
9. `attack` (3 frames) — Extension avant + flash de vapeur
10. `attack_charged` (3 frames) — Condensation lumineuse + libération
11. `hurt` (2 frames) — Recul + yeux plissés + flash
12. `victory` (3 frames) — Saut joyeux + yeux en arc heureux
13. `defeat` (3 frames) — Dissipation lente en gouttelettes
14. `transform` (4 frames) — Impulsion élémentaire (changement de couleur/aura)

---

## 4. Plan de déploiement progressif (Rappel Phases)
- **Phase 1 (Actuelle)** : Architecture complète, Pixel Art Factory, Nuage jouable (déplacement, accélération, coyote time, jump buffer, double saut, vol plané, esquive, courants d'air), caméra 2D, niveau test parallaxe, HUD & contrôles clavier/manette.
- **Phase 2** : Combats (attaques rapide & chargée, hitbox/hurtbox), Pouvoir 1 (Électricité), 2 premiers types d'ennemis, barre de vie/énergie active.
- **Phase 3** : Vallée des Nuages complète (salles interconnectées, énigmes, boss Le Gardien des Saisons).
- **Phase 4+** : Progression, inventaire, quêtes, mondes 2 à 6, musiques adaptatives.
