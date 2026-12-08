class_name CloudCamera2D
extends Camera2D
## Caméra 2D à défilement horizontal fluide avec look-ahead directionnel,
## suivi vertical amorti et gestion du screen shake.

@export var target_path: NodePath
@export var look_ahead_distance: float = 34.0
@export var horizontal_follow_speed: float = 7.5
@export var vertical_follow_speed: float = 5.5
@export var vertical_offset: float = -18.0

var _target: CloudPlayer
var _look_ahead_x: float = 0.0
var _shake_intensity: float = 0.0
var _shake_duration: float = 0.0
var _shake_timer: float = 0.0


func _ready() -> void:
	enabled = true
	if not target_path.is_empty():
		_target = get_node_or_null(target_path) as CloudPlayer
	GameEvents.player_spawned.connect(_on_player_spawned)
	GameEvents.camera_shake_requested.connect(_on_shake_requested)


func _physics_process(delta: float) -> void:
	if _target == null:
		return

	var desired_look := float(_target.facing_dir) * look_ahead_distance
	_look_ahead_x = lerpf(_look_ahead_x, desired_look, 1.0 - exp(-4.5 * delta))

	var desired_pos := Vector2(
		_target.global_position.x + _look_ahead_x,
		_target.global_position.y + vertical_offset
	)

	global_position.x = lerpf(global_position.x, desired_pos.x, 1.0 - exp(-horizontal_follow_speed * delta))
	global_position.y = lerpf(global_position.y, desired_pos.y, 1.0 - exp(-vertical_follow_speed * delta))

	if _shake_timer > 0.0:
		_shake_timer = maxf(0.0, _shake_timer - delta)
		var decay := _shake_timer / maxf(0.001, _shake_duration)
		offset = Vector2(
			randf_range(-1.0, 1.0),
			randf_range(-1.0, 1.0)
		) * (_shake_intensity * decay)
	else:
		offset = Vector2.ZERO


func _on_player_spawned(player: Node2D) -> void:
	if player is CloudPlayer:
		_target = player
		global_position = _target.global_position + Vector2(0.0, vertical_offset)


func _on_shake_requested(intensity: float, duration: float) -> void:
	_shake_intensity = maxf(_shake_intensity, intensity)
	_shake_duration = maxf(0.05, duration)
	_shake_timer = _shake_duration
