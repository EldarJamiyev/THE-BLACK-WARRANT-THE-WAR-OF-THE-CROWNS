# Tiered Media Pipeline & Dynamic Soundscape Specification

> **Implementation:** [game/media-pipeline.js](file:///c:/Users/eldar/OneDrive/Documenti/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS-main/game/media-pipeline.js), [game/voice-narrator.js](file:///c:/Users/eldar/OneDrive/Documenti/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS-main/game/voice-narrator.js), [game/audio.js](file:///c:/Users/eldar/OneDrive/Documenti/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS-main/game/audio.js), [server.mjs](file:///c:/Users/eldar/OneDrive/Documenti/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS-main/server.mjs)

## Three-Tier Delivery Policy
1. **Tier 0 — Boot Critical (`< 350 KB`):** Core UI micro-SFX (`wax-seal`, `parchment-unfold`, `war-horn`, `marching-hooves`, `crossbow-volley`, `shieldwall-clash`) totaling `< 60 KB` combined.
2. **Tier 1 — Lazy Cached Streaming:** Biome ambience (`great-hall-hearth`, `mountain-blizzard`, `blackfen-marsh`) and 40 adaptive soundtrack recordings streamed on demand via 5-bus WebAudio mixer (`Master`, `Music`, `Ambience`, `SFX`, `Voice`) with automatic `-8 dB` voice ducking.
3. **Tier 2 — Bounded `24 MB` LRU Cache:** Neural TTS clips managed by `BoundedMediaLRUCache` with automatic `URL.revokeObjectURL()` cleanup on byte-budget eviction.

## Multi-Provider Voice Failover Chain
1. `TTS_BASE_URL` (custom OpenAI-compatible TTS)
2. `GEMINI_API_KEY` (Gemini 30-Voice Native TTS)
3. `GROQ_API_KEY` (Groq Orpheus English)
4. `ELEVENLABS_API_KEY` → automatic failover to **`ELEVENLABS_BACKUP_KEY`**
5. Non-robotic offline Browser Web Speech API with strict 84+ NPC gender & pitch casting (including **Vane Garamov**, **Pontiff-King Aurelian IX**, **Serella**, **Cassian**, **Othmar**, **Elsbeth**, **Valric**).
