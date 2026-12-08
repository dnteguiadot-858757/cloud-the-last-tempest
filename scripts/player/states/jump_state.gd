class_name JumpState
extends PlayerState
## État d'ascension (saut initial ou double saut avec hauteur variable).


func enter(msg: Dictionary = {}) -> void:
	var is_double: bool = msg.get("is_double", false)
	player.coyote_timer = 0.0
	player.jump_buffer_timer = 0.0
	player.set_aura_pulse(0.45)

	if is_double:
		player.can_double_jump = false
		player.velocity.y = player.config.double_jump_velocity
		player.play_anim(&"double_jump")
		player.apply_squash_stretch(Vector2(1.18, 0.84))
		player.spawn_vapor_burst(8)
		AudioManager.play_sfx(&"double_jump")
	else:
		player.velocity.y = player.config.jump_velocity
		player.play_anim(&"jump")
		player.apply_squash_stretch(Vector2(0.82, 1.22))
		player.spawn_vapor_burst(5)
		AudioManager.play_sfx(&"jump")


func physics_update(delta: float) -> void:
	var dir := player.get_move_input()
	player.apply_horizontal_movement(dir, delta, false)

	# Hauteur de saut variable si le joueur relâche tôt le bouton de saut
	if Input.is_action_just_released(&"jump") and player.velocity.y < 0.0:
		player.velocity.y *= player.config.jump_cut_multiplier

	player.apply_gravity(delta)
	player.move_and_slide()

	if player.can_dodge() and Input.is_action_just_pressed(&"dodge"):
		state_machine.transition_to(&"Dodge")
		return

	if Input.is_action_just_pressed(&"jump") and player.can_double_jump:
		state_machine.transition_to(&"Jump", {"is_double": true})
		return

	if player.is_on_floor() and player.velocity.y >= 0.0:
		player.on_landed()
		state_machine.transition_to(&"Move" if absf(dir) > 0.05 else &"Idle")
		return

	if player.velocity.y >= 0.0:
		state_machine.transition_to(&"Fall")
