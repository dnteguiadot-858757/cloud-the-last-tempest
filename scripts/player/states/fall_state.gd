class_name FallState
extends PlayerState
## État de chute contrôlée avec Coyote Time, Jump Buffer, Double Saut et transition Vol Plané.


func enter(_msg: Dictionary = {}) -> void:
	player.play_anim(&"fall")
	player.set_aura_pulse(0.20)


func physics_update(delta: float) -> void:
	var dir := player.get_move_input()
	player.apply_horizontal_movement(dir, delta, false)
	player.apply_gravity(delta)
	player.move_and_slide()

	if player.can_dodge() and Input.is_action_just_pressed(&"dodge"):
		state_machine.transition_to(&"Dodge")
		return

	# Coyote time pour saut tardif au bord d'une plateforme, sinon double saut
	if Input.is_action_just_pressed(&"jump"):
		if player.coyote_timer > 0.0:
			state_machine.transition_to(&"Jump", {"is_double": false})
			return
		elif player.can_double_jump:
			state_machine.transition_to(&"Jump", {"is_double": true})
			return
		else:
			player.jump_buffer_timer = player.config.jump_buffer_time

	# Maintenir Saut (ou Haut en l'air) déclenche le vol plané si la jauge le permet
	if Input.is_action_pressed(&"jump") and player.velocity.y > 24.0 and player.glide_fuel > 0.05:
		state_machine.transition_to(&"Glide")
		return

	if player.is_on_floor():
		player.on_landed()
		if player.consume_jump_buffer():
			state_machine.transition_to(&"Jump", {"is_double": false})
		else:
			state_machine.transition_to(&"Move" if absf(dir) > 0.05 else &"Idle")
