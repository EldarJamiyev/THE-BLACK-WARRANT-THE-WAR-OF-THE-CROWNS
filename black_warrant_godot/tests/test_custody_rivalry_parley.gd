extends GutTest
## The pre-death Kerran–Odran–Serella dispute is explored through existing character parley.
## It must not create a new campaign chain, reveal Kerran's private copy or mutate campaign resources.

func test_custody_rivalry_parley_preserves_each_office_and_campaign_state() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	var electors_before: int = CampaignState.electors_pledged
	var trust_before: Dictionary = CampaignState.character_trust.duplicate(true)

	var kerran: Dictionary = Vault.characters_by_id.get("kerran_vale", {}) as Dictionary
	var odran: Dictionary = Vault.characters_by_id.get("odran_voss", {}) as Dictionary
	var serella: Dictionary = Vault.characters_by_id.get("serella_garamov", {}) as Dictionary
	assert_false(kerran.is_empty(), "Kerran must remain an existing canonical character.")
	assert_false(odran.is_empty(), "Odran must remain an existing canonical character.")
	assert_false(serella.is_empty(), "Serella must remain an existing canonical character.")

	var general_question: String = "How do you handle the unobserved handover?"
	var k_reply: String = CampaignState.generate_offline_parley_reply(kerran, general_question, "custody_rivalry")
	assert_true(k_reply.to_lower().contains("unobserved"), "Kerran must refuse to certify a handover he did not observe.")
	assert_true(k_reply.to_lower().contains("not proof"), "A custody gap must not become a finding of forgery or guilt.")
	assert_false(k_reply.to_lower().contains("private working copy"), "Kerran's private copy must not leak through ordinary parley.")

	var field_reply: String = CampaignState.generate_offline_parley_reply(odran, "What can you say about the Field Names Ledger?", "custody_rivalry")
	assert_true(field_reply.to_lower().contains("fragment"), "Odran must preserve the ledger's incomplete status.")
	assert_true(field_reply.to_lower().contains("source"), "Odran must preserve source protection.")
	assert_false(field_reply.to_lower().contains("carrier's name"), "Odran must not disclose a protected carrier identity.")

	var compact_reply: String = CampaignState.generate_offline_parley_reply(odran, "What about the erased Compact clause?", "custody_rivalry")
	assert_true(compact_reply.to_lower().contains("copy"), "The Compact discussion must distinguish copies from originals.")
	assert_true(compact_reply.to_lower().contains("corrobor"), "A repeated copy cannot become independent corroboration.")

	var serella_reply: String = CampaignState.generate_offline_parley_reply(serella, "Why do you support Odran?", "custody_rivalry")
	assert_true(serella_reply.to_lower().contains("support odran openly"), "Serella's support must be public, not implied or secret.")
	assert_true(serella_reply.to_lower().contains("security officers"), "Her assistance must respect the established guard and security remit.")
	assert_true(serella_reply.to_lower().contains("treasury"), "She must not assume the Treasurer's spending authority.")

	var prior_rivalry: Dictionary = CampaignState.rivalry_state.duplicate(true)
	CampaignState.rivalry_state["odran_nhal_response"] = "sealed_audit"
	var old_odran_reply: String = CampaignState.generate_offline_parley_reply(odran, "The same source twice", "odran_nhal_rivalry")
	assert_true(old_odran_reply.to_lower().contains("same origin") or old_odran_reply.to_lower().contains("independent source"), "The existing Odran–Nhal parley route must remain intact.")
	CampaignState.rivalry_state = prior_rivalry

	var private_copy_reply: String = CampaignState.generate_offline_parley_reply(kerran, "What is in your private copy?", "custody_rivalry")
	assert_false(private_copy_reply.to_lower().contains("private working copy"), "Kerran must not disclose the private copy without an in-world disclosure path.")
	assert_false(private_copy_reply.to_lower().contains("unregistered copy"), "The private-copy secret must remain gated.")

	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	assert_eq(CampaignState.electors_pledged, electors_before)
	assert_eq(CampaignState.character_trust, trust_before)
	assert_eq(CampaignState.serialize_state(), backup, "Historical parley must not create a new campaign event or save field.")
	assert_gte(CampaignState.SAVE_VERSION, 6, "The historical dialogue integration must not require a save migration.")
