# AUDIT TECHNIQUE & PLAN DE DÉVELOPPEMENT — CLOUD: THE LAST TEMPEST

## 1. Audit du projet existant (Étape 1)

### Technologies identifiées
- **Moteur principal (PC / Export multiplateforme)** : **Godot 4.7** (`GL Compatibility`, résolution logique `480×270`, filtrage `Nearest`, pixel snapping 2D) avec **GDScript** typé et shaders `.gdshader`.
- **Version jouable navigateur** : **HTML5 Canvas 2D + JavaScript + Web Audio API** (`play_prototype.html`), boucle à pas fixe `60 Hz`, compatible ouverture directe (`file://`) et serveur HTTP.

### Fonctionnalités déjà opérationnelles
1. **Contrôleur du Nuage (`CloudPlayer`)** : Machine à états (`Idle`, `Move`, `Jump`, `Fall`, `Glide`, `Dodge`) avec *Coyote Time* (`0.11 s`), *Jump Buffer* (`0.12 s`), hauteur de saut variable, double saut, vol plané limité par jauge, esquive avec traînées fantômes et squash & stretch.
2. **Rendu Pixel Art procédural (`PixelArtFactory`)** : Sprites `32×32` animés du Nuage (14 animations côté Godot, 11 côté navigateur), teinte élémentaire dynamique (`cloud_aura.gdshader` / recoloration Canvas), parallaxe 4 plans, cascades, arbres lumineux, arches, lierre et lucioles.
3. **Niveau Monde 1 — La Vallée des Nuages** : `4 640 px` en 4 secteurs (*Prairie de l'Éveil*, *Cascades Suspendues*, *Forêt Lumineuse*, *Sanctuaire des Saisons*), 4 checkpoints, 3 courants d'air ascendants, 3 champignons rebondisseurs, 12 Orbes d'Éther et portail final.
4. **Singletons & Socles** : `GameEvents`, `GameManager`, `PowerManager`, `SaveManager`, `AudioManager`, `HealthComponent`, `EnergyComponent`, `CombatComponent`.

### Limites, bugs et points d'amélioration identifiés
1. **Monolithe navigateur (`play_prototype.html`, 1 511 lignes)** : toute la logique était concentrée dans un seul fichier HTML. **Action** : découpage en modules indépendants sous `web/src/` (`core/`, `graphics/`, `player/`, `combat/`, `enemies/`, `world/`, `ui/`), chargés via `<script defer>` afin de rester compatible `file://` (sans CORS ES modules) tout en supprimant le code monolithique.
2. **Système de combat incomplet** : l'action `attack` ne déclenchait qu'une animation visuelle sans hitbox, projectiles, bouclier, ni consommation d'énergie.
3. **Absence d'ennemis et d'IA** : aucun ennemi ni mini-boss dans la Vallée des Nuages.
4. **Typage GDScript strict (Godot 4.7)** : dans `prototype_arena.gd`, certaines valeurs issues de `Dictionary` (`mush["power"]`) gagnent à être castées explicitement (`float(...)`) et les bornes `set_pixel` dans `pixel_art_factory.gd` sécurisées.
5. **Économie & Progression absentes** : pas encore de pièces d'or, cristaux, coffres ni dégâts/soins actifs.

---

## 2. Architecture cible modulaire (Partie 16)

- **Navigateur (`web/src/`)** :
  - `core/` : `events.js` (bus d'événements), `audio_manager.js`, `save_system.js`, `input_controller.js`
  - `graphics/` : `pixel_art.js` (sprites Nuage, ennemis, effets, décors)
  - `player/` : `player_controller.js` (déplacements, PV, énergie, i-frames, personnalisation d'aura)
  - `combat/` : `combat_system.js` & `ability_system.js` (attaque rapide combo, charge, 6 pouvoirs élémentaires actifs, bouclier, projectiles, éclairs)
  - `enemies/` : `enemy_ai.js` & `enemy_system.js` (5 familles + Mini-Boss, FSM complète : Patrouille, Détection, Poursuite, Attaque, Esquive, Fuite, Retour)
  - `world/` : `world_manager.js` (plateformes, interactions, coffres, butins, checkpoints, portail)
  - `ui/` : `ui_manager.js` (HUD combat/progression, barre de boss, pause, sauvegarde)
  - `game.js` : orchestrateur boucle 60 Hz
- **PC / Godot 4.7 (`scripts/` & `scenes/`)** :
  - Synchronisation progressive étape par étape (`enemy_base.gd`, `enemy_ai.gd`, `combat_component.gd` enrichi, scènes ennemis).

---

## 3. Plan d'exécution par étapes (Partie 17)
- **Étape 1 (En cours)** : Audit, préservation, modularisation du socle navigateur et corrections Godot 4.7.
- **Étape 2 (En cours)** : Combat complet du Nuage (attaque rapide, attaque chargée, 6 capacités élémentaires actives, bouclier) + 5 familles d'ennemis + IA multi-états + Mini-Boss *Sentinelle des Saisons*.
- **Étape 3** : Inventaire complet, pièces d'or, cristaux, potions, arbre d'amélioration et marchands.
- **Étape 4** : Pièges, plateformes mobiles/temporaires, énigmes élémentaires (foudre/pluie/vent/glace) et environnements destructibles.
- **Étape 5+** : Carte du monde, régions suivantes (Sables, Terres Gelées, Vent, Temps, Aetheria), PNJ/quêtes, Dieux du Temps, personnalisation et finalisation.
