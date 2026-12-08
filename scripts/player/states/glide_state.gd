class_name GlideState
extends PlayerState
## État de vol plané du Nuage : chute douce, contrôle aérien souple et interaction avec les courants d'air.


func enter(_msg: Dictionary = {}) -> void:
	player.play_anim(&"glide")
	player.set_aura_pulse(0.75)
	player.apply_squash_stretch(Vector2(1.24, 0.78))


func exit() -> void:
	player.set_aura_pulse(0.20)


func physics_update(delta: float) -> void:
	var dir := player.get_move_input()
	player.apply_horizontal_movement(dir, delta, false)

	if player.updraft_force > 0.0:
		# Les courants ascendants soulèvent le nuage sans consommer de jauge de vol
		player.velocity.y = move_toward(player.velocity.y, -player.updraft_force, 520.0 * delta)
		player.glide_fuel = minf(player.config.glide_max_duration, player.glide_fuel + delta * 1.5)
	else:
		player.velocity.y = minf(
			player.config.glide_max_fall_speed,
			player.velocity.y + player.config.glide_gravity * delta
		)
		player.glide_fuel = maxf(0.0, player.glide_fuel - delta)

	player.move_and_slide()

	if player.can_dodge() and Input.is_action_just_pressed(&"dodge"):
		state_machine.transition_to(&"Dodge")
		return

	if Input.is_action_just_pressed(&"jump") and player.can_double_jump:
		state_machine.transition_to(&"Jump", {"is_double": true})
		return

	if player.is_on_floor():
		player.on_landed()
		state_machine.transition_to(&"Move" if absf(dir) > 0.05 else &"Idle")
		return

	if not Input.is_action_pressed(&"jump") or player.glide_fuel <= 0.0:
		state_machine.transition_to(&"Fall")
