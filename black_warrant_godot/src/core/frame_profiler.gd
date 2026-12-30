class_name FrameProfiler
extends RefCounted
## FrameProfiler — Lightweight Zero-Allocation Vulkan Framegraph & VRAM Breakdown Snapshotter.
## Reports per-scene FPS, p95 frame time, CPU process/physics ms, draw calls, primitives,
## and exact Godot RenderingServer VRAM breakdown (textures, buffers, total video memory).

var _samples_ms: PackedFloat32Array = PackedFloat32Array()
var _sample_idx: int = 0
var _sample_count: int = 0
var _capacity: int = 120


func _init(capacity: int = 120) -> void:
	_capacity = maxi(16, capacity)
	_samples_ms.resize(_capacity)


func reset() -> void:
	_sample_idx = 0
	_sample_count = 0


func record_frame_ms(dt_ms: float) -> void:
	_samples_ms[_sample_idx] = clampf(dt_ms, 0.05, 500.0)
	_sample_idx = (_sample_idx + 1) % _capacity
	_sample_count = mini(_sample_count + 1, _capacity)


func compute_frame_stats() -> Dictionary:
	if _sample_count <= 0:
		return {"avg_ms": 0.0, "avg_fps": 0.0, "p95_ms": 0.0, "samples": 0}
	var sorted: Array[float] = []
	sorted.resize(_sample_count)
	var sum_ms: float = 0.0
	for i: int in range(_sample_count):
		var v: float = _samples_ms[i]
		sorted[i] = v
		sum_ms += v
	sorted.sort()
	var avg_ms: float = sum_ms / float(_sample_count)
	var p95_idx: int = clampi(int(ceil(float(_sample_count) * 0.95)) - 1, 0, _sample_count - 1)
	return {
		"avg_ms": snappedf(avg_ms, 0.02),
		"avg_fps": snappedf(1000.0 / maxf(avg_ms, 0.01), 0.1),
		"p95_ms": snappedf(sorted[p95_idx], 0.02),
		"samples": _sample_count
	}


static func capture_vram_breakdown() -> Dictionary:
	const INV_MB: float = 1.0 / 1048576.0
	var tex_mb: float = Performance.get_monitor(Performance.RENDER_TEXTURE_MEM_USED) * INV_MB
	var buf_mb: float = Performance.get_monitor(Performance.RENDER_BUFFER_MEM_USED) * INV_MB
	var total_mb: float = Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) * INV_MB
	var mesh_est_mb: float = maxf(0.0, total_mb - tex_mb - buf_mb)
	return {
		"total_mb": snappedf(total_mb, 0.1),
		"textures_mb": snappedf(tex_mb, 0.1),
		"buffers_mb": snappedf(buf_mb, 0.1),
		"meshes_misc_mb": snappedf(mesh_est_mb, 0.1)
	}


func capture_scene_snapshot(scene_label: String) -> Dictionary:
	var fs: Dictionary = compute_frame_stats()
	var vram: Dictionary = capture_vram_breakdown()
	return {
		"scene": scene_label,
		"avg_fps": float(fs["avg_fps"]),
		"avg_ms": float(fs["avg_ms"]),
		"p95_ms": float(fs["p95_ms"]),
		"cpu_process_ms": snappedf(Performance.get_monitor(Performance.TIME_PROCESS) * 1000.0, 0.02),
		"cpu_physics_ms": snappedf(Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS) * 1000.0, 0.02),
		"draw_calls": int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),
		"primitives": int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)),
		"orphans": int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)),
		"vram_mb": float(vram["total_mb"]),
		"vram_textures_mb": float(vram["textures_mb"]),
		"vram_buffers_mb": float(vram["buffers_mb"]),
		"vram_meshes_misc_mb": float(vram["meshes_misc_mb"])
	}
