class_name PrototypeArena
extends Node2D
## Niveau étendu Monde 1 : "La Vallée des Nuages" (4 secteurs, 4640 px de long).
## Inclut décors riches (arbres lumineux, arches, cascades, lierre, lanternes),
## champignons rebondisseurs, checkpoints, Orbes d'Éther et Sanctuaire final.

const WIND_SCENE := preload("res://scenes/world/wind_current.tscn")
const WORLD_WIDTH := 4640.0

@export var spawn_position: Vector2 = Vector2(64.0, 184.0)
@export var fall_reset_y: float = 360.0

var _palette: WorldPaletteData
var _orbs: Array[Dictionary] = []
var _checkpoints: Array[Dictionary] = []
var _mushrooms: Array[Dictionary] = []
var _sanctuary_pos := Vector2(4480.0, 148.0)
var _sanctuary_reached := false

@onready var player: CloudPlayer = $CloudPlayer
@onready var camera: CloudCamera2D = $CloudCamera2D
@onready var parallax_bg: ParallaxBackground = $ParallaxBackground
@onready var platforms_root: Node2D = $Platforms
@onready var props_root: Node2D = $Props
@onready var ambient_particles: GPUParticles2D = $AmbientFireflies


func _ready() -> void:
	_palette = _build_world_palette(GameManager.current_level)
	GameManager.current_world_id = _palette.world_id
	GameEvents.world_entered.emit(_palette.world_id)
	GameEvents.notification_requested.emit("Niveau %d/36 — %s" % [GameManager.current_level, _palette.world_name])

	_build_parallax()
	_build_geometry()
	_build_scenery()
	_build_wind_currents()
	_build_interactives()
	_build_enemies()
	_build_ambient_particles()
	_configure_camera()

	player.global_position = spawn_position


func _physics_process(_delta: float) -> void:
	# Orbes d'Éther
	for orb in _orbs:
		if not orb["collected"] and player.global_position.distance_to(orb["pos"]) < 16.0:
			orb["collected"] = true
			orb["node"].queue_free()
			player.energy_component.restore(25.0)
			player.spawn_vapor_burst(8)
			AudioManager.play_sfx(&"transform", 0.08, -2.0)

	# Checkpoints
	for cp in _checkpoints:
		if not cp["active"] and player.global_position.distance_to(cp["pos"] + Vector2(0.0, -12.0)) < 24.0:
			cp["active"] = true
			spawn_position = cp["pos"] + Vector2(0.0, -18.0)
			cp["crystal"].color = Color("#8affd4")
			player.spawn_vapor_burst(10)
			AudioManager.play_sfx(&"transform")

	# Champignons rebondisseurs
	for mush in _mushrooms:
		var mpos: Vector2 = mush["pos"]
		if absf(player.global_position.x - mpos.x) < 15.0 and absf((player.global_position.y + 7.0) - (mpos.y - 6.0)) < 11.0 and player.velocity.y >= -20.0:
			player.velocity.y = float(mush["power"])
			player.can_double_jump = true
			player.glide_fuel = player.config.glide_max_duration
			player.apply_squash_stretch(Vector2(0.78, 1.28))
			player.spawn_vapor_burst(8)
			AudioManager.play_sfx(&"double_jump", 0.08, 1.0)

	# Sanctuaire final -> passe au niveau suivant (1 à 36)
	if not _sanctuary_reached and player.global_position.distance_to(_sanctuary_pos + Vector2(0.0, -20.0)) < 26.0:
		_sanctuary_reached = true
		player.play_anim(&"victory")
		player.spawn_vapor_burst(14)
		AudioManager.play_sfx(&"transform")
		get_tree().create_timer(1.2).timeout.connect(func() -> void: GameManager.advance_level())

	if player.global_position.y > fall_reset_y:
		player.velocity = Vector2.ZERO
		player.global_position = spawn_position
		player.spawn_vapor_burst(8)
		GameEvents.camera_shake_requested.emit(2.5, 0.18)


func _build_parallax() -> void:
	var sky_layer := ParallaxLayer.new()
	sky_layer.motion_scale = Vector2.ZERO
	sky_layer.motion_mirroring = Vector2(480.0, 0.0)
	var sky_sprite := Sprite2D.new()
	sky_sprite.centered = false
	sky_sprite.texture = PixelArtFactory.create_sky_gradient_texture(480, 270, _palette)
	sky_layer.add_child(sky_sprite)
	parallax_bg.add_child(sky_layer)

	var far_layer := ParallaxLayer.new()
	far_layer.motion_scale = Vector2(0.18, 0.06)
	far_layer.motion_mirroring = Vector2(480.0, 0.0)
	var far_sprite := Sprite2D.new()
	far_sprite.centered = false
	far_sprite.position = Vector2(0.0, 85.0)
	far_sprite.texture = PixelArtFactory.create_parallax_peaks_texture(
		480, 185, _palette.far_mountain, _palette.sky_horizon.lerp(_palette.far_mountain, 0.45)
	)
	far_layer.add_child(far_sprite)
	parallax_bg.add_child(far_layer)

	var mid_layer := ParallaxLayer.new()
	mid_layer.motion_scale = Vector2(0.42, 0.14)
	mid_layer.motion_mirroring = Vector2(480.0, 0.0)
	var mid_sprite := Sprite2D.new()
	mid_sprite.centered = false
	mid_sprite.position = Vector2(0.0, 118.0)
	mid_sprite.texture = PixelArtFactory.create_parallax_peaks_texture(
		480, 155, _palette.mid_mountain, _palette.ground_top.darkened(0.25)
	)
	mid_layer.add_child(mid_sprite)
	parallax_bg.add_child(mid_layer)


func _build_geometry() -> void:
	var defs := [
		# Zone 1 : Prairie de l'Éveil
		[Rect2(0, 204, 340, 76), "grass"],
		[Rect2(185, 170, 68, 16), "grass"],
		[Rect2(270, 136, 72, 16), "grass"],
		[Rect2(380, 188, 130, 42), "grass"],
		[Rect2(545, 158, 96, 24), "grass"],
		[Rect2(675, 186, 170, 54), "grass"],
		[Rect2(760, 112, 76, 16), "grass"],
		[Rect2(885, 166, 110, 30), "grass"],
		[Rect2(1030, 184, 145, 66), "grass"],
		# Zone 2 : Cascades Suspendues
		[Rect2(1175, 184, 95, 10), "bridge"],
		[Rect2(1270, 180, 165, 52), "grass"],
		[Rect2(1470, 146, 88, 24), "grass"],
		[Rect2(1585, 110, 104, 24), "grass"],
		[Rect2(1550, 214, 140, 26), "stone"],
		[Rect2(1730, 172, 120, 36), "grass"],
		[Rect2(1880, 60, 96, 18), "stone"],
		[Rect2(2010, 168, 185, 44), "grass"],
		[Rect2(2225, 152, 110, 36), "grass"],
		# Zone 3 : Forêt Lumineuse & Ruines
		[Rect2(2360, 176, 220, 64), "grass"],
		[Rect2(2450, 112, 72, 16), "stone"],
		[Rect2(2620, 196, 160, 50), "grass"],
		[Rect2(2740, 92, 110, 20), "grass"],
		[Rect2(2820, 178, 145, 46), "stone"],
		[Rect2(2965, 178, 85, 10), "bridge"],
		[Rect2(3050, 168, 185, 56), "grass"],
		[Rect2(3270, 138, 95, 24), "stone"],
		[Rect2(3395, 164, 135, 48), "grass"],
		# Zone 4 : Contreforts & Sanctuaire
		[Rect2(3560, 152, 120, 36), "stone"],
		[Rect2(3735, 118, 84, 20), "stone"],
		[Rect2(3880, 178, 110, 26), "stone"],
		[Rect2(4035, 74, 92, 18), "grass"],
		[Rect2(4040, 166, 115, 28), "stone"],
		[Rect2(4190, 136, 88, 20), "stone"],
		[Rect2(4315, 148, 320, 88), "stone"],
	]
	for item in defs:
		_add_platform(item[0], item[1])

	_add_wall(Vector2(-8, 60), Vector2(16, 620))
	_add_wall(Vector2(WORLD_WIDTH + 8, 60), Vector2(16, 620))


func _add_platform(rect: Rect2, style: String) -> void:
	var body := StaticBody2D.new()
	body.collision_layer = 1
	body.collision_mask = 0
	body.position = rect.position + rect.size * 0.5

	var col := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = rect.size
	col.shape = shape
	body.add_child(col)

	var sprite := Sprite2D.new()
	match style:
		"bridge":
			sprite.texture = PixelArtFactory.create_bridge_texture(int(rect.size.x), int(rect.size.y))
		"stone":
			sprite.texture = PixelArtFactory.create_stone_platform_texture(int(rect.size.x), int(rect.size.y), _palette)
		_:
			sprite.texture = PixelArtFactory.create_platform_texture(int(rect.size.x), int(rect.size.y), _palette)
	body.add_child(sprite)
	platforms_root.add_child(body)


func _add_wall(pos: Vector2, size: Vector2) -> void:
	var body := StaticBody2D.new()
	body.collision_layer = 1
	body.position = pos
	var col := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = size
	col.shape = shape
	body.add_child(col)
	platforms_root.add_child(body)


func _build_scenery() -> void:
	var tex_tree_big := PixelArtFactory.create_tree_texture(1.25, Color("#7fe896"))
	var tex_tree_med := PixelArtFactory.create_tree_texture(0.95, Color("#72d699"))
	var tex_tree_glow := PixelArtFactory.create_tree_texture(1.1, Color("#7ae8e2"))
	var tex_arch := PixelArtFactory.create_arch_texture()

	for pos in [Vector2(115, 204), Vector2(2075, 168), Vector2(2655, 196)]:
		_add_prop_sprite(tex_tree_big, pos)
	for pos in [Vector2(435, 188), Vector2(1345, 180)]:
		_add_prop_sprite(tex_tree_med, pos)
	for pos in [Vector2(1095, 184), Vector2(2515, 176), Vector2(3115, 168)]:
		_add_prop_sprite(tex_tree_glow, pos)
	for pos in [Vector2(730, 186), Vector2(1775, 172), Vector2(2435, 176), Vector2(3435, 164), Vector2(4370, 148)]:
		_add_prop_sprite(tex_arch, pos)

	# Cascades
	for wf in [
		Rect2(1380, 180, 16, 160),
		Rect2(1645, 110, 12, 104),
		Rect2(2135, 168, 18, 170),
		Rect2(3470, 164, 14, 170),
	]:
		var water := ColorRect.new()
		water.position = wf.position
		water.size = wf.size
		water.color = Color(0.39, 0.78, 0.95, 0.7)
		props_root.add_child(water)

	# Sanctuaire final
	var gate := ColorRect.new()
	gate.size = Vector2(44, 52)
	gate.position = _sanctuary_pos + Vector2(-22, -52)
	gate.color = Color("#46425e")
	props_root.add_child(gate)

	var portal := ColorRect.new()
	portal.size = Vector2(20, 36)
	portal.position = _sanctuary_pos + Vector2(-10, -36)
	portal.color = Color(0.58, 0.91, 1.0, 0.65)
	props_root.add_child(portal)


func _add_prop_sprite(tex: Texture2D, ground_pos: Vector2) -> void:
	var sp := Sprite2D.new()
	sp.texture = tex
	sp.centered = false
	sp.position = ground_pos - Vector2(tex.get_width() * 0.5, tex.get_height())
	props_root.add_child(sp)


func _build_wind_currents() -> void:
	for cfg in [
		[Vector2(1925.0, 162.0), Vector2(54.0, 195.0), 205.0],
		[Vector2(3708.0, 158.0), Vector2(46.0, 180.0), 195.0],
		[Vector2(4016.0, 164.0), Vector2(48.0, 185.0), 205.0],
	]:
		var wind: WindCurrent = WIND_SCENE.instantiate()
		wind.position = cfg[0]
		wind.zone_size = cfg[1]
		wind.lift_force = cfg[2]
		props_root.add_child(wind)


func _build_interactives() -> void:
	for cp_pos in [Vector2(1310, 180), Vector2(2395, 176), Vector2(3595, 152)]:
		var pillar := ColorRect.new()
		pillar.size = Vector2(8, 20)
		pillar.position = cp_pos + Vector2(-4, -20)
		pillar.color = Color("#4b4a63")
		props_root.add_child(pillar)
		var gem := ColorRect.new()
		gem.size = Vector2(4, 6)
		gem.position = cp_pos + Vector2(-2, -16)
		gem.color = Color("#3a3a4d")
		props_root.add_child(gem)
		_checkpoints.append({"pos": cp_pos, "active": false, "crystal": gem})

	for m_cfg in [
		[Vector2(2690, 196), -360.0],
		[Vector2(3175, 168), -330.0],
		[Vector2(3932, 178), -345.0],
	]:
		var cap := ColorRect.new()
		cap.size = Vector2(20, 6)
		cap.position = m_cfg[0] + Vector2(-10, -10)
		cap.color = Color("#d95b7a")
		props_root.add_child(cap)
		_mushrooms.append({"pos": m_cfg[0], "power": m_cfg[1]})

	for orb_pos in [
		Vector2(306, 116), Vector2(798, 92), Vector2(1100, 162),
		Vector2(1620, 194), Vector2(1928, 40), Vector2(2275, 130),
		Vector2(2795, 70), Vector2(3008, 152), Vector2(3318, 116),
		Vector2(3777, 96), Vector2(4081, 52), Vector2(4360, 126),
	]:
		var orb := ColorRect.new()
		orb.size = Vector2(6, 6)
		orb.position = orb_pos - Vector2(3, 3)
		orb.color = Color("#8eeeff")
		props_root.add_child(orb)
		_orbs.append({"pos": orb_pos, "collected": false, "node": orb})


func _build_enemies() -> void:
	var spawns := [
		[&"slime", Vector2(455, 175), 36, 54.0, 10, false, false],
		[&"slime", Vector2(755, 174), 36, 54.0, 10, false, false],
		[&"crow", Vector2(960, 112), 42, 78.0, 12, true, false],
		[&"slime", Vector2(1365, 168), 36, 54.0, 10, false, false],
		[&"mage", Vector2(1630, 90), 48, 52.0, 12, false, false],
		[&"stalker", Vector2(2090, 150), 58, 98.0, 15, false, false],
		[&"golem", Vector2(3145, 142), 130, 40.0, 22, false, true],
		[&"sentinel", Vector2(4395, 118), 260, 66.0, 20, false, true],
	]
	for cfg in spawns:
		var enemy := EnemyBase.new()
		enemy.enemy_type = cfg[0]
		enemy.position = cfg[1]
		enemy.max_hp = cfg[2]
		enemy.move_speed = cfg[3]
		enemy.contact_damage = cfg[4]
		enemy.is_flying = cfg[5]
		enemy.is_heavy = cfg[6]
		enemy.add_to_group(&"enemies")
		props_root.add_child(enemy)


func _build_ambient_particles() -> void:
	ambient_particles.position = Vector2(WORLD_WIDTH * 0.5, 110.0)
	ambient_particles.texture = PixelArtFactory.create_soft_pixel_texture(2, _palette.accent_glow)
	ambient_particles.amount = 80
	ambient_particles.lifetime = 3.2
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(WORLD_WIDTH * 0.49, 120.0, 0.0)
	mat.direction = Vector3(0.2, -1.0, 0.0)
	mat.spread = 180.0
	mat.initial_velocity_min = 4.0
	mat.initial_velocity_max = 12.0
	mat.gravity = Vector3.ZERO
	ambient_particles.process_material = mat
	ambient_particles.emitting = true


func _configure_camera() -> void:
	camera.limit_left = 0
	camera.limit_right = int(WORLD_WIDTH)
	camera.limit_top = -240
	camera.limit_bottom = 330


func _build_world_palette(level_num: int) -> WorldPaletteData:
	var pal := WorldPaletteData.new()
	var world_idx := int(floor(float(level_num - 1) / 6.0))
	match world_idx:
		1:
			pal.world_id = &"royaume_des_sables"
			pal.world_name = "Le Royaume des Sables"
			pal.sky_top = Color("#8c3b20")
			pal.sky_mid = Color("#d97b38")
			pal.sky_horizon = Color("#ffe08c")
			pal.ground_top = Color("#d9a248")
			pal.ground_edge = Color("#ffe382")
		2:
			pal.world_id = &"terres_gelees"
			pal.world_name = "Les Terres Gelées"
			pal.sky_top = Color("#152b4f")
			pal.sky_mid = Color("#2d5d8c")
			pal.sky_horizon = Color("#b8ecff")
			pal.ground_top = Color("#9ee8ff")
			pal.ground_edge = Color("#ffffff")
		3:
			pal.world_id = &"dimension_du_vent"
			pal.world_name = "La Dimension du Vent"
			pal.sky_top = Color("#144f4c")
			pal.sky_mid = Color("#2ca38b")
			pal.sky_horizon = Color("#c4ffeb")
			pal.ground_top = Color("#4ec48b")
			pal.ground_edge = Color("#a8ffce")
		4:
			pal.world_id = &"domaine_du_temps"
			pal.world_name = "Le Domaine du Temps"
			pal.sky_top = Color("#1e1233")
			pal.sky_mid = Color("#47216b")
			pal.sky_horizon = Color("#bd69b8")
			pal.ground_top = Color("#9e4dc4")
			pal.ground_edge = Color("#ffb8ff")
		5:
			pal.world_id = &"aetheria_finale"
			pal.world_name = "Aetheria — Cœur Brisé"
			pal.sky_top = Color("#120814")
			pal.sky_mid = Color("#3b1126")
			pal.sky_horizon = Color("#a82d3b")
			pal.ground_top = Color("#bf3f4a")
			pal.ground_edge = Color("#ff9973")
	return pal
