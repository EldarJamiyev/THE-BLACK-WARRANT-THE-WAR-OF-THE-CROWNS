class_name SettlementMarketUI
extends VBoxContainer
## SettlementMarketUI — Regional Supply-and-Demand Market UI for all 120 settlements.
## Displays dynamic prices, scarcity tags, best arbitrage destination hints, workshops, and trade caravans.

var _settlement_id: String = "blackthorne_keep"
var _lbl_status: Label = null
var _rows_box: VBoxContainer = null
var _ws_opt: OptionButton = null

func setup(settlement_id: String) -> void:
	_settlement_id = settlement_id if Vault.settlements_by_id.has(settlement_id) else "blackthorne_keep"
	if _rows_box != null:
		refresh()

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 10)

	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(sheet)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 8)
	sheet.add_child(vb)

	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	var s_rec: Dictionary = Vault.settlements_by_id.get(_settlement_id, {"name": _settlement_id}) as Dictionary
	hdr.configure("%s · REGIONAL MARKET" % str(s_rec.get("name", _settlement_id)).to_upper(), "SUPPLY-AND-DEMAND PRICING · WORKSHOPS · TRADE CARAVANS", true)

	_lbl_status = Label.new()
	_lbl_status.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_lbl_status, 13, UITokens.INK_DARK)
	vb.add_child(_lbl_status)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(scroll)
	_rows_box = VBoxContainer.new()
	_rows_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_rows_box.add_theme_constant_override("separation", 5)
	scroll.add_child(_rows_box)

	var foot := HBoxContainer.new()
	foot.add_theme_constant_override("separation", 8)
	vb.add_child(foot)

	_ws_opt = OptionButton.new()
	_ws_opt.custom_minimum_size = Vector2(210, 34)
	for wk: Variant in EconomySim.WORKSHOP_TYPES.keys():
		var wdef: Dictionary = EconomySim.WORKSHOP_TYPES[str(wk)] as Dictionary
		_ws_opt.add_item("%s (%d SM)" % [str(wdef["name"]), int(wdef["cost_sm"])])
		_ws_opt.set_item_metadata(_ws_opt.item_count - 1, str(wk))
	foot.add_child(_ws_opt)

	var b_ws := Button.new()
	b_ws.text = "Buy Workshop"
	b_ws.custom_minimum_size = Vector2(150, 36)
	UITokens.apply_gold_cta_style(b_ws)
	b_ws.pressed.connect(func() -> void:
		var wkey: String = str(_ws_opt.get_item_metadata(_ws_opt.selected))
		var r: Dictionary = CampaignState.economy_sim.buy_workshop(_settlement_id, wkey, CampaignState.treasury_sm)
		if bool(r.get("ok", false)):
			CampaignState.treasury_sm -= int(r["cost_sm"])
			CampaignState.state_changed.emit()
			refresh()
			_lbl_status.text = "Acquired %s! Treasury: %s SM" % [wkey.capitalize(), UITokens.format_int(CampaignState.treasury_sm)]
		else:
			_lbl_status.text = "Unable to acquire workshop (%s)." % str(r.get("reason", "insufficient silver"))
	)
	foot.add_child(b_ws)

	var b_cv := Button.new()
	b_cv.text = "Dispatch Caravan (1,500 SM)"
	b_cv.custom_minimum_size = Vector2(220, 36)
	UITokens.apply_dilemma_button_style(b_cv, true)
	b_cv.pressed.connect(func() -> void:
		var r: Dictionary = CampaignState.economy_sim.dispatch_caravan(_settlement_id, "odran_voss", CampaignState.treasury_sm)
		if bool(r.get("ok", false)):
			CampaignState.treasury_sm -= int(r["cost_sm"])
			CampaignState.state_changed.emit()
			refresh()
			_lbl_status.text = "Caravan dispatched! Active caravans: %d" % CampaignState.economy_sim.player_caravans.size()
		else:
			_lbl_status.text = "Requires 1,500 SM to outfit a caravan."
	)
	foot.add_child(b_cv)

	refresh()

func refresh() -> void:
	var econ: EconomySim = CampaignState.economy_sim
	if econ == null:
		return
	var mrec: Dictionary = econ.markets.get(_settlement_id, {}) as Dictionary
	_lbl_status.text = "Treasury: %s SM · Prosperity: %.1f · Workshops: %d · Caravans: %d · AI Trade Runs: %d" % [
		UITokens.format_int(CampaignState.treasury_sm),
		float(mrec.get("prosperity", 60.0)),
		econ.player_workshops.size(),
		econ.player_caravans.size(),
		econ.completed_caravan_runs
	]
	for c: Node in _rows_box.get_children():
		c.queue_free()
	for cid_v: Variant in EconomySim.COMMODITIES.keys():
		var cid: String = str(cid_v)
		var cdef: Dictionary = EconomySim.COMMODITIES[cid] as Dictionary
		var price: int = econ.get_price(_settlement_id, cid)
		var tag: String = econ.get_price_rumor_tag(_settlement_id, cid)
		var held: int = int(econ.player_cargo.get(cid, 0))
		var stock: int = int((mrec.get("stocks", {}) as Dictionary).get(cid, 0))
		var best: Dictionary = econ.find_best_trade_destination(_settlement_id, cid)
		var hint: String = ""
		if int(best["margin_sm"]) > 6 and not str(best["settlement_id"]).is_empty():
			var dest_name: String = str((Vault.settlements_by_id.get(str(best["settlement_id"]), {"name": str(best["settlement_id"])}) as Dictionary).get("name", ""))
			hint = " · Best sell: %s (+%d SM)" % [dest_name, int(best["margin_sm"])]

		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 8)
		card.add_child(row)
		var info := Label.new()
		info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		info.text = "%s — %d SM [%s] · Stock: %d · Cargo: %d%s" % [str(cdef["name"]), price, tag, stock, held, hint]
		UITokens.style_ui_label(info, 12, UITokens.INK_DARK)
		row.add_child(info)
		var cap_cid: String = cid
		var b_buy := Button.new()
		b_buy.text = "Buy 5"
		b_buy.custom_minimum_size = Vector2(74, 30)
		UITokens.apply_dilemma_button_style(b_buy, true)
		b_buy.pressed.connect(func() -> void:
			var br: Dictionary = econ.buy_commodity(_settlement_id, cap_cid, 5, CampaignState.treasury_sm)
			if bool(br.get("ok", false)):
				CampaignState.treasury_sm -= int(br["cost_sm"])
				CampaignState.state_changed.emit()
				refresh()
		)
		row.add_child(b_buy)
		var b_sell := Button.new()
		b_sell.text = "Sell 5"
		b_sell.custom_minimum_size = Vector2(74, 30)
		UITokens.apply_dilemma_button_style(b_sell, false)
		b_sell.pressed.connect(func() -> void:
			var sr: Dictionary = econ.sell_commodity(_settlement_id, cap_cid, 5)
			if bool(sr.get("ok", false)):
				CampaignState.treasury_sm += int(sr["revenue_sm"])
				CampaignState.state_changed.emit()
				refresh()
		)
		row.add_child(b_sell)
		_rows_box.add_child(card)
