class_name WindCurrent
extends Area2D
## Courant d'air ascendant interactif permettant au Nuage de reprendre de l'altitude en planant.

@export var lift_force: float = 195.0
@export var zone_size: Vector2 = Vector2(44.0, 140.0)

@onready var collision_shape: CollisionShape2D = $CollisionShape2D
@onready var particles: GPUParticles2D = $WindParticles
@onready var visual_rect: ColorRect = $VisualTint


func _ready() -> void:
	collision_layer = 16 # Layer 5: Interactive
	collision_mask = 2   # Layer 2: Player

	var rect_shape := RectangleShape2D.new()
	rect_shape.size = zone_size
	collision_shape.shape = rect_shape

	visual_rect.size = zone_size
	visual_rect.position = -zone_size * 0.5
	visual_rect.color = Color(0.62, 0.97, 0.84, 0.10)

	_configure_particles()
	body_entered.connect(_on_body_entered)
	body_exited.connect(_on_body_exited)


func _configure_particles() -> void:
	particles.texture = PixelArtFactory.create_soft_pixel_texture(2, Color("#b8fff0"))
	particles.amount = 22
	particles.lifetime = 0.9
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(zone_size.x * 0.42, zone_size.y * 0.45, 0.0)
	mat.direction = Vector3(0.0, -1.0, 0.0)
	mat.spread = 8.0
	mat.initial_velocity_min = 75.0
	mat.initial_velocity_max = 125.0
	mat.gravity = Vector3.ZERO
	particles.process_material = mat
	particles.emitting = true


func _on_body_entered(body: Node2D) -> void:
	if body is CloudPlayer:
		body.enter_updraft(lift_force)


func _on_body_exited(body: Node2D) -> void:
	if body is CloudPlayer:
		body.exit_updraft()
