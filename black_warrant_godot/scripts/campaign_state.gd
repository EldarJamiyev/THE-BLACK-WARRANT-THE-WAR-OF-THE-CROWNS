extends Node
## CampaignState — Grounded Day-1 Grand Strategy Simulation Core (Eldar Garamov 100/100 Canon).

signal state_changed
signal chronicle_logged(entry: String)
signal march_started(target_settlement_id: String)
signal battle_requested(scenario_id: String, enemy_name: String, settlement_id: String)
signal dispatch_offered(dispatch: Dictionary)

var campaign_day: int = 1
var hour_of_day: int = 6
var season: String = "Late Autumn"
var is_winter: bool = false
var winter_blend: float = 0.25
var speed: int = 0 # 0 = Paused, 1 = 1x, 2 = 2x, 3 = 3x
var _accum: float = 0.0

var treasury_sm: int = 38500
var winter_grain_t: int = 1900
var black_banner_active: int = 200
var black_banner_sworn: int = 1000
var domain_wardens: int = 700
var electors_pledged: int = 1
var electors_required: int = 4
var electors_total: int = 7

var player_location_id: String = "blackthorne_keep"
var march_target_id: String = ""
var march_progress: float = 0.0
var selected_settlement_id: String = "blackthorne_keep"

var elector_standings: Dictionary = {
	"garamov_domain": { "name": "House Garamov (Blackthorne)", "standing": 100, "pledged": true },
	"valedorn": { "name": "Queen Isolde Valemont", "standing": 58, "pledged": false },
	"garam": { "name": "King Rovan III of Garam", "standing": 52, "pledged": false },
	"veyrmark": { "name": "Duke Othmar of Veyrmark", "standing": 61, "pledged": false },
	"lumenhold": { "name": "Arch-Prelate Solon Vane", "standing": 49, "pledged": false },
	"marcher": { "name": "Voivode Dragomir Vukovic", "standing": 56, "pledged": false },
	"goldmere": { "name": "Lady Elsbeth Goldmere", "standing": 64, "pledged": false }
}

var deep_reach_survey_pct: Array = [78, 62, 44, 26, 12]
var chronicle: Array = [
	"Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch) — King Aldric III is dead. The High Throne of Valedorn stands vacant.",
	"Blackthorne Keep: 200 active central cadre of the 1,000 sworn Black Banner stand ready along the 565 km closed frontier.",
	"Korvin Varga reports all 5 Deep Reach engineering strata stable; zero registered surface entrances inside the surveyed 18,240 km² Domain; Widow's Notch remains sealed."
]

var ai_http: HTTPRequest
var _env_keys: Dictionary = {}

func _ready() -> void:
	ai_http = HTTPRequest.new()
	add_child(ai_http)
	_load_optional_env_keys()

func _load_optional_env_keys() -> void:
	var env_path := Vault.resolve_repo_asset(".env")
	if not FileAccess.file_exists(env_path):
		return
	var txt := FileAccess.get_file_as_string(env_path)
	for line in txt.split("\n"):
		var s := line.strip_edges()
		if s.is_empty() or s.begins_with("#") or not s.contains("="):
			continue
		var idx := s.find("=")
		var k := s.substr(0, idx).strip_edges()
		var v := s.substr(idx + 1).strip_edges().trim_prefix("\"").trim_suffix("\"")
		if not v.is_empty():
			_env_keys[k] = v

func _process(delta: float) -> void:
	if speed <= 0:
		return
	var step_sec := 1.4 / float(speed)
	_accum += delta
	if _accum >= step_sec:
		_accum = 0.0
		_advance_hour()

func _advance_hour() -> void:
	hour_of_day += 2
	if not march_target_id.is_empty():
		march_progress = min(1.0, march_progress + 0.14)
		if march_progress >= 1.0:
			player_location_id = march_target_id
			var dest: Dictionary = Vault.settlements_by_id.get(player_location_id, {})
			add_chronicle("Eldar Garamov and the Black Banner vanguard arrived at %s." % str(dest.get("name", player_location_id)))
			march_target_id = ""
			march_progress = 0.0
			AudioManager.play_sfx("wax-seal")
	if hour_of_day >= 24:
		hour_of_day = 0
		campaign_day += 1
		_on_new_day()
	state_changed.emit()

func _on_new_day() -> void:
	# Grounded daily revenue & winter grain consumption
	treasury_sm += 185
	var daily_grain := 18 if is_winter else 11
	winter_grain_t = max(0, winter_grain_t - daily_grain)
	if campaign_day >= 18:
		season = "Deep Winter (Blackfrost)"
		is_winter = true
		winter_blend = min(1.0, 0.45 + float(campaign_day - 18) * 0.03)
	elif campaign_day >= 8:
		season = "Early Winter"
		is_winter = true
		winter_blend = 0.48
	else:
		season = "Late Autumn"
		is_winter = false
		winter_blend = 0.25
	_check_frontier_dispatches()

func _check_frontier_dispatches() -> void:
	match campaign_day:
		2:
			speed = 0
			dispatch_offered.emit({
				"id": "frostgate_grain_audit",
				"title": "FROSTGATE GRANARY DISPATCH",
				"subtitle": "Campaign Day 2 · 31 Frontier Watch Stations",
				"body": "Frostgate Warden reports an unscheduled Goldmere sleigh caravan at the outer toll gate offering 260 tonnes of dry winter grain at frontier cost before the first snowstorm closes Greybridge.",
				"choices": [
					{ "label": "Seal Purchase (+260 t Grain · -900 SM)", "grain": 260, "sm": -900, "elector": "", "note": "Frostgate granaries reinforced by +260 t ahead of winter squalls." },
					{ "label": "Inspect & Levy Fair Toll (+380 SM)", "grain": 0, "sm": 380, "elector": "", "note": "Customs writ enforced along the northern pass (+380 SM)." }
				]
			})
		4:
			speed = 0
			dispatch_offered.emit({
				"id": "elector_envoy_goldmere",
				"title": "SEALED ENVOY FROM HOUSE GOLDMERE",
				"subtitle": "Campaign Day 4 · High Throne Succession",
				"body": "Lady Elsbeth Goldmere's courier arrives under banner of truce, requesting Eldar Garamov's sworn guarantee of winter river-barge safety in exchange for her Elector voice.",
				"choices": [
					{ "label": "Guarantee Escort (Goldmere +18 Standing · -500 SM)", "grain": 0, "sm": -500, "elector": "goldmere", "note": "House Garamov guaranteed Goldmere grain barges; Elector standing surged." },
					{ "label": "Offer Lawful Mutual Compact (+200 SM)", "grain": 0, "sm": 200, "elector": "", "note": "Eldar affirmed Second Compact trade parity without draining winter reserves." }
				]
			})
		6:
			speed = 0
			dispatch_offered.emit({
				"id": "deep_reach_seam",
				"title": "DEEP REACH ENGINEERING REPORT",
				"subtitle": "Campaign Day 6 · Korvin Varga's Writ",
				"body": "Master Engineer Korvin Varga confirms a clean ironvein seam in Stratum III beneath Blackthorne — zero surface breach inside the Domain, fully compliant with the Lawful Writ.",
				"choices": [
					{ "label": "Fund Reinforced Timbering (+12% Stratum III · -450 SM)", "grain": 0, "sm": -450, "stratum": 2, "note": "Korvin Varga shored Stratum III Ironvein seam cleanly (+12%)." },
					{ "label": "Seal & Log into Great Survey Archive (+450 SM)", "grain": 0, "sm": 450, "note": "Seam charted in the Great Survey Archive; surplus ore minted (+450 SM)." }
				]
			})

func resolve_dispatch_choice(choice: Dictionary) -> void:
	treasury_sm = max(0, treasury_sm + int(choice.get("sm", 0)))
	winter_grain_t = max(0, winter_grain_t + int(choice.get("grain", 0)))
	var el: String = str(choice.get("elector", ""))
	if not el.is_empty() and elector_standings.has(el):
		var rec: Dictionary = elector_standings[el]
		rec["standing"] = min(100, int(rec["standing"]) + 18)
		if int(rec["standing"]) >= 75 and not bool(rec["pledged"]):
			rec["pledged"] = true
			electors_pledged += 1
	if choice.has("stratum"):
		var sidx: int = int(choice["stratum"])
		if sidx >= 0 and sidx < deep_reach_survey_pct.size():
			deep_reach_survey_pct[sidx] = min(100, int(deep_reach_survey_pct[sidx]) + 12)
	add_chronicle(str(choice.get("note", "Sovereign decree sealed.")))
	AudioManager.play_sfx("wax-seal")
	state_changed.emit()

func get_date_label() -> String:
	var watch := "Dawn Watch" if hour_of_day < 9 else ("Midday" if hour_of_day < 15 else ("Dusk Watch" if hour_of_day < 20 else "Night Watch"))
	return "Campaign Day %d · %s · %02d:00 (%s)" % [campaign_day, season, hour_of_day, watch]

func set_speed(new_speed: int) -> void:
	speed = clampi(new_speed, 0, 3)
	state_changed.emit()

func command_march_to(settlement_id: String) -> void:
	if settlement_id == player_location_id or not Vault.settlements_by_id.has(settlement_id):
		return
	march_target_id = settlement_id
	march_progress = 0.02
	if speed == 0:
		speed = 1
	var dest: Dictionary = Vault.settlements_by_id[settlement_id]
	add_chronicle("Black Banner orders issued: march toward %s along surveyed corridors." % str(dest.get("name", settlement_id)))
	AudioManager.play_sfx("marching-hooves")
	march_started.emit(settlement_id)
	state_changed.emit()

func dispatch_elector_envoy(elector_id: String) -> void:
	if not elector_standings.has(elector_id):
		return
	if treasury_sm < 800:
		add_chronicle("Insufficient treasury (800 SM required) to dispatch a sealed envoy.")
		return
	treasury_sm -= 800
	var rec: Dictionary = elector_standings[elector_id]
	rec["standing"] = min(100, int(rec["standing"]) + 14)
	if int(rec["standing"]) >= 75 and not bool(rec["pledged"]):
		rec["pledged"] = true
		electors_pledged += 1
		add_chronicle("SEALED PLEDGE: %s now supports House Garamov's High Throne claim (%d / %d Electors)." % [rec["name"], electors_pledged, electors_total])
		if electors_pledged >= electors_required:
			speed = 0
			dispatch_offered.emit({
				"id": "high_throne_acclamation",
				"title": "ACCLAMATION OF THE HIGH THRONE",
				"subtitle": "Four of Seven Electors Sworn · Lawful Mandate Achieved",
				"body": "Four of the Seven Electors have affixed their wax seals to Eldar Garamov's warrant. The northern bells of Blackthorne Keep ring across the closed frontier — Valedorn awaits your coronation.",
				"choices": [
					{ "label": "Accept the Crown in Lawful Order (+5,000 SM)", "grain": 0, "sm": 5000, "note": "Grand Duke Eldar Garamov accepted the lawful High Throne mandate by 4-of-7 Elector writ." },
					{ "label": "Continue Securing the Northern Marches (+500 t Grain)", "grain": 500, "sm": 0, "note": "Eldar deferred coronation pomp to reinforce northern winter granaries first (+500 t)." }
				]
			})
	else:
		add_chronicle("Sealed envoy dispatched to %s (Standing now %d/100)." % [rec["name"], int(rec["standing"])])
	AudioManager.play_sfx("wax-seal")
	state_changed.emit()

func procure_winter_grain() -> void:
	if treasury_sm < 1200:
		add_chronicle("Insufficient silver marks (1,200 SM required) for Goldmere winter grain convoy.")
		return
	treasury_sm -= 1200
	winter_grain_t += 320
	add_chronicle("Goldmere Grain Exchange: procured +320 t winter grain delivered to Blackthorne vaults.")
	AudioManager.play_sfx("parchment-unfold")
	state_changed.emit()

func levy_banner_cadre(settlement_name: String) -> void:
	if treasury_sm < 700:
		add_chronicle("Insufficient treasury (700 SM required) to muster additional Black Banner cadre.")
		return
	if black_banner_active >= black_banner_sworn:
		add_chronicle("Black Banner active host is already at full sworn muster (%d / %d)." % [black_banner_active, black_banner_sworn])
		return
	treasury_sm -= 700
	black_banner_active = mini(black_banner_sworn, black_banner_active + 30)
	add_chronicle("Mustered +30 Black Banner veterans at %s (%d / %d active)." % [settlement_name, black_banner_active, black_banner_sworn])
	AudioManager.play_sfx("war-horn")
	state_changed.emit()

func fortify_settlement(settlement_id: String) -> void:
	if treasury_sm < 900 or not Vault.settlements_by_id.has(settlement_id):
		return
	treasury_sm -= 900
	var rec: Dictionary = Vault.settlements_by_id[settlement_id] as Dictionary
	rec["garrison"] = int(rec.get("garrison", 80)) + 40
	add_chronicle("Watchworks fortified at %s: garrison expanded to %d men." % [str(rec.get("name", settlement_id)), int(rec["garrison"])])
	AudioManager.play_sfx("wax-seal")
	state_changed.emit()

func fund_deep_reach_survey(stratum_idx: int) -> void:
	if stratum_idx < 0 or stratum_idx >= deep_reach_survey_pct.size():
		return
	if treasury_sm < 600:
		return
	treasury_sm -= 600
	deep_reach_survey_pct[stratum_idx] = min(100, int(deep_reach_survey_pct[stratum_idx]) + 8)
	add_chronicle("Korvin Varga's Deep Reach engineers expanded Stratum %d survey to %d%% (zero Domain surface entrances)." % [stratum_idx + 1, int(deep_reach_survey_pct[stratum_idx])])
	AudioManager.play_sfx("parchment-unfold")
	state_changed.emit()

func apply_battle_outcome(victory: bool, enemy_name: String, friendly_losses: int, enemy_losses: int) -> void:
	black_banner_active = max(40, black_banner_active - friendly_losses)
	if victory:
		treasury_sm += 1500
		add_chronicle("VICTORY against %s! Friendly casualties: %d. Enemy routed/lost: %d. Field prestige secured." % [enemy_name, friendly_losses, enemy_losses])
	else:
		add_chronicle("Tactical withdrawal against %s. Friendly casualties: %d. Vanguard regroups at Blackthorne Keep." % [enemy_name, friendly_losses])
	state_changed.emit()

func add_chronicle(entry: String) -> void:
	chronicle.push_front("Day %d · %02d:00 — %s" % [campaign_day, hour_of_day, entry])
	if chronicle.size() > 60:
		chronicle.resize(60)
	chronicle_logged.emit(entry)

func generate_offline_parley_reply(character: Dictionary, player_line: String) -> String:
	var cname := str(character.get("name", "Councilor"))
	var role := str(character.get("title", character.get("role", "House Officer")))
	var q := player_line.to_lower()
	if str(character.get("id", "")) == "eldar_garamov":
		return "\"Honour without vanity. Strength without arrogance. Loyalty without blindness.\" The Grand Duke surveys the 565-kilometer frontier ledger with unhurried precision."
	if q.contains("grain") or q.contains("winter") or q.contains("supply"):
		return "%s (%s) sets a measured hand on the granary tally: \"We hold %d tonnes in the vaults against %s, Your Sovereign Highness. Every convoy across Greybridge and Frostgate must be accounted by weight and wax.\"" % [cname, role, winter_grain_t, season]
	if q.contains("elector") or q.contains("throne") or q.contains("valedorn") or q.contains("crown"):
		return "%s inclines their head with quiet deference to Eldar's stature: \"Four of the Seven Electors are required by law; we hold %d today. Valedorn watches whether House Garamov brings steel alone, or lawful order.\"" % [cname, electors_pledged]
	if q.contains("deep reach") or q.contains("korvin") or q.contains("tunnel"):
		return "%s lowers their voice: \"Korvin Varga keeps the five engineering strata disciplined and lawful under your writ—zero registered entrances inside our surveyed Domain, and Widow's Notch stays sealed stone.\"" % cname
	if q.contains("banner") or q.contains("war") or q.contains("battle") or q.contains("army"):
		return "%s meets Eldar's gaze steadily: \"%d sworn men of the central cadre stand ready at arms, with %d sworn across the Domain and %d Wardens holding the thirty-one watch stations. Name the pass, and the Black Banner moves.\"" % [cname, black_banner_active, black_banner_sworn, domain_wardens]
	var quote := str(character.get("quote", ""))
	if not quote.is_empty():
		return "%s (%s) weighs your words with respect before Eldar Garamov's authority: \"%s\" — \"%s\"" % [cname, role, quote, "State your writ, Your Sovereign Highness, and we shall measure what can truly be carried out."]
	return "%s (%s) listens with measured focus in the firelight: \"Your Sovereign Highness, the roads are cold and rumours outpace couriers. Give your order by seal and ledger, and it will be answered without embellishment.\"" % [cname, role]

const SAVE_VERSION: int = 2
var equipped_right_weapon: String = "wpn_garamov_longsword"
var equipped_left_weapon: String = "wpn_kite_shield"

func serialize_state() -> Dictionary:
	return {
		"save_version": SAVE_VERSION,
		"schema": "bw_godot_v2",
		"campaign_day": campaign_day,
		"hour_of_day": hour_of_day,
		"season": season,
		"is_winter": is_winter,
		"winter_blend": winter_blend,
		"treasury_sm": treasury_sm,
		"winter_grain_t": winter_grain_t,
		"black_banner_active": black_banner_active,
		"electors_pledged": electors_pledged,
		"player_location_id": player_location_id,
		"equipped_right_weapon": equipped_right_weapon,
		"equipped_left_weapon": equipped_left_weapon,
		"elector_standings": elector_standings,
		"deep_reach_survey_pct": deep_reach_survey_pct,
		"chronicle": chronicle
	}

func deserialize_state(parsed: Dictionary) -> bool:
	if parsed.is_empty():
		return false
	# Backward-compatible migration from save_version 1 (bw_godot_v1) -> save_version 2
	var ver: int = int(parsed.get("save_version", 1))
	campaign_day = int(parsed.get("campaign_day", 1))
	hour_of_day = int(parsed.get("hour_of_day", 6))
	season = str(parsed.get("season", "Late Autumn"))
	is_winter = bool(parsed.get("is_winter", false))
	winter_blend = float(parsed.get("winter_blend", 0.25))
	treasury_sm = int(parsed.get("treasury_sm", 38500))
	winter_grain_t = int(parsed.get("winter_grain_t", 1900))
	black_banner_active = int(parsed.get("black_banner_active", 200))
	electors_pledged = int(parsed.get("electors_pledged", 1))
	player_location_id = str(parsed.get("player_location_id", "blackthorne_keep"))
	if ver >= 2:
		equipped_right_weapon = str(parsed.get("equipped_right_weapon", "wpn_garamov_longsword"))
		equipped_left_weapon = str(parsed.get("equipped_left_weapon", "wpn_kite_shield"))
	else:
		equipped_right_weapon = "wpn_garamov_longsword"
		equipped_left_weapon = "wpn_kite_shield"
	if typeof(parsed.get("elector_standings")) == TYPE_DICTIONARY:
		elector_standings = parsed["elector_standings"]
	if typeof(parsed.get("deep_reach_survey_pct")) == TYPE_ARRAY:
		deep_reach_survey_pct = parsed["deep_reach_survey_pct"]
	if typeof(parsed.get("chronicle")) == TYPE_ARRAY:
		chronicle = parsed["chronicle"]
	state_changed.emit()
	return true

func save_campaign() -> bool:
	var payload: Dictionary = serialize_state()
	var f := FileAccess.open("user://black_warrant_save.json", FileAccess.WRITE)
	if f == null:
		DebugLog.error("CampaignState", "Failed to open save file: %d" % FileAccess.get_open_error())
		return false
	f.store_string(JSON.stringify(payload, "  "))
	f.close()
	add_chronicle("Sovereign Chronicle sealed and saved (v%d)." % SAVE_VERSION)
	AudioManager.play_sfx("wax-seal")
	return true

func has_save() -> bool:
	return FileAccess.file_exists("user://black_warrant_save.json")

func load_campaign() -> bool:
	if not has_save():
		return false
	var txt: String = FileAccess.get_file_as_string("user://black_warrant_save.json")
	var parsed: Variant = JSON.parse_string(txt)
	if typeof(parsed) != TYPE_DICTIONARY:
		return false
	return deserialize_state(parsed as Dictionary)
