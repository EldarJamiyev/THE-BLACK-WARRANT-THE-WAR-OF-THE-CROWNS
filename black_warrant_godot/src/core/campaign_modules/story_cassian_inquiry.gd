extends RefCounted
## StoryCassianInquiry — Archived pre-opening Cassian inquiry evidence module.

const CASSIAN_EVIDENCE_PROVENANCE: Dictionary = {
	"factor_account_ledger": "Merchant-factor original account ledger cross-checked against a separately retained notarial duplicate; four promissory notes and their 4,200 SM total match.",
	"carrier_correspondence_copy": "A carrier's separately retained dispatch copy was matched to the independent gate-stamp register and the dated receipt sequence."
}
const CASSIAN_EVIDENCE_CONFIDENCE: Dictionary = {
	"factor_account_ledger": 0.80,
	"carrier_correspondence_copy": 0.78
}

static func _offer_cassian_inquiry_dispatch(cs: Node) -> void:
	if has_cassian_inquiry_access(cs):
		return
	var offered_days: Array = cs.cassian_inquiry.get("offered_days", []) as Array
	if offered_days.has(cs.campaign_day):
		return
	offered_days.append(cs.campaign_day)
	cs.cassian_inquiry["offered_days"] = offered_days
	cs.speed = 0
	cs.dispatch_offered.emit({
		"id": "sealed_commercial_inquiry",
		"title": "SEALED COMMERCIAL RECORDS · INDEPENDENT VERIFICATION",
		"subtitle": "Campaign Day %d · Separate Merchant and Carrier Custody" % cs.campaign_day,
		"body": "Two commercial records have surfaced through separate custodians: a merchant-factor account ledger and a carrier's retained correspondence copy. Their dates and marks may be relevant to a private household matter, but neither record alone identifies a responsible person or proves wrongdoing. You may pay for independent authentication of either original. A verified entry is kept under sovereign seal; it does not become a public accusation or a Chronicle finding.",
		"choices": _build_cassian_inquiry_choices(cs)
	})

static func _build_cassian_inquiry_choices(cs: Node) -> Array:
	var choices: Array = []
	var existing: Dictionary = {}
	for record_v: Variant in _get_verified_cassian_evidence(cs):
		var record: Dictionary = record_v as Dictionary
		existing[str(record.get("kind", ""))] = true
	if not existing.has("factor_account_ledger") and cs.treasury_sm >= 12:
		choices.append({
			"label": "Authenticate the Four-Note Factor Ledger (-12 SM)",
			"sm": -12,
			"cassian_evidence": {
				"kind": "factor_account_ledger",
				"provenance": str(CASSIAN_EVIDENCE_PROVENANCE["factor_account_ledger"]),
				"confidence": float(CASSIAN_EVIDENCE_CONFIDENCE["factor_account_ledger"]),
				"verified": true
			},
			"note": "An independently held merchant-factor record was authenticated and placed under sovereign seal. No public finding or accusation was issued."
		})
	if not existing.has("carrier_correspondence_copy") and cs.treasury_sm >= 16:
		choices.append({
			"label": "Authenticate the Carrier's Correspondence Copy (-16 SM)",
			"sm": -16,
			"cassian_evidence": {
				"kind": "carrier_correspondence_copy",
				"provenance": str(CASSIAN_EVIDENCE_PROVENANCE["carrier_correspondence_copy"]),
				"confidence": float(CASSIAN_EVIDENCE_CONFIDENCE["carrier_correspondence_copy"]),
				"verified": true
			},
			"note": "A separately preserved carrier record was authenticated and placed under sovereign seal. Its meaning remains private and no public finding was issued."
		})
	choices.append({
		"label": "Defer the Inquiry · Make No Accusation",
		"note": "The commercial inquiry remains unresolved. No private conclusion is entered and no person is accused."
	})
	return choices

static func _get_verified_cassian_evidence(cs: Node) -> Array:
	var valid: Array = []
	var seen_kinds: Dictionary = {}
	var seen_provenance: Dictionary = {}
	var stored: Array = cs.cassian_inquiry.get("evidence", []) as Array
	for record_v: Variant in stored:
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		var kind: String = str(record.get("kind", "")).strip_edges()
		var provenance: String = str(record.get("provenance", "")).strip_edges()
		if not CASSIAN_EVIDENCE_PROVENANCE.has(kind) or provenance != str(CASSIAN_EVIDENCE_PROVENANCE.get(kind, "")):
			continue
		if not bool(record.get("verified", false)) or not is_equal_approx(float(record.get("confidence", 0.0)), float(CASSIAN_EVIDENCE_CONFIDENCE.get(kind, 0.0))):
			continue
		var recorded_day: int = int(record.get("recorded_day", 0))
		if recorded_day < 1 or recorded_day > cs.campaign_day:
			continue
		if seen_kinds.has(kind) or seen_provenance.has(provenance):
			continue
		seen_kinds[kind] = true
		seen_provenance[provenance] = true
		valid.append(record)
	return valid

static func cassian_inquiry_evidence_count(cs: Node) -> int:
	return _get_verified_cassian_evidence(cs).size()

static func has_cassian_inquiry_access(cs: Node) -> bool:
	return cassian_inquiry_evidence_count(cs) >= 2

static func record_cassian_evidence(cs: Node, kind: String, provenance: String, confidence: float, verified: bool) -> bool:
	var clean_kind: String = kind.strip_edges()
	var clean_provenance: String = provenance.strip_edges()
	if not CASSIAN_EVIDENCE_PROVENANCE.has(clean_kind) or clean_provenance != str(CASSIAN_EVIDENCE_PROVENANCE.get(clean_kind, "")):
		return false
	if not verified or not is_equal_approx(confidence, float(CASSIAN_EVIDENCE_CONFIDENCE.get(clean_kind, 0.0))):
		return false
	for record_v: Variant in _get_verified_cassian_evidence(cs):
		var record: Dictionary = record_v as Dictionary
		if str(record.get("kind", "")) == clean_kind or str(record.get("provenance", "")) == clean_provenance:
			return false
	var stored: Array = cs.cassian_inquiry.get("evidence", []) as Array
	stored.append({
		"kind": clean_kind,
		"provenance": clean_provenance,
		"confidence": clampf(confidence, 0.0, 1.0),
		"verified": true,
		"recorded_day": cs.campaign_day
	})
	cs.cassian_inquiry["evidence"] = stored
	cs.add_chronicle("An independent commercial record was authenticated and placed under sovereign seal; no public finding was issued.")
	cs.state_changed.emit()
	return true

static func get_cassian_confidential_summary(cs: Node) -> String:
	if not has_cassian_inquiry_access(cs):
		return ""
	return "TWO-SOURCE FINDING — PRIVATE SOVEREIGN ACCESS ONLY. The authenticated merchant-factor ledger and independently retained carrier correspondence establish a joint-and-several surety arrangement connected to a Valedorn autumn wool-and-grain venture: four promissory instruments, 4,200 SM in total, after the early Blackfen freeze and partner defaults. Master Severic Nhal acquired the notes at face value and offered to hold them without interest or court presentation in return for selected commercial letters covering household schedules, moods and grain-import timings. The first two of the four instruments total 2,100 SM and were scheduled for presentation within thirty days of Nhal's pre-campaign notice unless extended by timely correspondence; this is half the total obligation, not a separate fifth note or a finding that all 4,200 SM had matured. Cassian's attempted redemption through Factor Hollen's Rimegate wool channel did not produce hard silver: forty-two bales remained in the dry loft while clearing paper was offered in place of liquid coin. Separately, the July council record shows Cassian warning Blackthorne about Factor Merrin's Blackfen clearing-house liquidity crisis; the warning saved 12,000 SM and helped protect the existing 1,900-tonne winter reserve. Merrin's collapse is a distinct commercial risk, not proof that Merrin was Nhal's agent or one of the surety creditors. These records establish financial pressure and a compromised information channel; they do not prove Cassian intended the ruin of House Garamov, that he commanded the Veiled Court, that Nhal directs its whole hierarchy, or that every later security failure came from this channel. This is not a confession, treason bar or High Court judgment; confrontation and remedy remain separate decisions."

static func _cassian_inquiry_parley_reply(cs: Node) -> String:
	if not has_cassian_inquiry_access(cs):
		return "Cassian studies the wording before answering: \"A family name can be damaged by a careless inference. Bring an authenticated record, not a repeated tale, and I will answer what the evidence actually proves.\""
	return "Cassian looks from the two authenticated records to the sealed note. \"The figures are right: four instruments, 4,200 marks. The first pair—2,100—reaches presentation within thirty days unless it is extended. I thought the wool would clear through Rimegate; Hollen's paper never became the hard silver I needed, and the forty-two bales stayed in the loft. My warning about Merrin was separate. I told the council the Blackfen house was short of liquidity; that protected twelve thousand marks and the winter grain. It does not erase the letters I sent Nhal, and I will not pretend Merrin was part of that bargain.\" He does not offer a sworn confession or ask the House to decide the remedy before the evidence is examined."
