class_name DebugLog
extends RefCounted
## DebugLog — Toggled structured logging helper replacing raw print() spam (Rule #73).

static var enabled: bool = false

static func info(tag: String, msg: String) -> void:
	if enabled:
		print("[%s] %s" % [tag, msg])

static func warn(tag: String, msg: String) -> void:
	push_warning("[%s] %s" % [tag, msg])

static func error(tag: String, msg: String) -> void:
	push_error("[%s] %s" % [tag, msg])
