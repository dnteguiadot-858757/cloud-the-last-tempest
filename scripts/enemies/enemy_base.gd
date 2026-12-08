class_name EnemyBase
extends CharacterBody2D
## Classe de base modulaire pour les ennemis d'Aetheria (Godot 4).
## Implémente la machine à états IA : PATROL, CHASE, ATTACK, DODGE, FLEE, RETURN.

enum AIState { PATROL, CHASE, ATTACK, DODGE, FLEE, RETURN }

signal defeated(enemy: EnemyBase, position: Vector2)

@export var enemy_type: StringName = &"slime"
@export var max_hp: int = 36
@export var move_speed: float = 54.0
@export var contact_damage: int = 10
@export var detect_range: float = 130.0
@export var attack_range: float = 44.0
@export var leash_range: float = 160.0
@export var patrol_span: float = 48.0
@export var is_flying: bool = false
@export var is_heavy: bool = false

var current_hp: int
var ai_state: AIState = AIState.PATROL
var facing_dir: int = -1
var patrol_dir: int = 1
var home_position: Vector2
var stun_timer: float = 0.0
var freeze_timer: float = 0.0
var attack_cooldown: float = 0.4
var _anim_time: float = 0.0
var _visual_rect: ColorRect
var _player_ref: CloudPlayer


func _ready() -> void:
	collision_layer = 4 # Layer 3: Enemy
	collision_mask = 1  # Layer 1: World
	current_hp = max_hp
	home_position = global_position
	_build_placeholder_visual()


func _build_placeholder_visual() -> void:
	var col_shape := CollisionShape2D.new()
	var rect_shape := RectangleShape2D.new()
	rect_shape.size = Vector2(18, 16) if enemy_type == &"slime" else Vector2(22, 24)
	col_shape.shape = rect_shape
	add_child(col_shape)

	_visual_rect = ColorRect.new()
	_visual_rect.size = rect_shape.size
	_visual_rect.position = -rect_shape.size * 0.5
	match enemy_type:
		&"crow":
			_visual_rect.color = Color("#5f5299")
		&"stalker":
			_visual_rect.color = Color("#d14b76")
		&"mage":
			_visual_rect.color = Color("#b56a8c")
		&"golem":
			_visual_rect.color = Color("#5b5273")
		&"sentinel":
			_visual_rect.color = Color("#63e6ab")
		_:
			_visual_rect.color = Color("#8f6ef5")
	add_child(_visual_rect)


func _physics_process(delta: float) -> void:
	if current_hp <= 0:
		return
	_anim_time += delta
	if attack_cooldown > 0.0:
		attack_cooldown = maxf(0.0, attack_cooldown - delta)
	if stun_timer > 0.0:
		stun_timer = maxf(0.0, stun_timer - delta)
		velocity.x *= 0.85
		move_and_slide()
		return
	if freeze_timer > 0.0:
		freeze_timer = maxf(0.0, freeze_timer - delta)
		velocity.x *= 0.7
		move_and_slide()
		return

	if _player_ref == null:
		_player_ref = get_tree().get_first_node_in_group(&"player") as CloudPlayer
	if _player_ref != null:
		_update_ai(delta, _player_ref)

	if not is_flying:
		velocity.y = minf(310.0, velocity.y + 780.0 * delta)
	move_and_slide()

	if _player_ref != null and global_position.distance_to(_player_ref.global_position) < 16.0:
		_player_ref.health_component.take_damage(contact_damage)


func _update_ai(_delta: float, target: CloudPlayer) -> void:
	var dx := target.global_position.x - global_position.x
	var dist := global_position.distance_to(target.global_position)
	var dist_home := absf(global_position.x - home_position.x)

	if enemy_type == &"slime" and current_hp <= int(float(max_hp) * 0.3) and dist < 95.0:
		ai_state = AIState.FLEE
	elif dist <= attack_range and attack_cooldown <= 0.0:
		ai_state = AIState.ATTACK
	elif dist <= detect_range and dist_home <= leash_range:
		ai_state = AIState.CHASE
	elif dist_home > 24.0 and dist > detect_range * 1.15:
		ai_state = AIState.RETURN
	else:
		ai_state = AIState.PATROL

	match ai_state:
		AIState.PATROL:
			var target_x := home_position.x + float(patrol_dir) * patrol_span
			if absf(global_position.x - target_x) < 6.0 or is_on_wall():
				patrol_dir *= -1
			facing_dir = patrol_dir
			velocity.x = float(patrol_dir) * (move_speed * 0.55)
			if is_flying:
				velocity.y = sin(_anim_time * 2.4) * 18.0
		AIState.CHASE:
			facing_dir = 1 if dx >= 0.0 else -1
			velocity.x = float(facing_dir) * move_speed
			if is_flying:
				velocity.y = clampf((target.global_position.y - 32.0 - global_position.y) * 2.5, -90.0, 90.0)
		AIState.ATTACK:
			facing_dir = 1 if dx >= 0.0 else -1
			velocity.x = float(facing_dir) * move_speed * 1.4
			if is_on_floor() and not is_heavy:
				velocity.y = -150.0
			attack_cooldown = 1.0
			ai_state = AIState.CHASE
		AIState.FLEE:
			facing_dir = -1 if dx >= 0.0 else 1
			velocity.x = float(facing_dir) * move_speed * 1.15
		AIState.RETURN:
			var dir_home := 1 if home_position.x >= global_position.x else -1
			facing_dir = dir_home
			velocity.x = float(dir_home) * move_speed * 0.8


func take_damage(amount: int, knock_x: float = 0.0, element_id: StringName = &"none") -> void:
	if current_hp <= 0:
		return
	current_hp = maxi(0, current_hp - amount)
	velocity.x += knock_x * (0.3 if is_heavy else 1.0)
	if element_id == &"ice":
		freeze_timer = 2.5
	elif element_id == &"electricity":
		stun_timer = 0.7
	if current_hp == 0:
		defeated.emit(self, global_position)
		queue_free()
