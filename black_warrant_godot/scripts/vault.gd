extends Node
## Vault — Clean Crown-Jewels Loader for Characters, Locations, 1,063 Story Cards, 40 Songs & 240+ Artworks.

var repo_root: String = ""
var characters: Array = []
var characters_by_id: Dictionary = {}
var settlements: Array = []
var settlements_by_id: Dictionary = {}
var polities: Array = []
var polities_by_id: Dictionary = {}
var routes: Array = []
var deep_reach_layers: Array = []
var domain_survey: Dictionary = {}
var story_cards: Array = []
var songs: Array = []
var sfx_paths: Dictionary = {}
var ambience_paths: Dictionary = {}
var _texture_cache: Dictionary = {}
var _fallback_tex: ImageTexture = null

func _ready() -> void:
	repo_root = ProjectSettings.globalize_path("res://").path_join("..").simplify_path()
	_load_json_vault()

func _read_json(res_path: String) -> Dictionary:
	if not FileAccess.file_exists(res_path):
		push_warning("Vault missing file: %s" % res_path)
		return {}
	var txt := FileAccess.get_file_as_string(res_path)
	var parsed = JSON.parse_string(txt)
	return parsed if typeof(parsed) == TYPE_DICTIONARY else {}

func _load_json_vault() -> void:
	var cdata := _read_json("res://data/characters.json")
	characters = cdata.get("characters", [])
	for c in characters:
		characters_by_id[str(c.get("id", ""))] = c

	var ldata := _read_json("res://data/locations.json")
	polities = ldata.get("polities", [])
	for p in polities:
		polities_by_id[str(p.get("id", ""))] = p
	settlements = ldata.get("settlements", [])
	for s in settlements:
		settlements_by_id[str(s.get("id", ""))] = s
	routes = ldata.get("routes", [])
	deep_reach_layers = ldata.get("deepReachLayers", [])
	domain_survey = ldata.get("domainSurvey", {})

	var sdata := _read_json("res://data/story_cards.json")
	story_cards = sdata.get("cards", [])

	var adata := _read_json("res://data/songs.json")
	songs = adata.get("songs", [])
	sfx_paths = adata.get("sfx", {})
	ambience_paths = adata.get("ambience", {})

	print("[Vault] Loaded %d characters, %d settlements, %d polities, %d story cards, %d songs." % [
		characters.size(), settlements.size(), polities.size(), story_cards.size(), songs.size()
	])

func resolve_repo_asset(rel_path: String) -> String:
	var clean := rel_path.strip_edges()
	if clean.begins_with("./"):
		clean = clean.substr(2)
	if clean.is_empty():
		return ""
	return repo_root.path_join(clean)

func load_art_texture(rel_path: String) -> Texture2D:
	if rel_path.is_empty():
		return _get_fallback_texture()
	# Runtime visual fix: rimegard.jpg depicts ocean waves rather than an alpine capital; redirect without altering protected assets/art/
	var eff_path: String = rel_path
	if eff_path.to_lower().ends_with("/rimegard.jpg") or eff_path.to_lower() == "rimegard.jpg":
		eff_path = "assets/art/locations/Frostspire Bastion — The Frozen Mountain Stronghold.jpeg"
	if _texture_cache.has(eff_path):
		return _texture_cache[eff_path]
	var abs_path := resolve_repo_asset(eff_path)
	if not FileAccess.file_exists(abs_path):
		# Try .webp or .jpg fallback if path had .svg
		if abs_path.ends_with(".svg"):
			var alt := abs_path.substr(0, abs_path.length() - 4) + ".webp"
			if FileAccess.file_exists(alt):
				abs_path = alt
	if FileAccess.file_exists(abs_path) and not abs_path.to_lower().ends_with(".svg"):
		var img := Image.new()
		var err := img.load(abs_path)
		if err == OK and not img.is_empty():
			var tex := ImageTexture.create_from_image(img)
			_texture_cache[eff_path] = tex
			return tex
	return _get_fallback_texture()

func load_pbr_tex(slug: String, map_name: String) -> Texture2D:
	## Loads genuine CC0 Poly Haven PBR Albedo/Normal/Roughness map from res://assets/pbr/<slug>/<map_name>.jpg
	var key: String = "pbr:%s:%s" % [slug, map_name]
	if _texture_cache.has(key):
		return _texture_cache[key] as Texture2D
	var res_p: String = "res://assets/pbr/%s/%s.jpg" % [slug, map_name]
	if ResourceLoader.exists(res_p):
		var loaded: Texture2D = ResourceLoader.load(res_p) as Texture2D
		if loaded != null:
			_texture_cache[key] = loaded
			return loaded
	var abs_p: String = ProjectSettings.globalize_path(res_p)
	if FileAccess.file_exists(abs_p):
		var img := Image.new()
		if img.load(abs_p) == OK and not img.is_empty():
			var tex := ImageTexture.create_from_image(img)
			_texture_cache[key] = tex
			return tex
	return null

func load_hdri_tex(filename: String = "nordic_dawn.hdr") -> Texture2D:
	var res_p: String = "res://assets/hdri/%s" % filename
	if ResourceLoader.exists(res_p):
		var loaded: Texture2D = ResourceLoader.load(res_p) as Texture2D
		if loaded != null:
			return loaded
	var abs_p: String = ProjectSettings.globalize_path(res_p)
	if FileAccess.file_exists(abs_p):
		var img := Image.new()
		if img.load(abs_p) == OK and not img.is_empty():
			return ImageTexture.create_from_image(img)
	return null

func make_pbr_material(slug: String, tint: Color = Color.WHITE, uv_scale: Vector3 = Vector3.ONE, triplanar: bool = false, roughness_mult: float = 1.0, metallic_val: float = 0.0, normal_scale: float = 1.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = tint
	var alb: Texture2D = load_pbr_tex(slug, "albedo")
	if alb != null:
		m.albedo_texture = alb
	var nrm: Texture2D = load_pbr_tex(slug, "normal")
	if nrm != null:
		m.normal_enabled = true
		m.normal_texture = nrm
		m.normal_scale = normal_scale
	var rgh: Texture2D = load_pbr_tex(slug, "roughness")
	if rgh != null:
		m.roughness_texture = rgh
	m.roughness = roughness_mult
	m.metallic = metallic_val
	m.uv1_triplanar = triplanar
	m.uv1_scale = uv_scale
	return m

func _get_fallback_texture() -> ImageTexture:
	if _fallback_tex != null:
		return _fallback_tex
	var img := Image.create(128, 128, false, Image.FORMAT_RGBA8)
	img.fill(Color(0.11, 0.09, 0.08, 1.0))
	for y in range(128):
		for x in range(128):
			if x < 3 or x > 124 or y < 3 or y > 124:
				img.set_pixel(x, y, Color(0.76, 0.61, 0.34, 0.9))
	_fallback_tex = ImageTexture.create_from_image(img)
	return _fallback_tex

func get_polity_color(polity_id: String) -> Color:
	var p: Dictionary = polities_by_id.get(polity_id, {})
	return Color.html(str(p.get("color", "#c69f58")))

func get_polity_name(polity_id: String) -> String:
	var p: Dictionary = polities_by_id.get(polity_id, {})
	return str(p.get("name", polity_id.replace("_", " ").capitalize()))

func get_characters_at(settlement_id: String) -> Array:
	var out: Array = []
	for c in characters:
		if str(c.get("locationId", "")) == settlement_id or (settlement_id == "blackthorne_keep" and bool(c.get("atBlackthorneDay1", false))):
			out.append(c)
	return out

func search_story_cards(query: String, limit: int = 40) -> Array:
	var q := query.strip_edges().to_lower()
	var out: Array = []
	for card in story_cards:
		if q.is_empty():
			out.append(card)
		else:
			var hay := (str(card.get("title", "")) + " " + str(card.get("keys", "")) + " " + str(card.get("entry", ""))).to_lower()
			if hay.contains(q):
				out.append(card)
		if out.size() >= limit:
			break
	return out
