extends Node
## Gestionnaire des pouvoirs élémentaires (Autoload: PowerManager).
## Gère le déblocage, la sélection et la progression des 5 éléments du cahier des charges.

## En phase prototype, permet de prévisualiser les transformations élémentaires du Nuage.
@export var prototype_preview_all: bool = true

var powers: Dictionary = {}
var ordered_ids: Array[StringName] = [
	&"none",
	&"electricity",
	&"rain",
	&"wind",
	&"ice",
	&"tempest",
]
var unlocked_powers: Dictionary = {&"none": true}
var power_levels: Dictionary = {}
var active_power_id: StringName = &"none"


func _ready() -> void:
	_register_default_powers()
	if prototype_preview_all:
		for pid in ordered_ids:
			unlocked_powers[pid] = true


func _register_default_powers() -> void:
	_add_power(&"none", "Vapeur Pure", "Forme originelle du petit nuage.", Color("#f7fbff"), Color("#c3d4ec"), 0.0, 0.0)
	_add_power(&"electricity", "Électricité", "Éclairs ciblés, décharge radiale et activation de mécanismes.", Color("#ffe86b"), Color("#56b4ff"), 18.0, 0.4)
	_add_power(&"rain", "Pluie", "Pluie magique faisant pousser la flore et révélant les secrets.", Color("#6bc5ff"), Color("#3b73b8"), 20.0, 0.6)
	_add_power(&"wind", "Vent", "Rafales directionnelles pour repousser et planer plus haut.", Color("#9ef7d4"), Color("#4fb39b"), 14.0, 0.35)
	_add_power(&"ice", "Glace", "Gèle les ennemis et crée des plateformes cristallines.", Color("#b8f3ff"), Color("#5ea9db"), 22.0, 0.55)
	_add_power(&"tempest", "Tempête", "Fusion élémentaire dévastatrice obtenue en fin d'aventure.", Color("#d48cff"), Color("#ffd36e"), 40.0, 1.2)


func _add_power(
	id: StringName,
	title: String,
	desc: String,
	primary: Color,
	secondary: Color,
	cost: float,
	cd: float
) -> void:
	var data := PowerData.new()
	data.id = id
	data.display_name = title
	data.description = desc
	data.element_color = primary
	data.secondary_color = secondary
	data.energy_cost = cost
	data.cooldown = cd
	powers[id] = data
	power_levels[id] = 1


func get_active_power() -> PowerData:
	return powers.get(active_power_id, powers[&"none"])


func is_unlocked(power_id: StringName) -> bool:
	return unlocked_powers.get(power_id, false)


func unlock_power(power_id: StringName) -> void:
	if not powers.has(power_id) or is_unlocked(power_id):
		return
	unlocked_powers[power_id] = true
	GameEvents.power_unlocked.emit(power_id)
	var data: PowerData = powers[power_id]
	GameEvents.notification_requested.emit("Nouveau pouvoir : %s" % data.display_name)


func select_power(power_id: StringName) -> bool:
	if not is_unlocked(power_id):
		return false
	if active_power_id == power_id:
		return false
	active_power_id = power_id
	GameEvents.power_selected.emit(power_id)
	return true


func cycle_power(step: int) -> void:
	var available: Array[StringName] = []
	for pid in ordered_ids:
		if is_unlocked(pid):
			available.append(pid)
	if available.size() <= 1:
		return
	var idx := available.find(active_power_id)
	var next_idx := wrapi(idx + step, 0, available.size())
	select_power(available[next_idx])


func upgrade_power(power_id: StringName) -> bool:
	if not powers.has(power_id) or not is_unlocked(power_id):
		return false
	var data: PowerData = powers[power_id]
	var current_lvl: int = power_levels.get(power_id, 1)
	if current_lvl >= data.max_level:
		return false
	power_levels[power_id] = current_lvl + 1
	GameEvents.power_upgraded.emit(power_id, current_lvl + 1)
	return true
