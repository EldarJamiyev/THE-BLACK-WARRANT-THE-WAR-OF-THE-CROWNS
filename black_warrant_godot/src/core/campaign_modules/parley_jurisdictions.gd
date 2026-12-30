extends RefCounted
## ParleyJurisdictions — Canonical character jurisdictions & winter ledger note.

static func get_character_jurisdiction(char_id: String) -> String:
	match char_id:
		"garran_holt": return "Keep operations, civilian access, keys, household schedules and maintenance. Mathias keeps the service roll; Garran approves. No Banner, treasury, court or medical command."
		"mathias_wrenford": return "Service roll, attendance, shifts, handovers and requisitions. Records are not approvals; cannot command staff, certify stores or spend."
		"mistress_elowen": return "Banner institutional medicine, battlefield triage, evacuation and complex infirmary care. Isolde is Resident Physician for routine household care."
		"isolde_fenwick": return "House Garamov Resident Physician for routine, preventive and continuing household care. Elowen leads Banner institutional medicine and battlefield triage."
		"seraphine_ashford": return "Internal command of the heavy/shock cavalry company: discipline, preparation and tactical execution. Roderic commands the cavalry arm; Aldwin directs field deployment."
		"roderic_vale": return "Banner cavalry arm command and mounted readiness. Aldwin retains Field Marshal deployment; Seraphine commands her company internally."
		"ysabet_marlowe": return "House treasury, expenditure approval, allocations and reserves. Benedict executes individual Banner payroll inside one approved allocation."
		"benedict_crownhall": return "Verified Banner muster and individual payroll execution, receipts and arrears. Ysabet controls treasury allocation; no reallocation or household purchasing."
		"gareth_blackthorn": return "Individual practical Banner martial instruction, weapons proficiency, sparring and initial martial assessment. Aldwin owns collective field drills and formation readiness; Edran owns Academy curriculum and formal examinations."
		"edran_thalen": return "Academy curriculum, formal instruction, examinations and qualifications at Blackthorne Ward. Gareth runs practical Banner martial drills."
		"hadrik_stonehand": return "Specialist forge fabrication, manufacture and metal repair. Corvin controls central armory custody, inspection, issue and serviceability records."
		"corvin_steelwright": return "Banner armory inventory, custody, issue, return and serviceability. Hadrik does forge work; there is one 40-person armoury/repair allocation."
		"cedric_ravenshield": return "Senior command continuity and lawful second-in-command delegation. Aldwin remains Field Marshal; Cedric does not displace him or Eldar."
		"aldwin_crowe": return "Field Marshal responsible for Banner field formations, collective unit drills, muster readiness and deployment within Eldar's mission. Gareth owns individual martial instruction; Cedric preserves senior command continuity."
		"alistair_penrose": return "Authentication, seals and authorized House instruments. Serella verifies dynastic facts; Lucien advises political terms."
		"serella_garamov": return "Dynastic Register, lineage and succession evidence. Alistair authenticates formal seals; Lucien advises on political terms."
		"lucien_veyne": return "Strategic synthesis, political assessment and negotiated terms. Odran owns human-source operations and counterintelligence; Torren owns field scouting and physical courier escort. Lucien does not run either collection group."
		"odran_voss": return "Human-source collection, informant reliability, source protection, authentication of source provenance and message chains, and operational counterintelligence; not physical courier escort. Torren owns field scouts, physical route security and courier escort; Lucien analyses reports strategically."
		"torren_reed": return "Field scouts, direct observation of terrain, routes, tracks and visible movement, plus physical route security and courier escort. Odran authenticates source provenance and handles informants; Lucien synthesizes reports."
		"garrick_morn": return "Banner offence investigation, military evidence and custody. Halric independently adjudicates High Court matters."
		"halric_sorne": return "Independent High Court jurisdiction, admissibility, findings and remedies. Garrick investigates Banner offences; Halric does not direct that investigation."
		"hugh_fenmere": return "Rural estates, tenants, rents, crops and harvests. Ysabet reviews revenue; Garran coordinates household deliveries. Hugh does not run private stables."
		"tristan_valehart": return "House Garamov private stables, riding mounts, breeding and equine care. Harlan handles Banner campaign transport; Tristan does not command cavalry."
		"beatrice_fenwick": return "Formal household protocol: precedence, introductions, seating, receptions and ceremony sequence."
		"ysoria_vale": return "Private literary companionship, reading, cultural conversation and intellectual company; not official records or protocol."
		"nella_reed": return "Practical personal attendance and daily routine; not clinical decisions, formal protocol or literary programming."
		"malcolm_greymark": return "Domain territorial and estate forces within the existing establishment; not Banner command or the family's close-protection detail."
		"roland_ashcombe": return "Assigned family close-protection detail for Eldar, Serella and the immediate household; not territorial garrison command."
		"togrul_garamov": return "Eldar's personal household champion, not a Banner officer or garrison commander. Directed personal loyalty remains 100/100."
		"edric_stoneward": return "Banner field and siege engineering, sappers, earthworks and campaign bridges; not Deep Reach or Keep facilities maintenance."
		"korvin_varga": return "Lawful five-stratum Deep Reach subsurface engineering and survey under Eldar's writ; not Banner field engineering."
		"dorrik_vask": return "Ironvein mining, smelting and foundry guild production; not treasury, military works or finished weapon fabrication."
		"harlan_wycliffe": return "Banner quartermaster stores, campaign transport, pack capacity and Great Survey custody; not private stables or Deep Reach engineering."
		"cassian_garamov": return "Private court introductions and personal messages only; no formal envoy appointment, state negotiation, safe conduct or authority to bind the House. Eveline Rosenthal is Principal Envoy."
		"darian_garamov": return "Acknowledged son and family member, not an office-holder; no automatic succession claim. Serella remains established heir."
		"eveline_rosenthal": return "Formal Principal Envoy authority. Cassian's private introduction is not an authorized negotiation or sealed agreement."
		_:
			return ""

static func _winter_ledger_parley_note(cs: Node, char_id: String) -> String:
	if cs.winter_ledger_choice.is_empty():
		return ""
	if cs.winter_ledger_followup_resolved:
		match cs.winter_ledger_choice:
			"reweigh":
				match char_id:
					"mathias_wrenford": return " The independent count is entered beside my original roll; the eleven-sack variance is confirmed, but its cause remains unknown."
					"garran_holt": return " The witnessed count is entered; no finding identifies a culprit or authorizes an accusation."
					"ysabet_marlowe": return " The 12 SM count fee is closed in the treasury record; no grain purchase or delivery was made."
			"reserve_order":
				match char_id:
					"mathias_wrenford": return " I recorded the inspected two-tonne delivery only after the store hands signed its receipt."
					"garran_holt": return " The inspected two-tonne delivery is now physically in store; its receipt does not resolve the earlier variance."
					"ysabet_marlowe": return " The 18 SM reserve order is closed against a received two-tonne delivery; the original variance remains separate."
			"hold":
				match char_id:
					"mathias_wrenford": return " The original and current entries remain side by side; the provisional account is still open and no cause is established."
					"garran_holt": return " No independent inspection took place; the account remains provisional and the store was not adjusted."
	match cs.winter_ledger_choice:
		"reweigh":
			match char_id:
				"mathias_wrenford": return " The independent reweigh was commissioned; until its result is received, the discrepancy is unproven and no culprit is named."
				"garran_holt": return " The witnessed recount was authorized; access and physical count are my responsibility, not Mathias's ledger authority."
				"ysabet_marlowe": return " The treasury authorized 12 SM for independent reweighing; no purchase or grain delivery is implied."
				"benedict_crownhall": return " This household audit did not draw on Banner payroll; my muster and disbursement records remain separate."
				"hugh_fenmere": return " The estate yield estimate remains separate from Blackthorne's physical stores."
		"reserve_order":
			match char_id:
				"mathias_wrenford": return " The two-tonne reserve order is recorded as an order, not received stock."
				"garran_holt": return " The order is not a delivery; the store is not replenished until cargo is received and checked."
				"ysabet_marlowe": return " The treasury authorized 18 SM for the two-tonne reserve order; delivery remains pending."
				"benedict_crownhall": return " The reserve order is outside the Banner payroll roll; no military wage allocation was redirected."
				"hugh_fenmere": return " The estate yield estimate is not proof that the ordered cargo reached the Keep."
		"hold":
			match char_id:
				"mathias_wrenford": return " The account remains provisional; I have not changed the discrepancy entry or assigned blame."
				"garran_holt": return " The discrepancy remains open; the store record is not a completed recount."
				"ysabet_marlowe": return " No immediate expenditure was authorized; the treasury has not booked a purchase."
				"benedict_crownhall": return " No Banner payroll funds were touched by the provisional household account."
				"hugh_fenmere": return " The estate harvest projection remains distinct from the unresolved Keep tally."
	return ""
