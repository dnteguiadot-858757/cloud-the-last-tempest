class_name EnergyComponent
extends Node
## Composant autonome d'énergie magique pour les pouvoirs élémentaires.

signal energy_changed(current: float, maximum: float)

@export var max_energy: float = 100.0
@export var regen_per_second: float = 8.0

var current_energy: float


func _ready() -> void:
	current_energy = max_energy
	energy_changed.emit(current_energy, max_energy)


func _process(delta: float) -> void:
	if current_energy < max_energy and regen_per_second > 0.0:
		current_energy = minf(max_energy, current_energy + regen_per_second * delta)
		energy_changed.emit(current_energy, max_energy)


func try_consume(amount: float) -> bool:
	if amount <= 0.0:
		return true
	if current_energy < amount:
		return false
	current_energy -= amount
	energy_changed.emit(current_energy, max_energy)
	return true


func restore(amount: float) -> void:
	current_energy = minf(max_energy, current_energy + maxf(0.0, amount))
	energy_changed.emit(current_energy, max_energy)
