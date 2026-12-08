class_name PlayerMovementConfig
extends Resource
## Paramètres de déplacement du Nuage (calibrés pour une maniabilité précise type Celeste / Ori).

@export_group("Horizontal")
@export var max_speed: float = 155.0
@export var ground_acceleration: float = 1380.0
@export var ground_deceleration: float = 1650.0
@export var air_acceleration: float = 960.0
@export var air_deceleration: float = 680.0

@export_group("Vertical & Sauts")
@export var jump_velocity: float = -278.0
@export var double_jump_velocity: float = -246.0
@export var jump_cut_multiplier: float = 0.45
@export var gravity_rise: float = 820.0
@export var gravity_fall: float = 1120.0
@export var max_fall_speed: float = 310.0
@export var coyote_time: float = 0.11
@export var jump_buffer_time: float = 0.12

@export_group("Vol Plané (Glide)")
@export var glide_max_fall_speed: float = 44.0
@export var glide_gravity: float = 240.0
@export var glide_max_duration: float = 2.6

@export_group("Esquive (Dodge)")
@export var dodge_speed: float = 295.0
@export var dodge_duration: float = 0.16
@export var dodge_cooldown: float = 0.42
