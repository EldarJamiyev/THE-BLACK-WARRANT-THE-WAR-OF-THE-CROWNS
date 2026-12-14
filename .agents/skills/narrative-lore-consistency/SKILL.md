---
name: narrative-lore-consistency
description: >
  Canon truth, literary voice, Eldar Garamov peak-human invariant, and manuscript continuity skill
  adapted from jwynia/agent-skills and danjdewhurst/story-skills.
---

# Narrative, Lore & Canon Consistency

Adapted from `jwynia/agent-skills` (systemic worldbuilding, character arcs) and `danjdewhurst/story-skills` (continuity-checked drafting).

## Binding Canon Anchors
1. **Eldar Garamov (`ELDAR_GARAMOV_CANON.md`):** Peak-human (100/100) across honour, intelligence, courage, discipline, resolve, and combat mastery; zero greed/cowardice/cruelty. Grounded and non-supernatural—subject to finite time, information, terrain, logistics, and moral cost.
2. **Setting Hard-Locks (`AGENTS.md`):**
   - Ashen Empire capital is **Aurevannis** (never `Ashenspire`).
   - Campaign opens **Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)** at `blackthorne_keep` with `200` active Black Banner central cadre (`1,000` sworn total).
   - Garamov Domain: `18,240 km²`, `565 km` frontier, `31,600` residents across 10 POP strata, `121` pillars, `387` cairns, `31` watch stations.
   - `4` of `7` Electors for High Throne recognition; Eldar is NOT automatically at Valedorn.
3. **Manuscript & Literary Standards:**
   - Do not extend manuscript past King Aldric III's death (`manuscript/README.md`).
   - Consult `docs/CHARACTER_VOICE_BIBLE.md`, `docs/DRAMATIC_COST_LEDGER.md`, and `game/character-literary-canon.js` before editing character dialogue/arcs.
   - Maintain epistemic privacy: keep private NPC secrets isolated from public/player dossiers unless discovered.
4. **Validation Gate:** Run `npm run build` (`validate-character-chapters.mjs`, `validate-manuscript-boundaries.mjs`, `validate-world-canon.mjs`).
