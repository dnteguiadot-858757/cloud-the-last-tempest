class_name DodgeState
extends PlayerState
## État d'esquive rapide (Dash) avec traînée fantôme et maintien d'altitude.

var _timer: float = 0.0
var _ghost_timer: float = 0.0
var _dash_dir: float = 1.0


func enter(_msg: Dictionary = {}) -> void:
	_timer = player.config.dodge_duration
	_ghost_timer = 0.0
	var input_dir := player.get_move_input()
	_dash_dir = signf(input_dir) if absf(input_dir) > 0.1 else float(player.facing_dir)
	player.facing_dir = int(_dash_dir)

	player.consume_dodge()
	player.velocity = Vector2(_dash_dir * player.config.dodge_speed, 0.0)
	player.play_anim(&"dodge")
	player.set_aura_pulse(0.95)
	player.apply_squash_stretch(Vector2(1.28, 0.74))
	player.spawn_vapor_burst(6)
	AudioManager.play_sfx(&"dodge")


func exit() -> void:
	player.velocity.x *= 0.62
	player.set_aura_pulse(0.20)


func physics_update(delta: float) -> void:
	_timer -= delta
	_ghost_timer -= delta

	player.velocity = Vector2(_dash_dir * player.config.dodge_speed, 0.0)
	player.move_and_slide()

	if _ghost_timer <= 0.0:
		player.spawn_afterimage()
		_ghost_timer = 0.04

	if _timer <= 0.0:
		if player.is_on_floor():
			var dir := player.get_move_input()
			state_machine.transition_to(&"Move" if absf(dir) > 0.05 else &"Idle")
		else:
			state_machine.transition_to(&"Fall")
