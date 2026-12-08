class_name IdleState
extends PlayerState
## État d'attente au sol : flottement doux et clignement d'yeux.


func enter(_msg: Dictionary = {}) -> void:
	player.play_anim(&"idle")
	player.set_aura_pulse(0.15)


func physics_update(delta: float) -> void:
	player.apply_horizontal_movement(0.0, delta, true)
	player.apply_gravity(delta)
	player.move_and_slide()

	if not player.is_on_floor():
		state_machine.transition_to(&"Fall")
		return

	if player.consume_jump_buffer() or Input.is_action_just_pressed(&"jump"):
		state_machine.transition_to(&"Jump", {"is_double": false})
		return

	if player.can_dodge() and Input.is_action_just_pressed(&"dodge"):
		state_machine.transition_to(&"Dodge")
		return

	if absf(player.get_move_input()) > 0.05:
		state_machine.transition_to(&"Move", {"just_started": true})
