class_name HealthComponent
extends Node
## Composant autonome de gestion des points de vie (prêt pour Joueur, Ennemis, Boss).

signal health_changed(current: int, maximum: int)
signal damaged(amount: int)
signal died()

@export var max_health: int = 100
@export var invulnerability_duration: float = 0.6

var current_health: int
var _invuln_timer: float = 0.0


func _ready() -> void:
	current_health = max_health
	health_changed.emit(current_health, max_health)


func _process(delta: float) -> void:
	if _invuln_timer > 0.0:
		_invuln_timer = maxf(0.0, _invuln_timer - delta)


func take_damage(amount: int) -> bool:
	if amount <= 0 or current_health <= 0 or _invuln_timer > 0.0:
		return false
	current_health = maxi(0, current_health - amount)
	_invuln_timer = invulnerability_duration
	damaged.emit(amount)
	health_changed.emit(current_health, max_health)
	if current_health == 0:
		died.emit()
	return true


func heal(amount: int) -> void:
	if amount <= 0 or current_health <= 0:
		return
	current_health = mini(max_health, current_health + amount)
	health_changed.emit(current_health, max_health)
