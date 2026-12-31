extends RefCounted
## ElectoralCouncil — canonical seven-office recognition process.
## Diplomatic standing, petition delivery and formal recognition are separate records.

const FORMAL_RECOGNITION_THRESHOLD: int = 75
const ENVOY_COST_SM: int = 800
const ENVOY_STANDING_GAIN: int = 14

const OFFICES: Array[Dictionary] = [
	{"id":"church_first_light","office_name":"Church of First Light","holder_id":"aurelian_ix","holder_name":"Pontiff-King Aurelian IX","initial_standing":50,"public_concern":"The Church weighs lawful succession, the Coronation Charter, sanctuary and the evidence attached to King Aldric III's Last Testament. Its religious, charitable and temporal responsibilities remain distinct."},
	{"id":"western_houses","office_name":"Western Houses","holder_id":"cedric_ashbourne","holder_name":"Lord Paramount Cedric Ashbourne","initial_standing":50,"public_concern":"The Western Houses consider enforceable security guarantees, obligations among the houses and the limits of the Lord Paramount's authority to speak for them."},
	{"id":"northern_marches","office_name":"Northern Marches","holder_id":"valric_thornwall","holder_name":"Marquess Valric Thornwall","initial_standing":50,"public_concern":"The Northern Marches weigh frontier defence, winter readiness, regional autonomy and respect for the Garamov Domain's Compact-protected jurisdiction."},
	{"id":"goldmere","office_name":"Goldmere","holder_id":"elsbeth_goldmere","holder_name":"Countess Elsbeth of Goldmere","initial_standing":64,"public_concern":"Goldmere considers winter grain routes, storage, credit, harvest exposure and whether promised deliveries can be measured and received. Grain is not a vote."},
	{"id":"veyrmark","office_name":"Veyrmark","holder_id":"othmar_veyrmark","holder_name":"Grand Duke Othmar","initial_standing":61,"public_concern":"Veyrmark protects its neutrality and tests whether a proposed guarantee has a precise scope, a credible guarantor and an enforceable remedy."},
	{"id":"ironvale","office_name":"Ironvale","holder_id":"oswin_ironholt","holder_name":"Lord Oswin Ironholt","initial_standing":50,"public_concern":"Ironvale considers foundry fuel, mine and forge labour, existing contracts, production capacity and the difference between ordered supply and delivered material."},
	{"id":"chartered_cities","office_name":"Chartered Cities","holder_id":"lysa_quill","holder_name":"Magister Lysa Quill","initial_standing":50,"public_concern":"The Chartered Cities protect their charters, municipal courts, civic autonomy, market measures and predictable terms for trade."}
]

static func default_records() -> Dictionary:
	var records: Dictionary = {}
	for spec: Dictionary in OFFICES:
		var office_id: String = str(spec["id"])
		records[office_id] = {
			"office_id": office_id, "office_name": str(spec["office_name"]),
			"holder_id": str(spec["holder_id"]), "holder_name": str(spec["holder_name"]),
			"public_concern": str(spec["public_concern"]), "standing": int(spec["initial_standing"]),
			"petitioned": false, "pledged": false, "status": "unapproached",
			"last_petition_day": 0, "recognition_day": 0
		}
	return records

static func count_formal_recognitions(records: Dictionary) -> int:
	var total: int = 0
	for spec: Dictionary in OFFICES:
		var rec_v: Variant = records.get(str(spec["id"]), {})
		if rec_v is Dictionary and bool((rec_v as Dictionary).get("pledged", false)):
			total += 1
	return total

static func sanitize_state(cs: Node, raw_value: Variant) -> void:
	var raw: Dictionary = {}
	if raw_value is Dictionary:
		raw = raw_value as Dictionary
	var records: Dictionary = default_records()
	for spec: Dictionary in OFFICES:
		var office_id: String = str(spec["id"])
		var holder_id: String = str(spec["holder_id"])
		var rec: Dictionary = records[office_id] as Dictionary
		var saved_v: Variant = raw.get(office_id, {})
		if saved_v is Dictionary:
			var saved: Dictionary = saved_v as Dictionary
			var canonical_identity: bool = str(saved.get("office_id", "")) == office_id and str(saved.get("holder_id", "")) == holder_id
			if canonical_identity:
				rec["standing"] = clampi(int(saved.get("standing", rec["standing"])), 0, 100)
				rec["petitioned"] = bool(saved.get("petitioned", false))
				rec["pledged"] = bool(saved.get("pledged", false)) and bool(rec["petitioned"])
				rec["last_petition_day"] = clampi(int(saved.get("last_petition_day", 0)), 0, maxi(0, int(cs.campaign_day)))
				rec["recognition_day"] = clampi(int(saved.get("recognition_day", 0)), 0, maxi(0, int(cs.campaign_day)))
			else:
				# Legacy v7 keys are reconciled by identity only; the former Domain
				# pseudo-Elector vote is never migrated.
				var legacy_name: String = str(saved.get("name", "")).to_lower()
				var identity_matches: bool = (office_id == "goldmere" and legacy_name.contains("elsbeth")) or (office_id == "veyrmark" and legacy_name.contains("othmar"))
				if identity_matches:
					rec["standing"] = clampi(int(saved.get("standing", rec["standing"])), 0, 100)
		rec["status"] = "recognized" if bool(rec["pledged"]) else ("petition_received" if bool(rec["petitioned"]) else "unapproached")
		records[office_id] = rec
	cs.elector_standings = records
	cs.electors_total = OFFICES.size()
	cs.electors_required = 4
	cs.electors_pledged = count_formal_recognitions(records)

static func dispatch_envoy(cs: Node, elector_id: String) -> void:
	if not (cs.elector_standings as Dictionary).has(elector_id):
		return
	var rec: Dictionary = cs.elector_standings[elector_id] as Dictionary
	if bool(rec.get("pledged", false)) or (bool(rec.get("petitioned", false)) and int(rec.get("standing", 0)) >= 100):
		return
	if int(cs.treasury_sm) < ENVOY_COST_SM:
		cs.add_chronicle("Insufficient treasury (%d SM required) to send an Electoral envoy." % ENVOY_COST_SM)
		return
	cs.treasury_sm -= ENVOY_COST_SM
	rec["standing"] = mini(100, int(rec.get("standing", 50)) + ENVOY_STANDING_GAIN)
	rec["petitioned"] = true
	rec["status"] = "petition_received"
	rec["last_petition_day"] = int(cs.campaign_day)
	cs.add_chronicle("SEALED PETITION DELIVERED: %s, held by %s, received House Garamov's request (−%d SM). Diplomatic standing is %d/100; no formal recognition has been recorded." % [
		str(rec.get("office_name", elector_id)), str(rec.get("holder_name", "the office holder")),
		ENVOY_COST_SM, int(rec.get("standing", 0))
	])
	AudioManager.play_sfx("wax-seal")
	cs.state_changed.emit()

static func request_formal_recognition(cs: Node, elector_id: String) -> void:
	if not (cs.elector_standings as Dictionary).has(elector_id):
		return
	var rec: Dictionary = cs.elector_standings[elector_id] as Dictionary
	if bool(rec.get("pledged", false)):
		return
	if not bool(rec.get("petitioned", false)):
		cs.add_chronicle("No formal Electoral decision can be requested before a sealed petition is delivered to %s." % str(rec.get("office_name", elector_id)))
		return
	if int(rec.get("standing", 0)) < FORMAL_RECOGNITION_THRESHOLD:
		cs.add_chronicle("The %s has not reached the standing required to request a formal decision (%d/100; %d required)." % [
			str(rec.get("office_name", elector_id)), int(rec.get("standing", 0)), FORMAL_RECOGNITION_THRESHOLD
		])
		return
	rec["pledged"] = true
	rec["status"] = "recognized"
	rec["recognition_day"] = int(cs.campaign_day)
	cs.electors_pledged = count_formal_recognitions(cs.elector_standings)
	cs.add_chronicle("FORMAL ELECTORAL RECOGNITION RETURNED: %s, through %s, sealed recognition of Eldar Garamov (%d/7). Diplomatic standing and the formal vote are separate records." % [
		str(rec.get("office_name", elector_id)), str(rec.get("holder_name", "the office holder")), int(cs.electors_pledged)
	])
	if int(cs.electors_pledged) == int(cs.electors_required):
		cs.high_throne_status = "recognition_secured"
		cs.speed = 0
		cs.dispatch_offered.emit(build_high_throne_acclamation_dispatch(cs))
	AudioManager.play_sfx("wax-seal")
	cs.state_changed.emit()

static func build_high_throne_acclamation_dispatch(cs: Node) -> Dictionary:
	var recognized_text: String = ""
	for spec: Dictionary in OFFICES:
		var rec_v: Variant = (cs.elector_standings as Dictionary).get(str(spec["id"]), {})
		if rec_v is Dictionary and bool((rec_v as Dictionary).get("pledged", false)):
			if not recognized_text.is_empty():
				recognized_text += "; "
			recognized_text += "%s — %s" % [str(spec["office_name"]), str(spec["holder_name"])]
	return {
		"id": "high_throne_acclamation",
		"title": "THE FOUR SEALS · FORMAL RECOGNITION RETURNED",
		"subtitle": "Four of Seven Electoral Offices · Lawful Threshold Reached",
		"body": "Four of the Seven Electoral Offices have formally recognized Eldar Garamov. The recorded seals are: %s. The constitutional threshold is met; investiture has not taken place, Eldar has not been transported to Valedorn, and no other realm's jurisdiction or command has changed. Valedorn's separate five-claimant succession remains unresolved. Choose whether to accept, defer or refuse personal investiture; the offices' recorded recognitions do not compel a coronation or appoint a successor." % recognized_text,
		"choices": [
			{"label": "Accept the High Throne Investiture Summons", "sm": 0, "high_throne_decision": "accept", "note": "Eldar Garamov accepted the investiture summons after four formal Electoral recognitions. Travel, ceremony and assumption of the wider office remain separate acts."},
			{"label": "Defer Investiture and Remain in the Garamov Domain", "sm": 0, "high_throne_decision": "defer", "note": "Eldar Garamov deferred the investiture summons after four formal Electoral recognitions, remaining in the Domain. No coronation, transfer of authority or automatic succession outcome is implied."},
			{"label": "Refuse Personal Investiture", "sm": 0, "high_throne_decision": "refuse", "note": "Eldar Garamov refused personal investiture despite four formal Electoral recognitions. The recorded votes remain in the historical office ledger; they do not crown him, transfer jurisdiction or select another claimant. The High Throne's next lawful disposition remains unresolved and belongs to player-directed diplomacy and the seven offices, not an automatic succession."}
		]
	}
