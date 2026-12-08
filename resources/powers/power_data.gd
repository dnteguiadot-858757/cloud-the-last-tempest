class_name PowerData
extends Resource
## Définition modulaire d'un pouvoir élémentaire du Nuage.

@export var id: StringName = &"none"
@export var display_name: String = "Aucun"
@export_multiline var description: String = ""
@export var element_color: Color = Color(0.97, 0.98, 1.0)
@export var secondary_color: Color = Color(0.76, 0.83, 0.93)
@export var energy_cost: float = 15.0
@export var cooldown: float = 0.45
@export var max_level: int = 3
