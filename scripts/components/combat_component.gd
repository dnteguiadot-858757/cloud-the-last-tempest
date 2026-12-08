class_name CombatComponent
extends Node
## Socle modulaire de combat (Phase 2 : attaques rapide/chargée et déclenchement des pouvoirs).
## Isolé du contrôleur de déplacement pour respecter l'architecture découplée.

signal attack_triggered(is_charged: bool)

@export var attack_cooldown: float = 0.25

var _cooldown_timer: float = 0.0


func _process(delta: float) -> void:
	if _cooldown_timer > 0.0:
		_cooldown_timer = maxf(0.0, _cooldown_timer - delta)


func can_attack() -> bool:
	return _cooldown_timer <= 0.0


func trigger_attack(is_charged: bool = false) -> bool:
	if not can_attack():
		return false
	_cooldown_timer = attack_cooldown
	attack_triggered.emit(is_charged)
	return true
