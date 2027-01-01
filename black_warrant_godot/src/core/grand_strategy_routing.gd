class_name GrandStrategyRouting
extends RefCounted
## GrandStrategyRouting — A* route pathfinding and distance cache helpers for GrandStrategyEngine.

const KM_PER_MAP_PIXEL: float = 0.0663

static func find_route(
	from_id: String,
	to_id: String,
	settlements_by_id: Dictionary,
	routes: Array,
	edge_km_cache: Dictionary
) -> Array[String]:
	var result: Array[String] = []
	if from_id.is_empty() or to_id.is_empty():
		return result
	if not settlements_by_id.has(from_id) or not settlements_by_id.has(to_id):
		return result
	if from_id == to_id:
		result.append(from_id)
		return result

	var graph_info: Dictionary = build_adjacency_graph(settlements_by_id, routes, edge_km_cache)
	var adj: Dictionary = graph_info.get("adj", {}) as Dictionary
	var min_km_per_px: float = float(graph_info.get("min_km_per_px", 0.03))

	var path: Array[String] = run_astar(from_id, to_id, settlements_by_id, adj, min_km_per_px)
	if not path.is_empty():
		return path

	# Fallback bridge if settlement graphs are in separate components
	link_nearest_bridge(from_id, to_id, settlements_by_id, adj, edge_km_cache)
	path = run_astar(from_id, to_id, settlements_by_id, adj, min_km_per_px)
	if not path.is_empty():
		return path

	result.append(from_id)
	result.append(to_id)
	return result

static func compute_route_distance_km(
	path: Array[String],
	settlements_by_id: Dictionary,
	edge_km_cache: Dictionary
) -> int:
	if path.size() < 2:
		return 0
	var total_km: float = 0.0
	for i: int in range(path.size() - 1):
		var a_id: String = path[i]
		var b_id: String = path[i + 1]
		var key: String = edge_key(a_id, b_id)
		if edge_km_cache.has(key):
			total_km += float(edge_km_cache[key])
		elif settlements_by_id.has(a_id) and settlements_by_id.has(b_id):
			var a_rec: Dictionary = settlements_by_id[a_id] as Dictionary
			var b_rec: Dictionary = settlements_by_id[b_id] as Dictionary
			total_km += estimate_pair_km(a_rec, b_rec)
		else:
			total_km += 40.0
	return maxi(1, roundi(total_km))

static func build_adjacency_graph(
	settlements_by_id: Dictionary,
	routes: Array,
	edge_km_cache: Dictionary
) -> Dictionary:
	var adj: Dictionary = {}
	edge_km_cache.clear()
	for sid_var: Variant in settlements_by_id.keys():
		adj[str(sid_var)] = []

	var min_ratio: float = KM_PER_MAP_PIXEL
	for r_var: Variant in routes:
		if typeof(r_var) != TYPE_DICTIONARY:
			continue
		var r: Dictionary = r_var as Dictionary
		var a_id: String = str(r.get("from", ""))
		var b_id: String = str(r.get("to", ""))
		if a_id.is_empty() or b_id.is_empty() or a_id == b_id:
			continue
		if not settlements_by_id.has(a_id) or not settlements_by_id.has(b_id):
			continue
		var a_rec: Dictionary = settlements_by_id[a_id] as Dictionary
		var b_rec: Dictionary = settlements_by_id[b_id] as Dictionary
		var km: float = float(r.get("km", 0.0))
		if km <= 0.0:
			km = estimate_pair_km(a_rec, b_rec)
		var px_dist: float = pixel_distance(a_rec, b_rec)
		if px_dist > 1.0:
			var ratio: float = km / px_dist
			if ratio > 0.005 and ratio < min_ratio:
				min_ratio = ratio
		add_undirected_edge(adj, a_id, b_id, km, edge_km_cache)

	for sid_var: Variant in settlements_by_id.keys():
		var sid: String = str(sid_var)
		var edges: Array = adj.get(sid, []) as Array
		if edges.is_empty():
			var nearest_id: String = find_nearest_settlement(sid, settlements_by_id)
			if not nearest_id.is_empty():
				var a_rec: Dictionary = settlements_by_id[sid] as Dictionary
				var b_rec: Dictionary = settlements_by_id[nearest_id] as Dictionary
				add_undirected_edge(adj, sid, nearest_id, estimate_pair_km(a_rec, b_rec), edge_km_cache)

	return {
		"adj": adj,
		"min_km_per_px": clampf(min_ratio * 0.95, 0.005, KM_PER_MAP_PIXEL)
	}

static func run_astar(
	from_id: String,
	to_id: String,
	settlements_by_id: Dictionary,
	adj: Dictionary,
	min_km_per_px: float
) -> Array[String]:
	var open_set: Array[String] = [from_id]
	var in_open: Dictionary = { from_id: true }
	var closed: Dictionary = {}
	var came_from: Dictionary = {}
	var g_score: Dictionary = { from_id: 0.0 }
	var goal_rec: Dictionary = settlements_by_id[to_id] as Dictionary
	var start_rec: Dictionary = settlements_by_id[from_id] as Dictionary
	var f_score: Dictionary = { from_id: pixel_distance(start_rec, goal_rec) * min_km_per_px }

	while not open_set.is_empty():
		var best_idx: int = 0
		var current: String = open_set[0]
		var best_f: float = float(f_score.get(current, INF))
		for i: int in range(1, open_set.size()):
			var candidate: String = open_set[i]
			var cand_f: float = float(f_score.get(candidate, INF))
			if cand_f < best_f:
				best_f = cand_f
				current = candidate
				best_idx = i

		if current == to_id:
			return reconstruct_path(came_from, current)

		open_set.remove_at(best_idx)
		in_open.erase(current)
		closed[current] = true

		var current_g: float = float(g_score.get(current, INF))
		var neighbors: Array = adj.get(current, []) as Array
		for edge_var: Variant in neighbors:
			var edge: Dictionary = edge_var as Dictionary
			var nxt: String = str(edge.get("to", ""))
			if nxt.is_empty() or closed.has(nxt):
				continue
			var step_km: float = float(edge.get("km", 40.0))
			var tentative_g: float = current_g + step_km
			if tentative_g < float(g_score.get(nxt, INF)):
				came_from[nxt] = current
				g_score[nxt] = tentative_g
				var nxt_rec: Dictionary = settlements_by_id[nxt] as Dictionary
				var h_km: float = pixel_distance(nxt_rec, goal_rec) * min_km_per_px
				f_score[nxt] = tentative_g + h_km
				if not in_open.has(nxt):
					open_set.append(nxt)
					in_open[nxt] = true

	var empty_path: Array[String] = []
	return empty_path

static func reconstruct_path(came_from: Dictionary, current: String) -> Array[String]:
	var rev: Array[String] = [current]
	var cursor: String = current
	while came_from.has(cursor):
		cursor = str(came_from[cursor])
		rev.append(cursor)
	rev.reverse()
	return rev

static func add_undirected_edge(
	adj: Dictionary,
	a_id: String,
	b_id: String,
	km: float,
	edge_km_cache: Dictionary
) -> void:
	var clamped_km: float = maxf(5.0, km)
	var key: String = edge_key(a_id, b_id)
	if not edge_km_cache.has(key) or clamped_km < float(edge_km_cache[key]):
		edge_km_cache[key] = clamped_km
	upsert_neighbor(adj[a_id] as Array, b_id, clamped_km)
	upsert_neighbor(adj[b_id] as Array, a_id, clamped_km)

static func upsert_neighbor(neighbors: Array, target_id: String, km: float) -> void:
	for item_var: Variant in neighbors:
		var item: Dictionary = item_var as Dictionary
		if str(item.get("to", "")) == target_id:
			if km < float(item.get("km", INF)):
				item["km"] = km
			return
	neighbors.append({ "to": target_id, "km": km })

static func find_nearest_settlement(from_id: String, settlements_by_id: Dictionary) -> String:
	var origin: Dictionary = settlements_by_id[from_id] as Dictionary
	var best_id: String = ""
	var best_dist: float = INF
	for sid_var: Variant in settlements_by_id.keys():
		var sid: String = str(sid_var)
		if sid == from_id:
			continue
		var other: Dictionary = settlements_by_id[sid] as Dictionary
		var d: float = pixel_distance(origin, other)
		if d < best_dist:
			best_dist = d
			best_id = sid
	return best_id

static func link_nearest_bridge(
	from_id: String,
	to_id: String,
	settlements_by_id: Dictionary,
	adj: Dictionary,
	edge_km_cache: Dictionary
) -> void:
	var a_rec: Dictionary = settlements_by_id[from_id] as Dictionary
	var b_rec: Dictionary = settlements_by_id[to_id] as Dictionary
	add_undirected_edge(adj, from_id, to_id, estimate_pair_km(a_rec, b_rec), edge_km_cache)

static func pixel_distance(a_rec: Dictionary, b_rec: Dictionary) -> float:
	var ax: float = float(a_rec.get("x", 0.0))
	var ay: float = float(a_rec.get("y", 0.0))
	var bx: float = float(b_rec.get("x", 0.0))
	var by: float = float(b_rec.get("y", 0.0))
	return Vector2(ax, ay).distance_to(Vector2(bx, by))

static func estimate_pair_km(a_rec: Dictionary, b_rec: Dictionary) -> float:
	return maxf(15.0, pixel_distance(a_rec, b_rec) * KM_PER_MAP_PIXEL)

static func edge_key(a_id: String, b_id: String) -> String:
	return "%s|%s" % [a_id, b_id] if a_id < b_id else "%s|%s" % [b_id, a_id]
