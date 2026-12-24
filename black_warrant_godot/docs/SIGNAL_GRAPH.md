# SIGNAL_GRAPH.md — Global & Local Signal Wiring

| Emitter | Signal | Listeners | Purpose |
|---|---|---|---|
| `World3D` | `settlement_clicked(id)` | `MainUI._on_settlement_clicked` | Opens oil-illustrated Settlement Card |
| `World3D` | `settlement_right_clicked(id)` | `MainUI._on_settlement_right_clicked` | Issues Black Banner march order |
| `Battle3D` | `battle_finished(victory, enemy, f_loss, e_loss)` | `MainUI._on_battle_finished` | Applies casualties & returns to 3D Continent |
| `CampaignState` | `state_changed` | `MainUI._refresh_hud` | Updates top sovereign ledger bar |
| `AudioManager` | `track_changed(title, mood)` | `MainUI._on_track_changed` | Updates active 40-track soundtrack title |
| `Events` | `damage_dealt(pos, dmg, crit, friendly)` | `DamageNumbersLayer._on_damage_dealt` | Projects pooled 3D→2D damage ticks |
| `Events` | `interact_prompt_changed(text, vis)` | `MainUI._on_interact_prompt_changed` | Shows KBM `[E]` / Gamepad `[X]` prompt in Keep |
| `Events` | `parley_requested(char_id)` | `MainUI._open_court_modal` | Opens Candlelit Parley from Keep NPCs |
| `Events` | `keep_mode_requested(active)` | `MainUI._set_keep_mode` | Transitions seamlessly between Atlas and Keep |
| `Events` | `battle_requested(enemy)` | `MainUI._launch_battle` | Starts 3D Tactical Battle from Dev Console |
| `Events` | `telemetry_toggled(vis)` | `TelemetryOverlay` | Toggles live FPS / draw calls / orphan HUD |
| `Events` | `dev_console_toggled(vis)` | `DevConsole._on_toggle` | Toggles `` ` `` developer console |
