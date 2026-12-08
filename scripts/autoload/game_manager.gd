extends Node
## Gestionnaire principal du jeu (Autoload: GameManager).
## Configure les contrôles clavier (AZERTY/QWERTY) et manette, gère la pause et les états globaux.

var is_paused: bool = false
var current_world_id: StringName = &"vallee_des_nuages"
var current_level: int = 1
var hero_type: StringName = &"cloud"
var hearts: int = 5
var max_hearts: int = 5
var sfx_volume: float = 0.85
var difficulty: StringName = &"normal"


func lose_heart() -> bool:
	hearts = maxi(0, hearts - 1)
	GameEvents.player_hearts_changed.emit(hearts, max_hearts)
	if hearts <= 0:
		is_paused = true
		get_tree().paused = true
		GameEvents.game_over_triggered.emit()
		return true
	return false


func restart_full_game() -> void:
	hearts = max_hearts
	current_level = 1
	current_world_id = &"vallee_des_nuages"
	is_paused = false
	get_tree().paused = false
	GameEvents.player_hearts_changed.emit(hearts, max_hearts)
	get_tree().reload_current_scene()


func advance_level() -> void:
	current_level = 1 if current_level >= 36 else current_level + 1
	get_tree().reload_current_scene()


func set_hero_type(new_type: StringName) -> void:
	hero_type = new_type
	var p := get_tree().get_first_node_in_group(&"player")
	if p != null and p.has_method(&"set_hero_type"):
		p.set_hero_type(new_type)


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_setup_input_map()


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed(&"pause"):
		toggle_pause()
	elif event.is_action_pressed(&"reset_prototype"):
		reset_current_scene()


func toggle_pause() -> void:
	is_paused = not is_paused
	get_tree().paused = is_paused
	GameEvents.pause_toggled.emit(is_paused)


func reset_current_scene() -> void:
	if is_paused:
		toggle_pause()
	get_tree().reload_current_scene()


func _setup_input_map() -> void:
	# Déplacement horizontal (Flèches + positions physiques A/D -> Q/D sur AZERTY + Stick/D-Pad)
	_ensure_action(&"move_left", [
		_key(KEY_LEFT),
		_phys_key(KEY_A),
		_joy_btn(JOY_BUTTON_DPAD_LEFT),
		_joy_axis(JOY_AXIS_LEFT_X, -1.0),
	])
	_ensure_action(&"move_right", [
		_key(KEY_RIGHT),
		_phys_key(KEY_D),
		_joy_btn(JOY_BUTTON_DPAD_RIGHT),
		_joy_axis(JOY_AXIS_LEFT_X, 1.0),
	])
	_ensure_action(&"move_up", [
		_key(KEY_UP),
		_phys_key(KEY_W),
		_joy_btn(JOY_BUTTON_DPAD_UP),
		_joy_axis(JOY_AXIS_LEFT_Y, -1.0),
	])
	_ensure_action(&"move_down", [
		_key(KEY_DOWN),
		_phys_key(KEY_S),
		_joy_btn(JOY_BUTTON_DPAD_DOWN),
		_joy_axis(JOY_AXIS_LEFT_Y, 1.0),
	])

	# Saut & Vol plané (Espace / Haut physique / Bouton A)
	_ensure_action(&"jump", [
		_key(KEY_SPACE),
		_key(KEY_UP),
		_phys_key(KEY_W),
		_joy_btn(JOY_BUTTON_A),
	])
	# Esquive / Dash (Shift / C / Bouton B)
	_ensure_action(&"dodge", [
		_key(KEY_SHIFT),
		_key(KEY_C),
		_joy_btn(JOY_BUTTON_B),
	])
	# Attaque normale (J / Z physique / Bouton X)
	_ensure_action(&"attack", [
		_key(KEY_J),
		_key(KEY_X),
		_joy_btn(JOY_BUTTON_X),
	])
	# Pouvoir élémentaire (K / E physique / Bouton Y)
	_ensure_action(&"power_cast", [
		_key(KEY_K),
		_key(KEY_F),
		_joy_btn(JOY_BUTTON_Y),
	])
	# Changement de pouvoir (Q / E ou Tab / LB / RB)
	_ensure_action(&"power_prev", [
		_phys_key(KEY_Q),
		_joy_btn(JOY_BUTTON_LEFT_SHOULDER),
	])
	_ensure_action(&"power_next", [
		_phys_key(KEY_E),
		_key(KEY_TAB),
		_joy_btn(JOY_BUTTON_RIGHT_SHOULDER),
	])
	# Système
	_ensure_action(&"pause", [
		_key(KEY_ESCAPE),
		_joy_btn(JOY_BUTTON_START),
	])
	_ensure_action(&"reset_prototype", [
		_key(KEY_R),
	])


func _ensure_action(action_name: StringName, events: Array) -> void:
	if not InputMap.has_action(action_name):
		InputMap.add_action(action_name, 0.25)
	for ev in events:
		if not InputMap.action_has_event(action_name, ev):
			InputMap.action_add_event(action_name, ev)


func _key(keycode: Key) -> InputEventKey:
	var ev := InputEventKey.new()
	ev.keycode = keycode
	return ev


func _phys_key(physical_keycode: Key) -> InputEventKey:
	var ev := InputEventKey.new()
	ev.physical_keycode = physical_keycode
	return ev


func _joy_btn(button_index: JoyButton) -> InputEventJoypadButton:
	var ev := InputEventJoypadButton.new()
	ev.button_index = button_index
	return ev


func _joy_axis(axis: JoyAxis, axis_value: float) -> InputEventJoypadMotion:
	var ev := InputEventJoypadMotion.new()
	ev.axis = axis
	ev.axis_value = axis_value
	return ev
