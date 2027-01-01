class_name TaskProgressRing
extends Control
## Lightweight native circular progress ring drawn by Godot; no raster/SVG dependency.

@export_range(0.0, 1.0, 0.01) var progress: float = 0.0:
	set(value):
		progress = clampf(value, 0.0, 1.0)
		queue_redraw()
@export var ring_color: Color = UITokens.BRASS_BRIGHT
@export var track_color: Color = UITokens.BRASS_MUTED
@export_range(1.0, 8.0, 0.5) var ring_width: float = 3.0

func _ready() -> void:
	custom_minimum_size = Vector2(34, 34)
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func _draw() -> void:
	var center: Vector2 = size * 0.5
	var radius: float = maxf(2.0, minf(size.x, size.y) * 0.5 - ring_width * 0.65)
	draw_arc(center, radius, 0.0, TAU, 48, track_color, ring_width, true)
	if progress > 0.0:
		var end_angle: float = -PI * 0.5 + TAU * progress
		draw_arc(center, radius, -PI * 0.5, end_angle, maxi(2, int(48.0 * progress)), ring_color, ring_width, true)
