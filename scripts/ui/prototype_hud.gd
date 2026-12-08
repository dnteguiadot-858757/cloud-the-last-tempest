class_name PrototypeHUD
extends CanvasLayer
## Interface utilisateur minimaliste Pixel Art découplée via GameEvents.

var _player: CloudPlayer

@onready var hp_fill: ColorRect = $MarginContainer/TopBar/Bars/HPTrack/HPFill
@onready var energy_fill: ColorRect = $MarginContainer/TopBar/Bars/EnergyTrack/EnergyFill
@onready var glide_fill: ColorRect = $MarginContainer/TopBar/Bars/GlideTrack/GlideFill
@onready var power_swatch: ColorRect = $MarginContainer/TopBar/PowerBadge/PowerSwatch
@onready var power_label: Label = $MarginContainer/TopBar/PowerBadge/PowerLabel
@onready var state_label: Label = $MarginContainer/TopBar/StateLabel
@onready var heart_row: HBoxContainer = $MarginContainer/TopBar/HeartRow
@onready var pause_overlay: ColorRect = $PauseOverlay
@onready var gameover_overlay: ColorRect = $GameOverOverlay
@onready var gameover_restart_btn: Button = $GameOverOverlay/CenterBox/VBox/RestartButton
@onready var resume_btn: Button = $PauseOverlay/CenterBox/VBox/ResumeButton
@onready var reset_btn: Button = $PauseOverlay/CenterBox/VBox/ResetButton
@onready var hero_cloud_btn: Button = $PauseOverlay/CenterBox/VBox/HeroRow/CloudBtn
@onready var hero_hat_btn: Button = $PauseOverlay/CenterBox/VBox/HeroRow/HatBtn
@onready var hero_star_btn: Button = $PauseOverlay/CenterBox/VBox/HeroRow/StarBtn


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	pause_overlay.visible = false
	gameover_overlay.visible = false

	GameEvents.player_spawned.connect(_on_player_spawned)
	GameEvents.player_health_changed.connect(_on_health_changed)
	GameEvents.player_energy_changed.connect(_on_energy_changed)
	GameEvents.player_state_changed.connect(_on_state_changed)
	GameEvents.player_hearts_changed.connect(_on_hearts_changed)
	GameEvents.game_over_triggered.connect(_on_game_over)
	GameEvents.power_selected.connect(_on_power_selected)
	GameEvents.pause_toggled.connect(_on_pause_toggled)

	resume_btn.pressed.connect(func() -> void: GameManager.toggle_pause())
	reset_btn.pressed.connect(func() -> void: GameManager.reset_current_scene())
	gameover_restart_btn.pressed.connect(func() -> void: GameManager.restart_full_game())
	_on_hearts_changed(GameManager.hearts, GameManager.max_hearts)
	hero_cloud_btn.pressed.connect(func() -> void: GameManager.set_hero_type(&"cloud"))
	hero_hat_btn.pressed.connect(func() -> void: GameManager.set_hero_type(&"wizard_hat"))
	hero_star_btn.pressed.connect(func() -> void: GameManager.set_hero_type(&"star"))

	_refresh_power_badge(PowerManager.active_power_id)
	var existing_player := get_tree().get_first_node_in_group(&"player")
	if existing_player != null:
		_on_player_spawned(existing_player)


func _process(_delta: float) -> void:
	if _player != null and _player.config != null:
		var ratio := clampf(_player.glide_fuel / maxf(0.01, _player.config.glide_max_duration), 0.0, 1.0)
		glide_fill.size.x = 66.0 * ratio


func _on_player_spawned(player: Node2D) -> void:
	if player is CloudPlayer:
		_player = player
		_on_health_changed(_player.health_component.current_health, _player.health_component.max_health)
		_on_energy_changed(_player.energy_component.current_energy, _player.energy_component.max_energy)


func _on_health_changed(current: int, maximum: int) -> void:
	var ratio := clampf(float(current) / float(max(1, maximum)), 0.0, 1.0)
	hp_fill.size.x = 76.0 * ratio


func _on_energy_changed(current: float, maximum: float) -> void:
	var ratio := clampf(current / maxf(1.0, maximum), 0.0, 1.0)
	energy_fill.size.x = 76.0 * ratio


func _on_state_changed(state_name: StringName) -> void:
	state_label.text = "État: %s" % String(state_name)


func _on_power_selected(power_id: StringName) -> void:
	_refresh_power_badge(power_id)


func _refresh_power_badge(power_id: StringName) -> void:
	var data: PowerData = PowerManager.powers.get(power_id, PowerManager.get_active_power())
	power_swatch.color = data.element_color
	power_label.text = data.display_name


func _on_pause_toggled(paused: bool) -> void:
	if gameover_overlay.visible:
		return
	pause_overlay.visible = paused
	if paused:
		resume_btn.grab_focus()


func _on_hearts_changed(current: int, _maximum: int) -> void:
	for i in heart_row.get_child_count():
		var heart := heart_row.get_child(i) as ColorRect
		if heart != null:
			heart.color = Color("#ff2e55") if i < current else Color("#12131c")


func _on_game_over() -> void:
	pause_overlay.visible = false
	gameover_overlay.visible = true
	gameover_restart_btn.grab_focus()
