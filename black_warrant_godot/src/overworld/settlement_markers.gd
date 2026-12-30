class_name SettlementMarkers
extends Node
## SettlementMarkers — Zoom-tiered settlement nameplates (Capital > Keep > Town > Hamlet)
## with iterative 2D AABB repulsion, smooth altitude fade, and party count badges.

const TIER_CAPITAL: int = 3
const TIER_KEEP: int = 2
const TIER_TOWN: int = 1
const TIER_HAMLET: int = 0

var labels_layer: Control = null
var _settlement_labels: Dictionary = {}
var _party_badges: Dictionary = {}
var _inspector_occluder_rect: Rect2 = Rect2()
var _last_overlap_count: int = 0

func get_last_overlap_count() -> int:
	return _last_overlap_count

func set_inspector_occluder_rect(r: Rect2) -> void:
	_inspector_occluder_rect = r

func bind_labels_layer(ctrl: Control, settlements: Array) -> void:
	labels_layer = ctrl
	if labels_layer == null:
		return
	for existing_k: Variant in _settlement_labels.keys():
		var rec_old: Dictionary = _settlement_labels[existing_k] as Dictionary
		var p_old: Variant = rec_old.get("panel", null)
		if p_old is Control and is_instance_valid(p_old as Control):
			(p_old as Control).queue_free()
	_settlement_labels.clear()

	for s_var: Variant in settlements:
		if typeof(s_var) != TYPE_DICTIONARY:
			continue
		var s: Dictionary = s_var as Dictionary
		var sid: String = str(s.get("id", ""))
		var is_cap: bool = bool(s.get("isCapital", false))
		var is_dom: bool = bool(s.get("isDomainInterior", false)) or sid == "frostgate" or sid == "greybridge" or sid == "widows_notch"
		var tier: int = _classify_tier(s, sid, is_cap, is_dom)
		if tier == TIER_HAMLET and not is_dom:
			continue

		var pill := PanelContainer.new()
		pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(0.09, 0.07, 0.05, 0.88 if tier >= TIER_KEEP else 0.78)
		sb.border_color = Color(0.84, 0.68, 0.36, 0.90) if (sid == "blackthorne_keep" or tier == TIER_CAPITAL) else Color(0.56, 0.44, 0.24, 0.72)
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(3)
		sb.content_margin_left = 8 if tier >= TIER_KEEP else 6
		sb.content_margin_right = 8 if tier >= TIER_KEEP else 6
		sb.content_margin_top = 2
		sb.content_margin_bottom = 2
		pill.add_theme_stylebox_override("panel", sb)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 5)
		pill.add_child(row)
		if sid == "blackthorne_keep":
			var em := TextureRect.new()
			em.texture = UITokens.icon("garamov_crest")
			em.custom_minimum_size = Vector2(16, 18)
			em.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			em.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			row.add_child(em)
		var lbl := Label.new()
		lbl.text = str(s.get("name", sid))
		if sid == "blackthorne_keep" or tier == TIER_CAPITAL:
			UITokens.style_display_label(lbl, 12, UITokens.BRASS_BRIGHT if sid == "blackthorne_keep" else UITokens.IVORY)
		elif tier == TIER_KEEP:
			UITokens.style_ui_label(lbl, 11, UITokens.IVORY)
		else:
			UITokens.style_ui_label(lbl, 10, UITokens.IVORY)
		row.add_child(lbl)
		labels_layer.add_child(pill)
		_settlement_labels[sid] = {
			"panel": pill,
			"is_cap": is_cap or sid == "blackthorne_keep",
			"tier": tier,
			"priority": 100 if sid == "blackthorne_keep" else (80 if tier == TIER_CAPITAL else (60 if tier == TIER_KEEP else (40 if tier == TIER_TOWN else 20)))
		}

func _classify_tier(s: Dictionary, sid: String, is_cap: bool, is_dom: bool) -> int:
	if is_cap or sid == "blackthorne_keep" or sid == "aurevannis":
		return TIER_CAPITAL
	var stype: String = str(s.get("type", s.get("kind", ""))).to_lower()
	if stype.contains("keep") or stype.contains("fortress") or stype.contains("citadel") or sid == "frostgate" or sid == "greybridge" or sid == "widows_notch":
		return TIER_KEEP
	if is_dom or stype.contains("town") or stype.contains("port") or stype.contains("city"):
		return TIER_TOWN
	return TIER_HAMLET

func _ensure_party_badge(key: String, border_col: Color) -> PanelContainer:
	if _party_badges.has(key):
		return _party_badges[key] as PanelContainer
	var pill := PanelContainer.new()
	pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.07, 0.055, 0.045, 0.88)
	sb.border_color = border_col
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 6
	sb.content_margin_right = 6
	sb.content_margin_top = 1
	sb.content_margin_bottom = 1
	pill.add_theme_stylebox_override("panel", sb)
	var lbl := Label.new()
	lbl.name = "CountLbl"
	UITokens.style_mono_label(lbl, 11, UITokens.IVORY)
	pill.add_child(lbl)
	labels_layer.add_child(pill)
	_party_badges[key] = pill
	return pill

func _update_party_badges(
	camera: Camera3D,
	vp: Vector2,
	title_orbit_mode: bool,
	cam_dist: float,
	army_node: Node3D,
	party_sim: Node
) -> void:
	var used: Dictionary = {}
	if not title_orbit_mode and army_node != null and army_node.visible and not camera.is_position_behind(army_node.position):
		var b_pl: PanelContainer = _ensure_party_badge("__player__", UITokens.BRASS_BRIGHT)
		(b_pl.get_node("CountLbl") as Label).text = "%d" % CampaignState.black_banner_active
		var sp_p: Vector2 = camera.unproject_position(army_node.position + Vector3(0.0, 1.15, 0.0))
		var r_p := Rect2(sp_p.x - b_pl.size.x * 0.5, sp_p.y - b_pl.size.y - 4.0, b_pl.size.x, b_pl.size.y)
		var vis_p: bool = (r_p.position.x > 8.0 and r_p.position.y > 72.0 and r_p.end.x < vp.x - 8.0 and r_p.end.y < vp.y - 68.0)
		if _inspector_occluder_rect.size.x > 10.0 and _inspector_occluder_rect.grow(6.0).intersects(r_p):
			vis_p = false
		b_pl.position = r_p.position
		b_pl.visible = vis_p
		used["__player__"] = true

	if not title_orbit_mode and cam_dist < 44.0 and party_sim != null:
		var plist: Variant = party_sim.get("parties")
		if typeof(plist) == TYPE_ARRAY:
			var arr: Array = plist as Array
			var shown_count: int = 0
			for p_var: Variant in arr:
				if shown_count >= 16:
					break
				if typeof(p_var) != TYPE_DICTIONARY:
					continue
				var p: Dictionary = p_var as Dictionary
				var pid: String = str(p.get("id", ""))
				var wp_v: Variant = p.get("world_pos", null)
				if typeof(wp_v) != TYPE_VECTOR3:
					continue
				var wp: Vector3 = wp_v as Vector3
				if camera.is_position_behind(wp) or wp.distance_to(camera.global_position) > 36.0:
					continue
				var b_col: Color = Color(0.84, 0.24, 0.22, 0.92) if bool(p.get("is_hostile", false)) else Color(0.62, 0.52, 0.34, 0.80)
				var badge: PanelContainer = _ensure_party_badge(pid, b_col)
				var pname_short: String = str(p.get("name", pid)).substr(0, 18)
				(badge.get_node("CountLbl") as Label).text = "%s · %d" % [pname_short, int(p.get("strength", 24))]
				var sp_ai: Vector2 = camera.unproject_position(wp + Vector3(0.0, 0.95, 0.0))
				var r_ai := Rect2(sp_ai.x - badge.size.x * 0.5, sp_ai.y - badge.size.y - 4.0, badge.size.x, badge.size.y)
				var vis_ai: bool = (r_ai.position.x > 8.0 and r_ai.position.y > 72.0 and r_ai.end.x < vp.x - 8.0 and r_ai.end.y < vp.y - 68.0)
				if _inspector_occluder_rect.size.x > 10.0 and _inspector_occluder_rect.grow(6.0).intersects(r_ai):
					vis_ai = false
				badge.position = r_ai.position
				badge.visible = vis_ai
				used[pid] = true
				shown_count += 1

	for k: Variant in _party_badges.keys():
		if not used.has(k):
			var old_b: PanelContainer = _party_badges[k] as PanelContainer
			if is_instance_valid(old_b):
				old_b.visible = false

func update_labels(
	camera: Camera3D,
	vp: Vector2,
	title_orbit_mode: bool,
	cam_dist: float,
	settlement_positions: Dictionary,
	army_node: Node3D,
	party_sim: Node
) -> void:
	if labels_layer == null or camera == null:
		return
	_update_party_badges(camera, vp, title_orbit_mode, cam_dist, army_node, party_sim)

	var candidates: Array[Dictionary] = []
	for sid_v: Variant in _settlement_labels.keys():
		var sid: String = str(sid_v)
		var rec: Dictionary = _settlement_labels[sid] as Dictionary
		var pill: PanelContainer = rec["panel"] as PanelContainer
		if not is_instance_valid(pill):
			continue
		var tier: int = int(rec.get("tier", TIER_TOWN))
		var is_cap: bool = bool(rec.get("is_cap", false))
		var alpha: float = 1.0
		if tier == TIER_HAMLET:
			alpha = clampf(1.0 - (cam_dist - 18.0) / 14.0, 0.0, 1.0)
		elif tier == TIER_TOWN:
			alpha = clampf(1.0 - (cam_dist - 26.0) / 16.0, 0.0, 1.0)
		elif tier == TIER_KEEP:
			alpha = clampf(1.0 - (cam_dist - 48.0) / 24.0, 0.0, 1.0)

		if title_orbit_mode or alpha <= 0.03:
			pill.visible = false
			continue
		var wp: Vector3 = settlement_positions.get(sid, Vector3.ZERO) as Vector3
		if camera.is_position_behind(wp):
			pill.visible = false
			continue
		var sp: Vector2 = camera.unproject_position(wp + Vector3(0.0, 2.5 if is_cap else 1.4, 0.0))
		var sz: Vector2 = pill.size
		var rect := Rect2(sp.x - sz.x * 0.5, sp.y - sz.y - 6.0, sz.x, sz.y)
		if rect.position.x < 10.0 or rect.position.y < 60.0 or rect.end.x > vp.x - 10.0 or rect.end.y > vp.y - 50.0:
			pill.visible = false
			continue
		if _inspector_occluder_rect.size.x > 10.0 and _inspector_occluder_rect.grow(8.0).intersects(rect):
			pill.visible = false
			continue
		candidates.append({
			"sid": sid,
			"panel": pill,
			"rect": rect,
			"priority": int(rec.get("priority", 20)),
			"alpha": alpha
		})

	# Sort highest priority first (blackthorne_keep > capitals > keeps > towns > hamlets)
	candidates.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return int(a["priority"]) > int(b["priority"])
	)

	# 4-pass iterative 2D AABB repulsion so nearby keeps/towns never stack labels
	_last_overlap_count = run_label_repulsion_pass(candidates, vp)

	var placed: Array[Rect2] = []
	for c: Dictionary in candidates:
		var r: Rect2 = c["rect"] as Rect2
		var p: PanelContainer = c["panel"] as PanelContainer
		var sid: String = str(c["sid"])
		var still_overlaps: bool = false
		for pr: Rect2 in placed:
			if pr.grow(2.0).intersects(r):
				still_overlaps = true
				break
		if still_overlaps and sid != "blackthorne_keep":
			p.visible = false
			continue
		placed.append(r)
		p.position = r.position
		p.modulate = Color(1.0, 1.0, 1.0, float(c["alpha"]))
		p.visible = true

static func run_label_repulsion_pass(candidates: Array[Dictionary], vp: Vector2, passes: int = 4) -> int:
	var n: int = candidates.size()
	for _iter: int in range(maxi(1, passes)):
		for i: int in range(n):
			var ri: Rect2 = candidates[i]["rect"] as Rect2
			for j: int in range(i + 1, n):
				var rj: Rect2 = candidates[j]["rect"] as Rect2
				var grown: Rect2 = ri.grow(4.0)
				if not grown.intersects(rj):
					continue
				var overlap: Rect2 = grown.intersection(rj)
				var dy: float = overlap.size.y * 0.65 + 2.0
				var push_dir: float = -1.0 if rj.get_center().y < ri.get_center().y else 1.0
				if str(candidates[i].get("sid", "")) == "blackthorne_keep":
					rj.position.y += push_dir * (overlap.size.y + 4.0)
				else:
					ri.position.y -= push_dir * dy * 0.55
					rj.position.y += push_dir * (overlap.size.y + 2.0)
				ri.position.y = clampf(ri.position.y, 62.0, maxf(62.0, vp.y - 54.0 - ri.size.y))
				rj.position.y = clampf(rj.position.y, 62.0, maxf(62.0, vp.y - 54.0 - rj.size.y))
				candidates[i]["rect"] = ri
				candidates[j]["rect"] = rj
	var remaining: int = 0
	for a: int in range(n):
		var ra: Rect2 = candidates[a]["rect"] as Rect2
		for b: int in range(a + 1, n):
			if ra.intersects(candidates[b]["rect"] as Rect2):
				remaining += 1
	return remaining
