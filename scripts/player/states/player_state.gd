class_name PlayerState
extends Node
## Classe de base pour tous les états de déplacement et d'action du Nuage.

var player: CloudPlayer
var state_machine: StateMachine


func enter(_msg: Dictionary = {}) -> void:
	pass


func exit() -> void:
	pass


func handle_input(_event: InputEvent) -> void:
	pass


func physics_update(_delta: float) -> void:
	pass
