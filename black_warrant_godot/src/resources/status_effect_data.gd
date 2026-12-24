class_name StatusEffectData
extends Resource
## StatusEffectData — Modular grounded medieval combat status effects (Rule #209).

enum EffectKind { BLEED, STAGGER, FROSTBITE, RALLY }

@export var kind: EffectKind = EffectKind.STAGGER
@export var display_name: String = "Staggered"
@export_range(0.5, 30.0, 0.5) var duration_sec: float = 2.5
@export_range(0.0, 25.0, 0.5) var dps: float = 0.0
@export_range(0.2, 1.5, 0.05) var speed_mult: float = 0.70
@export var max_stacks: int = 3
