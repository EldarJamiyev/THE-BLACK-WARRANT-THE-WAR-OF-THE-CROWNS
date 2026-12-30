extends RefCounted
## ChronicleLedger — Calendar reckoning, Blackfrost climate progression, chronicle cap, and sentence sanitizer.

const MAX_ENTRIES: int = 1000

static func compute_climate_state(campaign_day: int) -> Dictionary:
	if campaign_day >= 18:
		return {
			"season": "Deep Winter (Blackfrost)",
			"is_winter": true,
			"winter_blend": minf(1.0, 0.45 + float(campaign_day - 18) * 0.03)
		}
	if campaign_day >= 8:
		return {
			"season": "Early Winter",
			"is_winter": true,
			"winter_blend": 0.48
		}
	return {
		"season": "Late Autumn",
		"is_winter": false,
		"winter_blend": 0.25
	}

static func get_date_label(campaign_day: int, season: String, hour_of_day: int) -> String:
	var watch: String = "Dawn Watch" if hour_of_day < 9 else ("Midday" if hour_of_day < 15 else ("Dusk Watch" if hour_of_day < 20 else "Night Watch"))
	return "Campaign Day %d · %s · %02d:00 (%s)" % [campaign_day, season, hour_of_day, watch]

static func get_calendar_date(campaign_day: int, spec: Dictionary) -> Dictionary:
	var days_per_year: int = maxi(1, int(spec.get("daysPerYear", 365)))
	var days_per_season: int = maxi(1, int(spec.get("daysPerSeason", 91)))
	var months: Array = spec.get("months", []) as Array
	var month_lengths: Array = spec.get("monthLengths", []) as Array
	var seasons: Array = spec.get("seasons", []) as Array
	var elapsed: int = maxi(0, campaign_day - 1)
	var year: int = int(elapsed / days_per_year) + 1
	var day_of_year: int = elapsed % days_per_year
	var remaining_days: int = day_of_year
	var month_index: int = -1
	var month_day: int = 1
	for index: int in range(mini(months.size(), month_lengths.size())):
		var month_length: int = maxi(1, int(month_lengths[index]))
		if remaining_days < month_length:
			month_index = index
			month_day = remaining_days + 1
			break
		remaining_days -= month_length
	var month_name: String = str(months[month_index]) if month_index >= 0 else str(spec.get("intercalaryDay", "Crownrest"))
	var season_index: int = mini(int(day_of_year / days_per_season), seasons.size() - 1)
	var season_name: String = str(seasons[season_index]) if day_of_year < days_per_season * seasons.size() and season_index >= 0 else str(spec.get("intercalaryDay", "Crownrest"))
	return {
		"era": str(spec.get("abbreviation", "CR")),
		"year": year,
		"month": month_name,
		"month_index": month_index,
		"day": month_day,
		"day_of_year": day_of_year + 1,
		"days_per_year": days_per_year,
		"season": season_name,
		"is_intercalary": month_index < 0
	}

static func get_calendar_label(campaign_day: int, spec: Dictionary) -> String:
	var date: Dictionary = get_calendar_date(campaign_day, spec)
	return "%s %d · %s %d" % [
		str(date.get("era", "CR")),
		int(date.get("year", 1)),
		str(date.get("month", "Redleaf")),
		int(date.get("day", 1))
	]

static func format_entry(campaign_day: int, hour_of_day: int, entry: String) -> String:
	return "Day %d · %02d:00 — %s" % [campaign_day, hour_of_day, entry]

static func append_entry(chronicle: Array, campaign_day: int, hour_of_day: int, entry: String) -> String:
	var formatted: String = format_entry(campaign_day, hour_of_day, entry)
	chronicle.push_front(formatted)
	if chronicle.size() > MAX_ENTRIES:
		chronicle.resize(MAX_ENTRIES)
	return formatted

static func sanitize_complete_sentence(raw: String) -> String:
	var s: String = raw.strip_edges().replace("\n", " ").trim_prefix("\"").trim_suffix("\"").strip_edges()
	if s.is_empty():
		return ""
	if s.length() > 190:
		var cut: int = s.rfind(".", 190)
		if cut < 40:
			cut = s.rfind("!", 190)
		if cut < 40:
			cut = s.rfind("?", 190)
		if cut >= 40:
			s = s.substr(0, cut + 1)
		else:
			var sp: int = s.rfind(" ", 185)
			s = (s.substr(0, sp) if sp > 20 else s.substr(0, 185)) + "."
	if not (s.ends_with(".") or s.ends_with("!") or s.ends_with("?")):
		s += "."
	return s
