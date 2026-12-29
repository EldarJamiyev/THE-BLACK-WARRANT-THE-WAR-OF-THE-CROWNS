class_name ScenePreloader
extends Node
## ScenePreloader — Asynchronous Background Preloader & 0.25s Crossfade Transition Helper.
## Uses ResourceLoader.load_threaded_request() to pre-warm Keep3D, Battle3D, Duel3D, and Siege3D
## scripts/scenes on background worker threads so mode switches feel instantaneous with zero stutter.

const DEFAULT_PRELOAD_TARGETS: Dictionary = {
	"keep_3d": "res://scripts/keep_3d.gd",
	"battle_3d": "res://scripts/battle_3d.gd",
	"duel_3d": "res://scripts/duel_3d.gd",
	"siege_3d": "res://src/battle/siege_3d.gd"
}

const DEFAULT_FADE_SEC: float = 0.25

var _requested_paths: Dictionary = {}
var _loaded_resources: Dictionary = {}
var _transition_busy: bool = false


func request_preload_all() -> void:
	for key: String in DEFAULT_PRELOAD_TARGETS.keys():
		request_preload(key, str(DEFAULT_PRELOAD_TARGETS[key]))


func request_preload(key: String, res_path: String) -> Error:
	if res_path.is_empty() or not ResourceLoader.exists(res_path):
		return ERR_FILE_NOT_FOUND
	if _loaded_resources.has(key):
		return OK
	_requested_paths[key] = res_path
	return ResourceLoader.load_threaded_request(res_path, "", true)


func get_preload_progress(key: String) -> float:
	if _loaded_resources.has(key):
		return 1.0
	if not _requested_paths.has(key):
		return 0.0
	var res_path: String = str(_requested_paths[key])
	var prog: Array = []
	var st: ResourceLoader.ThreadLoadStatus = ResourceLoader.load_threaded_get_status(res_path, prog)
	if st == ResourceLoader.THREAD_LOAD_LOADED:
		return 1.0
	if st == ResourceLoader.THREAD_LOAD_IN_PROGRESS and not prog.is_empty():
		return clampf(float(prog[0]), 0.0, 0.99)
	return 0.0


func is_preloaded(key: String) -> bool:
	if _loaded_resources.has(key):
		return true
	if not _requested_paths.has(key):
		return false
	var res_path: String = str(_requested_paths[key])
	return ResourceLoader.load_threaded_get_status(res_path) == ResourceLoader.THREAD_LOAD_LOADED


func get_loaded_resource(key: String) -> Resource:
	if _loaded_resources.has(key):
		return _loaded_resources[key] as Resource
	var res_path: String = str(_requested_paths.get(key, DEFAULT_PRELOAD_TARGETS.get(key, "")))
	if res_path.is_empty() or not ResourceLoader.exists(res_path):
		return null
	var st: ResourceLoader.ThreadLoadStatus = ResourceLoader.load_threaded_get_status(res_path)
	var loaded: Resource = null
	if st == ResourceLoader.THREAD_LOAD_LOADED or st == ResourceLoader.THREAD_LOAD_IN_PROGRESS:
		loaded = ResourceLoader.load_threaded_get(res_path)
	if loaded == null:
		loaded = ResourceLoader.load(res_path)
	if loaded != null:
		_loaded_resources[key] = loaded
	return loaded


func clear_cache() -> void:
	_requested_paths.clear()
	_loaded_resources.clear()


func run_crossfade_transition(parent: Node, on_midpoint: Callable, fade_sec: float = DEFAULT_FADE_SEC) -> void:
	## Smooth 0.25s obsidian crossfade veil covering scene swaps with zero orphan nodes.
	if parent == null or not is_instance_valid(parent):
		if on_midpoint.is_valid():
			on_midpoint.call()
		return
	if DisplayServer.get_name() == "headless":
		if on_midpoint.is_valid():
			on_midpoint.call()
		return
	if _transition_busy:
		if on_midpoint.is_valid():
			on_midpoint.call()
		return
	_transition_busy = true

	var layer: CanvasLayer = CanvasLayer.new()
	layer.name = "SceneCrossfadeVeil"
	layer.layer = 110
	var veil: ColorRect = ColorRect.new()
	veil.color = Color(0.05, 0.04, 0.04, 0.0)
	veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(veil)
	parent.add_child(layer)

	var half_t: float = maxf(0.05, fade_sec * 0.5)
	var tw: Tween = parent.create_tween()
	tw.tween_property(veil, "color:a", 1.0, half_t).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_callback(func() -> void:
		if on_midpoint.is_valid():
			on_midpoint.call()
	)
	tw.tween_property(veil, "color:a", 0.0, half_t).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tw.tween_callback(func() -> void:
		_transition_busy = false
		if is_instance_valid(layer):
			layer.queue_free()
	)
