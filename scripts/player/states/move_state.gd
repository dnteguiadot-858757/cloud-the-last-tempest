class_name MoveState
extends PlayerState
## État de déplacement horizontal au sol avec animation d'accélération initiale.

var _accel_timer: float = 0.0


func enter(msg: Dictionary = {}) -> void:
	player.set_aura_pulse(0.25)
	if msg.get("just_started", false):
		_accel_timer = 0.14
		player.play_anim(&"accelerate")
	else:
		_accel_timer = 0.0
		player.play_anim(&"move")


func physics_update(delta: float) -> void:
	var dir := player.get_move_input()
	player.apply_horizontal_movement(dir, delta, true)
	player.apply_gravity(delta)
	player.move_and_slide()

	if _accel_timer > 0.0:
		_accel_timer -= delta
		if _accel_timer <= 0.0 and absf(dir) > 0.05:
			player.play_anim(&"move")

	if not player.is_on_floor():
		state_machine.transition_to(&"Fall")
		return

	if player.consume_jump_buffer() or Input.is_action_just_pressed(&"jump"):
		state_machine.transition_to(&"Jump", {"is_double": false})
		return

	if player.can_dodge() and Input.is_action_just_pressed(&"dodge"):
		state_machine.transition_to(&"Dodge")
		return

	if absf(dir) <= 0.05 and absf(player.velocity.x) < 8.0:
		state_machine.transition_to(&"Idle")
