---
name: canon-guardian
description: Enforces lore, numeric survey, faction, and Story Card consistency across The Black Warrant: The War of the Crowns. Use whenever editing characters, factions, map coordinates, dialogue, Story Cards, or HTML archive files.
---

# Canon Guardian

Verify all edits against these hard-locked canon anchors:
1. **High Throne & Seven Empires**: High Throne sits in **Valedorn**. Seven living empires: Garam (`Rimegard`), Ashen (`Aurevannis` — NEVER `Ashenspire`), Ordel River (`Tiravel`), Avarran (`Falcrest`), Thornwald (`Thornhall`), Eastern Steppe (`Ordu-Tengir`), Skeld Maritime (`Kraken's Reach`). `4` of `7` Electors needed for recognition.
2. **Opening State**: `Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)` (NEVER `842 AC` or `Frostveil`). Opens at `blackthorne_keep` before Valedorn's courier arrives; Eldar is NOT automatically at Valedorn.
3. **Black Banner**: `1,000` sworn members; `200` central cadre active on Day 1 (`420` at 24h, `650` at 72h, `800` at 7d).
4. **Garamov Domain**: `18,240 km²`, `565 km` frontier, `31,600` residents across 10 POP strata, `121` boundary pillars, `387` cairns, `31` watch stations, `8` active roads + `1` sealed track (`Widow's Notch Track`).
5. **Dual Story Card Source**: `10` core cards (`<= 1,000` chars each) + `548` extended cards in `adventure-USN2mtkSgpdm-story-cards-548.json`.
6. **Checks**: Run `node --test tests/game-simulation.test.mjs` and (when core 10-card JSON/HTML are aligned) `node scripts/validate-world-canon.mjs`.
