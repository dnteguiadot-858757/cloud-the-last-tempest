extends Node
## Gestionnaire de sauvegarde JSON (Autoload: SaveManager).
## Prépare la persistance de la progression (mondes, pouvoirs, statistiques).

const SAVE_PATH := "user://cloud_save_slot_0.json"


func save_game(extra_data: Dictionary = {}) -> bool:
	var payload := {
		"version": 1,
		"world_id": String(GameManager.current_world_id),
		"active_power": String(PowerManager.active_power_id),
		"unlocked_powers": _dict_keys_to_strings(PowerManager.unlocked_powers),
		"power_levels": _dict_to_string_keys(PowerManager.power_levels),
		"extra": extra_data,
	}

	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file == null:
		push_warning("SaveManager: impossible d'ouvrir %s en écriture." % SAVE_PATH)
		return false
	file.store_string(JSON.stringify(payload, "\t"))
	return true


func load_game() -> Dictionary:
	if not FileAccess.file_exists(SAVE_PATH):
		return {}
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		return {}
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		return {}

	var data: Dictionary = parsed
	if data.has("world_id"):
		GameManager.current_world_id = StringName(data["world_id"])
	if data.has("unlocked_powers") and data["unlocked_powers"] is Array:
		for pid in data["unlocked_powers"]:
			PowerManager.unlocked_powers[StringName(pid)] = true
	if data.has("power_levels") and data["power_levels"] is Dictionary:
		for k in data["power_levels"].keys():
			PowerManager.power_levels[StringName(k)] = int(data["power_levels"][k])
	if data.has("active_power"):
		PowerManager.select_power(StringName(data["active_power"]))
	return data


func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)


func _dict_keys_to_strings(dict: Dictionary) -> Array[String]:
	var result: Array[String] = []
	for k in dict.keys():
		if dict[k]:
			result.append(String(k))
	return result


func _dict_to_string_keys(dict: Dictionary) -> Dictionary:
	var result: Dictionary = {}
	for k in dict.keys():
		result[String(k)] = dict[k]
	return result
