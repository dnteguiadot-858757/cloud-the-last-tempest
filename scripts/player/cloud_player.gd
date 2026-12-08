class_name CloudPlayer
extends CharacterBody2D
## Contrôleur principal du petit Nuage.
## Coordonne les composants autonomes (FSM, Vie, Énergie, Combat, Shader, Particules).

@export var config: PlayerMovementConfig

var facing_dir: int = 1
var can_double_jump: bool = true
var coyote_timer: float = 0.0
var jump_buffer_timer: float = 0.0
var glide_fuel: float = 2.6
var updraft_force: float = 0.0

var _dodge_cooldown_timer: float = 0.0
var _can_air_dodge: bool = true
var _was_on_floor: bool = false
var _hover_time: float = 0.0
var _visual_scale: Vector2 = Vector2.ONE
var _action_override_timer: float = 0.0
var _shader_mat: ShaderMaterial

@onready var visual_root: Node2D = $VisualRoot
@onready var sprite: AnimatedSprite2D = $VisualRoot/AnimatedSprite2D
@onready var vapor_particles: GPUParticles2D = $VisualRoot/VaporTrailParticles
@onready var state_machine: StateMachine = $StateMachine
@onready var health_component: HealthComponent = $HealthComponent
@onready var energy_component: EnergyComponent = $EnergyComponent
@onready var combat_component: CombatComponent = $CombatComponent


func _ready() -> void:
	if config == null:
		config = PlayerMovementConfig.new()
	glide_fuel = config.glide_max_duration

	sprite.sprite_frames = PixelArtFactory.create_hero_sprite_frames(GameManager.hero_type)
	_setup_shader()
	_setup_particles()

	health_component.health_changed.connect(func(c: int, m: int) -> void: GameEvents.player_health_changed.emit(c, m))
	health_component.died.connect(_on_health_depleted)
	energy_component.energy_changed.connect(func(c: float, m: float) -> void: GameEvents.player_energy_changed.emit(c, m))
	GameEvents.power_selected.connect(_on_power_selected)

	state_machine.initialize(self)
	_apply_element_palette(PowerManager.get_active_power(), false)
	GameEvents.player_hearts_changed.emit(GameManager.hearts, GameManager.max_hearts)
	GameEvents.player_spawned.emit(self)


func _on_health_depleted() -> void:
	var is_game_over := GameManager.lose_heart()
	if not is_game_over:
		health_component.current_health = health_component.max_health
		health_component.health_changed.emit(health_component.current_health, health_component.max_health)
		velocity = Vector2.ZERO
		spawn_vapor_burst(10)
		var arena := get_parent()
		if arena != null and "spawn_position" in arena:
			global_position = arena.spawn_position
	else:
		play_anim(&"defeat")


func set_hero_type(new_type: StringName) -> void:
	sprite.sprite_frames = PixelArtFactory.create_hero_sprite_frames(new_type)
	sprite.play(&"idle")
	spawn_vapor_burst(8)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed(&"power_prev"):
		PowerManager.cycle_power(-1)
	elif event.is_action_pressed(&"power_next"):
		PowerManager.cycle_power(1)
	elif event.is_action_pressed(&"attack"):
		_trigger_attack()
	elif event.is_action_pressed(&"power_cast"):
		_trigger_power_cast()

	state_machine.process_input(event)


func _physics_process(delta: float) -> void:
	_hover_time += delta
	_update_timers(delta)

	var was_grounded := is_on_floor()
	if was_grounded:
		coyote_timer = config.coyote_time
		can_double_jump = true
		_can_air_dodge = true
		glide_fuel = minf(config.glide_max_duration, glide_fuel + delta * 3.5)
	elif _was_on_floor and velocity.y >= 0.0:
		coyote_timer = config.coyote_time
	_was_on_floor = was_grounded

	# Soulèvement passif dans un courant d'air même sans planer
	if updraft_force > 0.0 and not (state_machine.current_state is GlideState) and not (state_machine.current_state is DodgeState):
		velocity.y = minf(velocity.y, -updraft_force * 0.45)

	state_machine.process_physics(delta)
	_update_visual_effects(delta)


func get_move_input() -> float:
	var axis := Input.get_axis(&"move_left", &"move_right")
	if absf(axis) > 0.1:
		facing_dir = 1 if axis > 0.0 else -1
		sprite.flip_h = facing_dir < 0
	return axis


func apply_horizontal_movement(dir: float, delta: float, on_ground: bool) -> void:
	var accel := config.ground_acceleration if on_ground else config.air_acceleration
	var decel := config.ground_deceleration if on_ground else config.air_deceleration
	if absf(dir) > 0.05:
		velocity.x = move_toward(velocity.x, dir * config.max_speed, accel * delta)
	else:
		velocity.x = move_toward(velocity.x, 0.0, decel * delta)


func apply_gravity(delta: float) -> void:
	var grav := config.gravity_rise if velocity.y < 0.0 else config.gravity_fall
	velocity.y = minf(config.max_fall_speed, velocity.y + grav * delta)


func on_landed() -> void:
	can_double_jump = true
	_can_air_dodge = true
	apply_squash_stretch(Vector2(1.20, 0.80))
	spawn_vapor_burst(4)
	AudioManager.play_sfx(&"land", 0.08, -4.0)


func consume_jump_buffer() -> bool:
	if jump_buffer_timer > 0.0:
		jump_buffer_timer = 0.0
		return true
	return false


func can_dodge() -> bool:
	if _dodge_cooldown_timer > 0.0:
		return false
	return is_on_floor() or _can_air_dodge


func consume_dodge() -> void:
	_dodge_cooldown_timer = config.dodge_cooldown
	if not is_on_floor():
		_can_air_dodge = false


func play_anim(anim_name: StringName) -> void:
	if _action_override_timer > 0.0 and anim_name != &"dodge":
		return
	if sprite.sprite_frames != null and sprite.sprite_frames.has_animation(anim_name):
		if sprite.animation != anim_name:
			sprite.play(anim_name)


func apply_squash_stretch(target_scale: Vector2) -> void:
	_visual_scale = target_scale


func set_aura_pulse(amount: float) -> void:
	if _shader_mat != null:
		_shader_mat.set_shader_parameter("aura_pulse", amount)


func spawn_vapor_burst(count: int = 6) -> void:
	var active_power := PowerManager.get_active_power()
	for i in count:
		var puff := Sprite2D.new()
		puff.texture = PixelArtFactory.create_soft_pixel_texture(3, active_power.element_color)
		puff.global_position = global_position + Vector2(randf_range(-7.0, 7.0), randf_range(-2.0, 8.0))
		get_parent().add_child(puff)

		var drift := Vector2(randf_range(-22.0, 22.0), randf_range(-16.0, 8.0))
		var tw := puff.create_tween()
		tw.set_parallel(true)
		tw.tween_property(puff, "global_position", puff.global_position + drift, 0.34).set_ease(Tween.EASE_OUT)
		tw.tween_property(puff, "scale", Vector2.ZERO, 0.34)
		tw.tween_property(puff, "modulate:a", 0.0, 0.34)
		tw.chain().tween_callback(puff.queue_free)


func spawn_afterimage() -> void:
	if sprite.sprite_frames == null:
		return
	var ghost := Sprite2D.new()
	ghost.texture = sprite.sprite_frames.get_frame_texture(sprite.animation, sprite.frame)
	ghost.flip_h = sprite.flip_h
	ghost.global_position = sprite.global_position
	var active_power := PowerManager.get_active_power()
	ghost.modulate = Color(active_power.element_color.r, active_power.element_color.g, active_power.element_color.b, 0.52)
	get_parent().add_child(ghost)

	var tw := ghost.create_tween()
	tw.tween_property(ghost, "modulate:a", 0.0, 0.22)
	tw.tween_callback(ghost.queue_free)


func enter_updraft(force: float) -> void:
	updraft_force = maxf(updraft_force, force)
	can_double_jump = true
	_can_air_dodge = true


func exit_updraft() -> void:
	updraft_force = 0.0


func _trigger_attack() -> void:
	if not combat_component.trigger_attack(false):
		return
	_action_override_timer = 0.22
	if sprite.sprite_frames.has_animation(&"attack"):
		sprite.play(&"attack")
	var strike_pos := global_position + Vector2(float(facing_dir) * 20.0, 0.0)
	var elem_id := PowerManager.active_power_id
	for node in get_tree().get_nodes_in_group(&"enemies"):
		if node is EnemyBase and node.global_position.distance_to(strike_pos) < 32.0:
			node.take_damage(18, float(facing_dir) * 95.0, elem_id)
	spawn_vapor_burst(5)
	AudioManager.play_sfx(&"dodge", 0.12, -3.0)


func _trigger_power_cast() -> void:
	var pwr := PowerManager.get_active_power()
	if not energy_component.try_consume(pwr.energy_cost):
		return
	_action_override_timer = 0.28
	if sprite.sprite_frames.has_animation(&"attack_charged"):
		sprite.play(&"attack_charged")
	for node in get_tree().get_nodes_in_group(&"enemies"):
		if node is EnemyBase and node.global_position.distance_to(global_position) < 96.0:
			var push_dir := 1.0 if node.global_position.x >= global_position.x else -1.0
			node.take_damage(28, push_dir * 120.0, pwr.id)
	spawn_vapor_burst(10)
	AudioManager.play_sfx(&"transform")
	GameEvents.power_used.emit(pwr.id)


func _on_power_selected(power_id: StringName) -> void:
	var data: PowerData = PowerManager.powers.get(power_id, PowerManager.get_active_power())
	_apply_element_palette(data, true)


func _apply_element_palette(data: PowerData, with_transform_fx: bool) -> void:
	if _shader_mat != null:
		_shader_mat.set_shader_parameter("element_tint", data.element_color)
		_shader_mat.set_shader_parameter("tint_strength", 0.0 if data.id == &"none" else 0.78)
	if vapor_particles != null:
		vapor_particles.modulate = data.element_color

	if with_transform_fx:
		_action_override_timer = 0.28
		if sprite.sprite_frames.has_animation(&"transform"):
			sprite.play(&"transform")
		apply_squash_stretch(Vector2(1.22, 1.22))
		spawn_vapor_burst(10)
		AudioManager.play_sfx(&"transform")
		if _shader_mat != null:
			_shader_mat.set_shader_parameter("flash_amount", 0.85)
			var tw := create_tween()
			tw.tween_method(
				func(v: float) -> void: _shader_mat.set_shader_parameter("flash_amount", v),
				0.85,
				0.0,
				0.26
			)


func _update_timers(delta: float) -> void:
	if coyote_timer > 0.0:
		coyote_timer = maxf(0.0, coyote_timer - delta)
	if jump_buffer_timer > 0.0:
		jump_buffer_timer = maxf(0.0, jump_buffer_timer - delta)
	if _dodge_cooldown_timer > 0.0:
		_dodge_cooldown_timer = maxf(0.0, _dodge_cooldown_timer - delta)
	if _action_override_timer > 0.0:
		_action_override_timer = maxf(0.0, _action_override_timer - delta)


func _update_visual_effects(delta: float) -> void:
	_visual_scale = _visual_scale.lerp(Vector2.ONE, 1.0 - exp(-16.0 * delta))
	visual_root.scale = _visual_scale

	# Flottement permanent subtil du nuage
	var hover_amp := 1.4 if is_on_floor() else 0.6
	sprite.position.y = -4.0 + sin(_hover_time * 3.8) * hover_amp


func _setup_shader() -> void:
	var shader: Shader = load("res://assets/shaders/cloud_aura.gdshader")
	if shader != null:
		_shader_mat = ShaderMaterial.new()
		_shader_mat.shader = shader
		sprite.material = _shader_mat


func _setup_particles() -> void:
	vapor_particles.texture = PixelArtFactory.create_soft_pixel_texture(2, Color.WHITE)
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(6.0, 2.0, 0.0)
	mat.direction = Vector3(0.0, -1.0, 0.0)
	mat.spread = 35.0
	mat.initial_velocity_min = 6.0
	mat.initial_velocity_max = 16.0
	mat.gravity = Vector3(0.0, -8.0, 0.0)
	mat.scale_min = 0.8
	mat.scale_max = 1.4
	vapor_particles.process_material = mat
	vapor_particles.amount = 10
	vapor_particles.lifetime = 0.55
	vapor_particles.emitting = true
