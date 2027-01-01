extends Node
## Vault — Clean Crown-Jewels Loader for 139 runtime characters, 1,144 Archive records, 120 locations, 40 songs & 240+ artworks.

var repo_root: String = ""
var characters: Array = []
var characters_by_id: Dictionary = {}
var settlements: Array = []
var settlements_by_id: Dictionary = {}
var polities: Array = []
var polities_by_id: Dictionary = {}
var realm_almanac: Array = []
var civilization_atlas: Dictionary = {}
var northern_archipelago: Dictionary = {}
var historical_biographies: Dictionary = {}
var character_narrative_profiles_by_character: Dictionary = {}
var historical_biographies_by_character: Dictionary = {}
var family_companions_by_character: Dictionary = {}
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

	var narrative_data: Dictionary = _read_json("res://data/character_narrative_profiles.json")
	character_narrative_profiles_by_character.clear()
	for profile_v: Variant in narrative_data.get("profiles", []) as Array:
		if typeof(profile_v) != TYPE_DICTIONARY:
			continue
		var profile: Dictionary = profile_v as Dictionary
		var profile_character_id: String = str(profile.get("characterId", "")).strip_edges()
		if not profile_character_id.is_empty() and characters_by_id.has(profile_character_id):
			character_narrative_profiles_by_character[profile_character_id] = profile.duplicate(true)

	var ldata := _read_json("res://data/locations.json")
	var almanac_data: Dictionary = _read_json("res://data/realm_almanac.json")
	realm_almanac = almanac_data.get("realms", []) as Array
	civilization_atlas = _read_json("res://data/civilization_atlas.json")
	historical_biographies = _read_json("res://data/historical_biographies.json")
	historical_biographies_by_character.clear()
	for biography_v: Variant in historical_biographies.get("dossiers", []) as Array:
		if typeof(biography_v) != TYPE_DICTIONARY:
			continue
		var biography: Dictionary = biography_v as Dictionary
		var biography_character_id: String = str(biography.get("characterId", ""))
		if not biography_character_id.is_empty() and characters_by_id.has(biography_character_id):
			historical_biographies_by_character[biography_character_id] = biography.duplicate(true)
	var companion_data: Dictionary = _read_json("res://data/family_companions.json")
	family_companions_by_character.clear()
	for owner_v: Variant in companion_data.get("owners", []) as Array:
		if typeof(owner_v) != TYPE_DICTIONARY:
			continue
		var owner: Dictionary = owner_v as Dictionary
		var character_id: String = str(owner.get("characterId", ""))
		var companions: Array = owner.get("companions", []) as Array
		if not character_id.is_empty() and not companions.is_empty():
			family_companions_by_character[character_id] = companions.duplicate(true)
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

	# The Northern Archipelago is an authored campaign-discovery supplement. Its
	# people and Archive records join the live Vault without inventing map nodes.
	northern_archipelago = _read_json("res://data/northern_archipelago.json")
	for character_v: Variant in northern_archipelago.get("characters", []) as Array:
		if character_v is not Dictionary:
			continue
		var northern_character: Dictionary = (character_v as Dictionary).duplicate(true)
		var northern_character_id: String = str(northern_character.get("id", "")).strip_edges()
		if northern_character_id.is_empty() or characters_by_id.has(northern_character_id):
			push_warning("Vault skipped an invalid or duplicate Northern Archipelago character: %s" % northern_character_id)
			continue
		characters.append(northern_character)
		characters_by_id[northern_character_id] = northern_character
	for card_v: Variant in northern_archipelago.get("cards", []) as Array:
		if card_v is not Dictionary:
			continue
		var northern_card: Dictionary = (card_v as Dictionary).duplicate(true)
		var duplicate_card: bool = false
		for existing_card_v: Variant in story_cards:
			if str((existing_card_v as Dictionary).get("id", "")) == str(northern_card.get("id", "")):
				duplicate_card = true
				break
		if not duplicate_card:
			story_cards.append(northern_card)

	var adata := _read_json("res://data/songs.json")
	songs = adata.get("songs", [])
	sfx_paths = adata.get("sfx", {})
	ambience_paths = adata.get("ambience", {})

	print("[Vault] Loaded %d characters, %d settlements, %d polities, %d story cards, %d songs." % [
		characters.size(), settlements.size(), polities.size(), story_cards.size(), songs.size()
	])

func get_family_companions(character_id: String) -> Array:
	return (family_companions_by_character.get(character_id, []) as Array).duplicate(true)

func get_historical_biography(character_id: String) -> Dictionary:
	return (historical_biographies_by_character.get(character_id, {}) as Dictionary).duplicate(true)

func get_character_narrative_profile(character_id: String) -> Dictionary:
	return (character_narrative_profiles_by_character.get(character_id, {}) as Dictionary).duplicate(true)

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

## Unified Canonical Character -> 3D GLB Registry (shared across Keep3D, Royal Court, Duel3D 1v1 Arena, and Battle3D!)
const CHARACTER_GLB_MAP: Dictionary = {
	"eldar_garamov":      "res://assets/models/characters/char_eldar_garamov.glb",
	"aliya_jamiyeva":     "res://assets/models/characters/char_aliya_noble.glb",
	"cedric_ravenshield": "res://assets/models/characters/char_cedric_ravenshield.glb",
	"korvin_varga":       "res://assets/models/characters/char_korvin_engineer.glb",
	"alistair_penrose":   "res://assets/models/characters/char_alistair_chancellor.glb",
	"serella_garamov":    "res://assets/models/characters/char_serella_garamov.glb",
	"togrul_garamov":     "res://assets/models/characters/char_togrul_garamov.glb",
	"roderic_vale":       "res://assets/models/characters/char_roderic_vale.glb",
	"garrick_morn":       "res://assets/models/characters/char_garrick_morn.glb",
	"edran_thalen":       "res://assets/models/characters/char_edran_thalen.glb",
	"hadrik_stonehand":   "res://assets/models/characters/char_hadrik_stonehand.glb",
	"odran_voss":         "res://assets/models/characters/char_odran_voss.glb",
	"edric_stoneward":    "res://assets/models/characters/char_edric_stoneward.glb",
	"seraphine_ashford":  "res://assets/models/characters/char_seraphine_ashford.glb",
	"torren_reed":        "res://assets/models/characters/char_torren_reed.glb",
	"kael_draven":        "res://assets/models/characters/char_kael_draven.glb",
	"aldwin_crowe":       "res://assets/models/characters/char_aldwin_crowe.glb",
	"lucien_veyne":       "res://assets/models/characters/char_lucien_veyne.glb",
	"harlan_wycliffe":    "res://assets/models/characters/char_harlan_wycliffe.glb",
	"tavian_rusk":        "res://assets/models/characters/char_tavian_rusk.glb",
	"eveline_rosenthal":  "res://assets/models/characters/char_eveline_rosenthal.glb",
	"mistress_elowen":    "res://assets/models/characters/char_elowen.glb",
	"ysabet_marlowe":     "res://assets/models/characters/char_ysabet_marlowe.glb",
	"aveline_dorr":       "res://assets/models/characters/char_aveline_dorr.glb",
	"vargan":             "res://assets/models/characters/char_vargan_wolf.glb"
}

const GENERIC_TROOP_GLBS: Array[String] = [
	"res://assets/models/characters/char_black_banner_infantry.glb",
	"res://assets/models/characters/char_blackthorne_crossbow.glb",
	"res://assets/models/characters/char_hostile_vanguard.glb"
]

func get_character_glb(char_id: String) -> String:
	var cid: String = char_id.strip_edges().to_lower()
	if CHARACTER_GLB_MAP.has(cid):
		var path: String = str(CHARACTER_GLB_MAP[cid])
		if ResourceLoader.exists(path) or FileAccess.file_exists(ProjectSettings.globalize_path(path)):
			return path
	return ""

func get_character_glb_by_name(display_name: String) -> String:
	var low: String = display_name.strip_edges().to_lower()
	if low.is_empty():
		return ""
	for cid: String in CHARACTER_GLB_MAP.keys():
		var rec: Dictionary = characters_by_id.get(cid, {}) as Dictionary
		var nm: String = str(rec.get("name", "")).to_lower()
		var clean_id: String = cid.replace("_", " ")
		if (not nm.is_empty() and (low.contains(nm) or nm.contains(low))) or low.contains(clean_id):
			var p: String = get_character_glb(cid)
			if not p.is_empty():
				return p
	return ""

func is_custom_sculpted_glb(glb_path: String) -> bool:
	if glb_path.is_empty():
		return false
	return not (glb_path in GENERIC_TROOP_GLBS)

func is_duelable_character(char_id: String) -> bool:
	var cid: String = char_id.strip_edges().to_lower()
	if cid == "eldar_garamov" or cid == "vargan":
		return false
	return not get_character_glb(cid).is_empty()
