class_name StateMachine
extends Node
## Machine à états finie (FSM) générique pour les entités du jeu (Joueur, Ennemis, Boss).

@export var initial_state: PlayerState

var current_state: PlayerState
var _states: Dictionary = {}


func initialize(owner_node: CloudPlayer) -> void:
	for child in get_children():
		if child is PlayerState:
			var st: PlayerState = child
			st.player = owner_node
			st.state_machine = self
			_states[StringName(st.name)] = st

	if initial_state != null:
		transition_to(StringName(initial_state.name))
	elif _states.has(&"Idle"):
		transition_to(&"Idle")
	elif not _states.is_empty():
		transition_to(_states.keys()[0])


func process_input(event: InputEvent) -> void:
	if current_state != null:
		current_state.handle_input(event)


func process_physics(delta: float) -> void:
	if current_state != null:
		current_state.physics_update(delta)


func transition_to(target_state_name: StringName, msg: Dictionary = {}) -> void:
	if not _states.has(target_state_name):
		push_warning("StateMachine: état introuvable '%s'" % target_state_name)
		return
	if current_state != null:
		current_state.exit()
	current_state = _states[target_state_name]
	current_state.enter(msg)
	GameEvents.player_state_changed.emit(target_state_name)
