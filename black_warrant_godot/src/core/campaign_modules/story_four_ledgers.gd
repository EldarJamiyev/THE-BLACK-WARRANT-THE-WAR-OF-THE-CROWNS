extends RefCounted
## FourLedgers — Archived pre-opening four ledgers story module.

const FOUR_LEDGERS_FIRST_DAY: int = 82
const FOUR_LEDGERS_STAGE_COUNT: int = 3
const FOUR_LEDGERS_CARGO_TONNES: int = 640
const FOUR_LEDGERS_GOLMERE_CARAVAN_BASE_SPEED: float = 0.065
const FOUR_LEDGERS_STAGE_DAYS: Array = [82, 88, 95]
const FOUR_LEDGERS_STAGE_LOCATIONS: Array = ["blackthorne_keep", "krakens_reach", "frostgate"]
const FOUR_LEDGERS_STAGE_CHOICE_IDS: Array = [
	["manifest_joint_audit", "manifest_goldmere_escrow", "manifest_hold"],
	["harbour_neutral_inspection", "harbour_limited_escort", "harbour_suspend_sailing"],
	["settlement_neutral_charter", "settlement_reconciled_fees", "settlement_suspend_skeld"]
]

static func _default_four_ledgers_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": FOUR_LEDGERS_FIRST_DAY, "pending_stage": -1,
		"last_offer_day": 0, "last_resolved_day": 0,
		"manifest_path": "", "harbour_path": "", "settlement_path": "",
		"route_flow": 35, "cargo_pending_t": FOUR_LEDGERS_CARGO_TONNES,
		"delivered_tonnes": 0, "status": "manifest_disputed",
		"choice_history": [], "obligation_ledger": []
	}

static func _sanitize_four_ledgers_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_four_ledgers_state()
	if typeof(raw) != TYPE_DICTIONARY:
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, FOUR_LEDGERS_STAGE_COUNT)
	state["stage"] = stage
	var minimum_offer_day: int = int(FOUR_LEDGERS_STAGE_DAYS[stage]) if stage < FOUR_LEDGERS_STAGE_COUNT else 0
	state["next_offer_day"] = maxi(minimum_offer_day, int(source.get("next_offer_day", minimum_offer_day))) if stage < FOUR_LEDGERS_STAGE_COUNT else 0
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < FOUR_LEDGERS_STAGE_COUNT else -1
	state["route_flow"] = clampi(int(source.get("route_flow", 35)), 0, 100)
	state["cargo_pending_t"] = clampi(int(source.get("cargo_pending_t", FOUR_LEDGERS_CARGO_TONNES)), 0, FOUR_LEDGERS_CARGO_TONNES)
	state["delivered_tonnes"] = clampi(int(source.get("delivered_tonnes", 0)), 0, FOUR_LEDGERS_CARGO_TONNES)
	if int(state["delivered_tonnes"]) == FOUR_LEDGERS_CARGO_TONNES:
		state["cargo_pending_t"] = 0
	var manifest_path: String = str(source.get("manifest_path", ""))
	state["manifest_path"] = manifest_path if manifest_path in ["", "independent_audit", "goldmere_escrow", "held"] else ""
	var harbour_path: String = str(source.get("harbour_path", ""))
	state["harbour_path"] = harbour_path if harbour_path in ["", "neutral_inspection", "limited_escort", "suspended"] else ""
	var settlement_path: String = str(source.get("settlement_path", ""))
	state["settlement_path"] = settlement_path if settlement_path in ["", "neutral_charter", "reconciled_fees", "skeld_suspended"] else ""
	var status: String = str(source.get("status", "manifest_disputed"))
	state["status"] = status if status in ["manifest_disputed", "awaiting_harbour", "awaiting_exchange", "delivered", "held"] else "manifest_disputed"
	if int(state["delivered_tonnes"]) == FOUR_LEDGERS_CARGO_TONNES:
		state["status"] = "delivered"
	var history: Array = []
	var seen_stages: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_stage >= FOUR_LEDGERS_STAGE_COUNT:
				continue
			if event_day < int(FOUR_LEDGERS_STAGE_DAYS[event_stage]) or event_day > cs.campaign_day or seen_stages.has(event_stage):
				continue
			if not (FOUR_LEDGERS_STAGE_CHOICE_IDS[event_stage] as Array).has(choice_id):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - FOUR_LEDGERS_STAGE_COUNT), history.size())
	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var obligation: Dictionary = obligation_v as Dictionary
			var obligation_stage: int = int(obligation.get("stage", -1))
			var holder: String = str(obligation.get("holder", "")).strip_edges()
			var entry: String = str(obligation.get("entry", "")).strip_edges()
			var obligation_day: int = int(obligation.get("day", 0))
			if obligation_stage < 0 or obligation_stage >= stage or obligation_day < int(FOUR_LEDGERS_STAGE_DAYS[obligation_stage]) or obligation_day > cs.campaign_day:
				continue
			if holder.is_empty() or entry.is_empty():
				continue
			obligations.append({"stage": obligation_stage, "day": obligation_day, "holder": holder.substr(0, 72), "entry": entry.substr(0, 240)})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - FOUR_LEDGERS_STAGE_COUNT), obligations.size())
	return state

static func offer_four_ledgers_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.four_ledgers_state.get("stage", 0))
	if int(cs.eighth_measure.get("stage", 0)) < cs.EIGHTH_MEASURE_STAGE_COUNT or int(cs.eighth_measure.get("pending_stage", -1)) >= 0:
		return
	if stage >= FOUR_LEDGERS_STAGE_COUNT or cs.campaign_day < int(cs.four_ledgers_state.get("next_offer_day", FOUR_LEDGERS_FIRST_DAY)):
		return
	if cs.player_location_id != str(FOUR_LEDGERS_STAGE_LOCATIONS[stage]):
		return
	if int(cs.halvar_reckoning.get("pending_stage", -1)) >= 0 or int(cs.valedorn_rivalry.get("pending_stage", -1)) >= 0 or int(cs.black_stair_rivalry.get("pending_stage", -1)) >= 0:
		return
	var pending: int = int(cs.four_ledgers_state.get("pending_stage", -1))
	if (pending >= 0 and (not force_reoffer or pending != stage)) or (not force_reoffer and int(cs.four_ledgers_state.get("last_offer_day", 0)) == cs.campaign_day):
		return
	var dispatch: Dictionary = _build_four_ledgers_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.four_ledgers_state["pending_stage"] = stage
	cs.four_ledgers_state["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)

static func _build_four_ledgers_dispatch(cs: Node, stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	match stage:
		0:
			title = "THE WAR OF THE FOUR LEDGERS · THE ELEVEN-BARGE MANIFEST"
			subtitle = "Campaign Day %d · Blackthorne Keep · 640 tonnes / 11 barges" % cs.campaign_day
			body = "Four sealed records reach Blackthorne. Ordel's River Ledger, held by Jorin Vass, records gauge, toll, custody and dispatch. Dain Orrow, Ordel's champion, has supplied a separately attributed sounding note: every depth must name its bend, hour, method and witness. His river knowledge does not make him River Marshal or certify cargo. Skeld's Convoy Tonnage Ledger, held under Sea-Empress Ysra Hald and High Admiral Hakon Strom, records hulls and declared loads. Mina Pell's corrected manifest and Verena Bargewell's insurance file do not yet reconcile with Countess Elsbeth's Goldmere Grain Writ. Elsbeth is one of Valedorn's Seven Electors; the grain warrant and her vote are separate powers, and neither can certify the receiving weight. The Garamov Reserve Ledger will recognize nothing until authorised carriers receive a weighed, inspected delivery at Frostgate Exchange Yard. The cargo is exactly 640 tonnes across eleven barges: ten at 58 tonnes and Ashen Bell at 60. The Domain imports roughly 35–45 percent of its annual grain, about 2,000–3,100 tonnes; this convoy is approximately 20.6–32 percent of that import stream before inspection or spoilage. A forecast, a warrant, a loaded hold and received stock are four different facts. Hakon's universal Black Certificate would place every major waterway under Skeld inspection; Elsbeth has answered by withholding Skeld-bound Goldmere food warrants. Those clashes descend from the five years and seven months War of the High Pass and the Deep Keel between Empress Yseld Avarenne and Sea-Empress Ysra Hald. Hundreds of Avarrans and hundreds of Skelders were killed before King Aldric III's peace ended the open war months before his death on Campaign Day 1; the names, causes and compensation claims were never reconciled into one reliable return. Aldric's Peace limited Avarran tolls to road services actually used and rejected a Skeld certificate over foreign waterways. Hakon's Black Certificate and Elsbeth's counter-restriction are the later commercial struggle over that boundary. The present cargo is disputed, not lost. Corridor flow: %d/100." % int(cs.four_ledgers_state.get("route_flow", 35))
			choices = [
				{"label": "Fund a Four-Record Manifest and Insurance Audit (−80 SM)", "sm": -80, "required_sm": 80, "four_ledgers_stage": 0, "four_ledgers_choice_id": "manifest_joint_audit", "note": "Four Ledgers · Manifest: funded an independent comparison of the Ordel, Skeld, Goldmere and Garamov records (−80 SM). The 640 tonnes remain pending; no cargo was added to stores."},
				{"label": "Place a Goldmere Release and Carrier Escrow (−220 SM)", "sm": -220, "required_sm": 220, "four_ledgers_stage": 0, "four_ledgers_choice_id": "manifest_goldmere_escrow", "note": "Four Ledgers · Warrant: placed a bounded Goldmere release and authorised-carrier escrow (−220 SM). The shipment remains pending inspection and physical receipt."},
				{"label": "Hold the Manifest; Make No Accusation (No Cost)", "sm": 0, "required_sm": 0, "four_ledgers_stage": 0, "four_ledgers_choice_id": "manifest_hold", "note": "Four Ledgers · Hold: kept the conflicting manifest and warrant open. No cargo, credit, route access or wrongdoing was presumed."}
			]
		1:
			title = "THE WAR OF THE FOUR LEDGERS · THE IRON BOOM CONVOY ENGAGEMENT"
			subtitle = "Campaign Day %d · Kraken's Reach · Armed inspection and pilotage" % cs.campaign_day
			var manifest_line: String = "The first-stage manifest decision is not recorded."
			match str(cs.four_ledgers_state.get("manifest_path", "")):
				"independent_audit":
					manifest_line = "The four-record audit is funded; its copy comparison does not itself release cargo."
				"goldmere_escrow":
					manifest_line = "Goldmere's limited release escrow is funded; the receiving receipt is still outstanding."
				"held":
					manifest_line = "The original manifest remains held without an allegation of fraud."
			body = "%s At Kraken's Reach, Hakon Strom has raised the mechanically operated Iron Boom and demands the Skeld Black Certificate for commercial vessels on every major waterway. The demand revives the argument that ended the War of the High Pass and the Deep Keel: five years and seven months of conflict between Empress Yseld Avarenne's Avarra and Ysra Hald's Skeld ended by King Aldric III's armistice, not by either side abandoning its jurisdiction. Aldric's Peace left posted Avarran tolls lawful only for a road service actually used; it did not let Skeld inspect foreign waters or charge a toll on cargo still at sea. Hakon calls his certificate a common safeguard against blockades and piracy; other sovereigns see a single admiralty claiming authority over their waters. Ysra remains Skeld's sovereign, while Avarran pass law remains under Yseld and its charters. Freya Skarsdottir's repair list distinguishes registered hulls from seaworthy ships, while Eira Hald's pilot soundings do not match every clean chart. The 420 Chain Guard and 280 Greywake Boarding Company are present, but a muster is not proof that every marine is fit or every ship ready. Haakon Greywake, Skeld's champion, keeps a separate account of crew risk and the cargo sacrifice; he is not High Admiral Hakon Strom, does not command the 280 marines by his champion title and cannot decide the insurer's general-average claim. An armed boarding dispute has already cost lives during the long cold war. The current tide window is narrow; no report alone proves piracy, sabotage or lawful seizure. The convoy's insurer has reserved its position on general-average expenses; no claim is paid merely by being entered. Corridor flow: %d/100. Choose a bounded inspection, a costly limited escort, or a suspension until hull, crew and tide records agree." % [manifest_line, int(cs.four_ledgers_state.get("route_flow", 35))]
			choices = [
				{"label": "Accept an Independent Pilot, Hull and Cargo Inspection (−120 SM)", "sm": -120, "required_sm": 120, "four_ledgers_stage": 1, "four_ledgers_choice_id": "harbour_neutral_inspection", "note": "Four Ledgers · Kraken's Reach: funded independent pilot, hull and cargo inspection (−120 SM); Skeld retains no exclusive right to certify foreign waters."},
				{"label": "Arrange a Limited Commercial Escort; Contest the Monopoly (−260 SM)", "sm": -260, "required_sm": 260, "four_ledgers_stage": 1, "four_ledgers_choice_id": "harbour_limited_escort", "note": "Four Ledgers · Kraken's Reach: funded a limited commercial escort and formally contested exclusive Skeld inspection (−260 SM). This is not a Garamov troop deployment or declaration of war."},
				{"label": "Suspend Sailing Until the Tide and Repair Returns Reconcile", "sm": 0, "required_sm": 0, "four_ledgers_stage": 1, "four_ledgers_choice_id": "harbour_suspend_sailing", "note": "Four Ledgers · Kraken's Reach: sailing was suspended pending independent pilot and repair evidence. The delay costs time; no vessel is declared captured or lost."}
			]
		2:
			title = "THE WAR OF THE FOUR LEDGERS · THE FOUR SIGNATURES"
			subtitle = "Campaign Day %d · Frostgate Exchange Yard · Outside the Domain boundary" % cs.campaign_day
			var harbour_line: String = "No harbour decision is recorded."
			match str(cs.four_ledgers_state.get("harbour_path", "")):
				"neutral_inspection":
					harbour_line = "An independent pilot, hull and cargo inspection is on file."
				"limited_escort":
					harbour_line = "A limited commercial escort was funded; no Domain soldiers were dispatched."
				"suspended":
					harbour_line = "Sailing was suspended; the delay and berth costs remain part of the account."
			body = "Current Goldmere–Frostgate corridor flow: %d/100. At Frostgate Exchange Yard, outside the closed Domain frontier, the eleven barges can be transferred only through measured bays, inspected cargo and authorised Domain carriers. Verena Bargewell's insurer invokes general average for the extraordinary voyage expense; the captains insist that a saved hull does not settle who ordered the sacrifice. The manifest declares 640 tonnes; the receiving weight, condition and signed delivery receipt remain separate facts. Outside officials do not gain entry to internal roads, and a commercial charter does not grant military passage. King Aldric III's armistice — remembered as Aldric's Peace — stopped the general armed contest after five years and seven months, months before his death on Campaign Day 1. It left Avarran road tolls tied to services actually used and denied Skeld universal inspection rights; it did not erase the later Skeld food restriction, old claims or the need for a successor guarantee. The present convoy follows the existing Goldmere–Greybridge–Frostgate land leg; this settlement neither opens an Avarran pass nor adjudicates a pass lord's separate charter. Eldar convenes the receiving authorities and the wider sovereign witnesses; he can guarantee the Domain's side of the handover, not command the other crowns. The other sovereigns have joined this narrow settlement because none can safely let either universal naval inspection or retaliatory food denial become a continental rule. %s Select the neutral charter, pay the reconciled claims in full, or suspend Skeld convoy privileges." % [int(cs.four_ledgers_state.get("route_flow", 35)), harbour_line]
			choices = [
				{"label": "Sign the Neutral Four-Party Charter; Release Measured Cargo (−120 SM)", "sm": -120, "required_sm": 120, "four_ledgers_stage": 2, "four_ledgers_choice_id": "settlement_neutral_charter", "note": "Four Ledgers · Frostgate: the neutral four-party charter was signed; all eleven barges were weighed and the inspected 640 tonnes were received at Frostgate Exchange Yard (+640 t grain, −120 SM). Trade access is not Domain entry."},
				{"label": "Pay Reconciled Fees, Insurance and Crew Claims (−350 SM)", "sm": -350, "required_sm": 350, "four_ledgers_stage": 2, "four_ledgers_choice_id": "settlement_reconciled_fees", "note": "Four Ledgers · Frostgate: reconciled fees, insurance and crew claims were paid (−350 SM); the inspected 640 tonnes were received at Frostgate Exchange Yard (+640 t grain). No unpaid claim is silently forgiven."},
				{"label": "Suspend Skeld Convoy Privileges; Keep Cargo Held", "sm": 0, "required_sm": 0, "four_ledgers_stage": 2, "four_ledgers_choice_id": "settlement_suspend_skeld", "note": "Four Ledgers · Frostgate: Skeld convoy privileges were suspended. The corridor remains impaired and all 640 tonnes remain undelivered; no food was added to the Domain stores."}
			]
	return {"id": "four_ledgers_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

static func _can_resolve_four_ledgers_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("four_ledgers_stage", -1))
	if stage < 0 or stage >= FOUR_LEDGERS_STAGE_COUNT:
		return false
	if stage != int(cs.four_ledgers_state.get("stage", 0)) or stage != int(cs.four_ledgers_state.get("pending_stage", -1)):
		return false
	var choice_id: String = str(choice.get("four_ledgers_choice_id", ""))
	if not (FOUR_LEDGERS_STAGE_CHOICE_IDS[stage] as Array).has(choice_id):
		return false
	var expected_cost: int = 0
	match choice_id:
		"manifest_joint_audit": expected_cost = 80
		"manifest_goldmere_escrow": expected_cost = 220
		"harbour_neutral_inspection": expected_cost = 120
		"harbour_limited_escort": expected_cost = 260
		"settlement_neutral_charter": expected_cost = 120
		"settlement_reconciled_fees": expected_cost = 350
	if int(choice.get("required_sm", -1)) != expected_cost or int(choice.get("sm", 0)) != -expected_cost:
		return false
	return cs.treasury_sm >= expected_cost

static func _resolve_four_ledgers_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("four_ledgers_stage", -1))
	var choice_id: String = str(choice.get("four_ledgers_choice_id", ""))
	if stage < 0 or stage >= FOUR_LEDGERS_STAGE_COUNT:
		return
	var history: Array = cs.four_ledgers_state.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.four_ledgers_state["choice_history"] = history.slice(maxi(0, history.size() - FOUR_LEDGERS_STAGE_COUNT), history.size())
	var holder: String = ""
	var obligation: String = ""
	match stage:
		0:
			match choice_id:
				"manifest_joint_audit":
					cs.four_ledgers_state["manifest_path"] = "independent_audit"
					cs.four_ledgers_state["route_flow"] = clampi(int(cs.four_ledgers_state.get("route_flow", 35)) + 8, 0, 100)
					holder = "Mina Pell and Verena Bargewell"
					obligation = "Return the four original ledgers and insurance terms for independent comparison; 640 tonnes remain pending."
				"manifest_goldmere_escrow":
					cs.four_ledgers_state["manifest_path"] = "goldmere_escrow"
					cs.four_ledgers_state["route_flow"] = clampi(int(cs.four_ledgers_state.get("route_flow", 35)) + 15, 0, 100)
					holder = "Countess Elsbeth of Goldmere"
					obligation = "Hold the release warrant and carrier escrow to measured delivery; no stock is received early."
				"manifest_hold":
					cs.four_ledgers_state["manifest_path"] = "held"
					cs.four_ledgers_state["route_flow"] = clampi(int(cs.four_ledgers_state.get("route_flow", 35)) - 5, 0, 100)
					holder = "Blackthorne receiving office"
					obligation = "Preserve conflicting originals without an accusation; route delay and cargo risk remain open."
			cs.four_ledgers_state["status"] = "awaiting_harbour"
		1:
			match choice_id:
				"harbour_neutral_inspection":
					cs.four_ledgers_state["harbour_path"] = "neutral_inspection"
					cs.four_ledgers_state["route_flow"] = clampi(int(cs.four_ledgers_state.get("route_flow", 35)) + 15, 0, 100)
					holder = "Eira Hald and Freya Skarsdottir"
					obligation = "Compare original soundings, hull repairs and crew readiness; an inspection certificate is not a sovereignty grant."
				"harbour_limited_escort":
					cs.four_ledgers_state["harbour_path"] = "limited_escort"
					cs.four_ledgers_state["route_flow"] = clampi(int(cs.four_ledgers_state.get("route_flow", 35)) + 8, 0, 100)
					holder = "Verena Bargewell and the licensed captains"
					obligation = "Limit the escort to the contracted convoy; no Domain troop transfer or general declaration of war is authorized."
				"harbour_suspend_sailing":
					cs.four_ledgers_state["harbour_path"] = "suspended"
					cs.four_ledgers_state["route_flow"] = clampi(int(cs.four_ledgers_state.get("route_flow", 35)) - 20, 0, 100)
					holder = "Skeld harbour office"
					obligation = "Keep the convoy berthed until pilot, repair and tide evidence agrees; no capture or cargo loss is presumed."
			cs.four_ledgers_state["status"] = "awaiting_exchange"
		2:
			match choice_id:
				"settlement_neutral_charter":
					cs.four_ledgers_state["settlement_path"] = "neutral_charter"
					cs.four_ledgers_state["route_flow"] = clampi(int(cs.four_ledgers_state.get("route_flow", 35)) + 25, 0, 100)
					holder = "Ordel, Skeld, Goldmere and the Garamov receiving office"
					obligation = "Neutral inspection replaces exclusive naval certification; contracted civilian grain moves only on a measured receipt."
					cs.winter_grain_t += FOUR_LEDGERS_CARGO_TONNES
					cs.four_ledgers_state["delivered_tonnes"] = FOUR_LEDGERS_CARGO_TONNES
					cs.four_ledgers_state["cargo_pending_t"] = 0
					cs.four_ledgers_state["status"] = "delivered"
				"settlement_reconciled_fees":
					cs.four_ledgers_state["settlement_path"] = "reconciled_fees"
					cs.four_ledgers_state["route_flow"] = clampi(int(cs.four_ledgers_state.get("route_flow", 35)) + 35, 0, 100)
					holder = "Verena Bargewell, the licensed captains and Goldmere warrant office"
					obligation = "Reconciled freight, insurance and crew claims are paid; no disputed loss is erased by a general release."
					cs.winter_grain_t += FOUR_LEDGERS_CARGO_TONNES
					cs.four_ledgers_state["delivered_tonnes"] = FOUR_LEDGERS_CARGO_TONNES
					cs.four_ledgers_state["cargo_pending_t"] = 0
					cs.four_ledgers_state["status"] = "delivered"
				"settlement_suspend_skeld":
					cs.four_ledgers_state["settlement_path"] = "skeld_suspended"
					cs.four_ledgers_state["route_flow"] = clampi(int(cs.four_ledgers_state.get("route_flow", 35)) - 25, 0, 100)
					holder = "Four-party commission"
					obligation = "Skeld convoy privileges are suspended; all 640 tonnes remain held and no grain is credited to stores."
					cs.four_ledgers_state["status"] = "held"
	var obligation_ledger: Array = cs.four_ledgers_state.get("obligation_ledger", []) as Array
	obligation_ledger.append({"stage": stage, "day": cs.campaign_day, "holder": holder, "entry": obligation})
	cs.four_ledgers_state["obligation_ledger"] = obligation_ledger.slice(maxi(0, obligation_ledger.size() - FOUR_LEDGERS_STAGE_COUNT), obligation_ledger.size())
	cs.four_ledgers_state["stage"] = stage + 1
	cs.four_ledgers_state["pending_stage"] = -1
	cs.four_ledgers_state["last_resolved_day"] = cs.campaign_day
	cs.four_ledgers_state["next_offer_day"] = FOUR_LEDGERS_STAGE_DAYS[stage + 1] if stage + 1 < FOUR_LEDGERS_STAGE_COUNT else 0
	_apply_four_ledgers_route_flow(cs)

static func _apply_four_ledgers_route_flow(cs: Node) -> void:
	if cs.party_manager == null:
		return
	var flow: int = clampi(int(cs.four_ledgers_state.get("route_flow", 35)), 0, 100)
	for party: Dictionary in cs.party_manager.parties:
		if str(party.get("id", "")) != "caravan_goldmere_grain":
			continue
		# This is the existing land-side Goldmere -> Greybridge -> Frostgate grain carrier.
		# Port/inspection policy throttles its road-leg throughput; no route edge or party is created.
		party["four_ledgers_base_speed"] = FOUR_LEDGERS_GOLMERE_CARAVAN_BASE_SPEED
		party["four_ledgers_route_flow"] = flow
		party["four_ledgers_corridor_status"] = "held" if flow == 0 else ("restricted" if flow < 70 else "open")
		party["speed"] = FOUR_LEDGERS_GOLMERE_CARAVAN_BASE_SPEED * float(flow) / 100.0
		return
