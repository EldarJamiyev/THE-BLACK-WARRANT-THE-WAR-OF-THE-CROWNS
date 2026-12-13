# Analytics & Playtest Telemetry Taxonomy (`v1`)

> **Implementation:** [game/telemetry.js](file:///c:/Users/eldar/OneDrive/Documenti/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS-main/game/telemetry.js)
> **Privacy Guarantee:** 100% local, failure-safe, bounded ring buffer (`max 1,000 events`). Zero PII, zero raw dialogue/prompt bodies, active credential redaction (`hf_`, `sk_`, `sk-or-`, `gsk_`, `fal_sk_`, `r8_`, `pixl_`, `AIza`, `AQ.`, emails). Exported manually by the player via Pause Menu → *Export Playtest Telemetry (JSON)*.

## Context Envelope (Attached to Every Event)
- `schemaVersion`: `1`
- `locale`: active UI locale (`en`, `pseudo`, `pseudo-rtl`)
- `viewportClass`: `desktop` | `tablet` | `mobile`
- `graphicsProfile`: `auto` | `low` | `balanced` | `ultra`
- `campaignDay`: integer campaign day (`>= 1`)

## Stable Language-Independent Event Names
- **Session & Funnel:** `session_start`, `campaign_start`, `onboarding_step_started`, `onboarding_step_completed`, `onboarding_skipped`, `save_completed`, `save_failed`, `session_exit`
- **Core Gameplay:** `drawer_opened`, `lens_changed`, `dilemma_presented`, `dilemma_resolved`, `parley_opened`, `evidence_presented`, `war_council_convened`, `courier_intercepted`, `battle_started`, `battle_completed`, `elector_alignment_changed`, `ending_reached`
- **Performance & Resilience:** `frame_pacing_sample`, `graphics_profile_changed`, `locale_changed`, `asset_load_timing`, `ai_provider_fallback`, `audio_decode_error`
