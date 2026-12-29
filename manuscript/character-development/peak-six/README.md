# Peak Six — Original Character Expansion

**Status:** Integrated character foundations, six original pre-campaign vignettes, six supplemental lived-in scenes and 18 live player-contingent event stages; Rhela Taryn's, Ilyan Serat's and Haldor Skarn's full-length viewpoint chapters are registered; three full-length viewpoint manuscripts remain outstanding. 
**Campaign horizon:** Day 1 · Late Autumn · 06:00.  
**World boundary:** Seven empires, thirteen polities and existing settlement manifest remain unchanged.

| Character | Existing polity / place | Central dramatic question |
|---|---|---|
| Ilyan Serat | Veyrmark · Silvercross | Can a scholar interpret two legal cultures honestly when each wants a different answer? |
| Jarl Haldor Skarn | Skeld · Sea-Wolf Cove | Can local authority survive changing physical capacity without reducing its ruler to an illness? |
| Rhela Taryn | Ordel · Troutmarket | Can a genuine bond survive opposing beliefs about community rights and hereditary power? |
| Berric Kest | Marcher League · Thornwall Keep | What does military loyalty mean when service is paid, supplied and sometimes defaulted upon? |
| Tavren Sarven | Steppe · Ordu-Tengir | How does a younger brother build a self when years of responsibility are eclipsed by an absent elder heir? |
| Edran Sarven | Steppe · Ordu-Tengir | Can a fostered heir honour both birth and upbringing without claiming ownership over either community? |

## Canon and scope

The six are additive characters. They do not replace existing characters, create an eighth empire, add an Elector or create a settlement.

**House Sarven** is a modest household within the existing Steppe order. It has no separate territory, army, independent treasury or Lion Crown claim. Edran and Tavren are brothers. The household's final succession and property settlement remain unresolved; Tavren's present household work does not by itself settle the legal inheritance.

**Sea-Wolf Cove** remains a semi-autonomous clan harbour inside Skeld. Haldor's authority is local and bounded by the existing Articles and the wider maritime law of Sea-Empress Ysra Hald. He has no automatic command of the existing village garrison or independent fleet.

**The Grey Pennon** is an independent contract company, not a polity, Black Banner detachment or imperial army. It has no fixed strength until a dated muster verifies its personnel, equipment, pay, provisions, transport, route and availability. Thornwall Keep is an operating location, not company property.

Rhela's role is local and procedural: petitions, customary rights, hearings and mandate. She is not a second Veyra Sorn or a mass-revolutionary commander.

Ilyan's expertise is bounded by languages he has studied, documents he has received and witnesses he has heard. Haldor's illness is written through observed symptoms and practical adaptation; it does not establish incapacity, cognitive decline, cure, fixed prognosis or automatic succession.

## Authoritative records

- [Character bibles and journeys](./character-bibles-and-journeys.md)
- [Interlocking story architecture](./interlocking-story-architecture.md)
- [Authored pre-campaign viewpoint scenes](./authored-viewpoint-scenes.md)
- Runtime identities: `game/peak-six-character-canon.js`
- Political and kinship records: `game/political-registry.js`
- Literary guidance: `game/character-literary-canon.js`
- Journey routing: `game/character-journey-weave.js`

## Completion boundary

These bibles, runtime profiles and six supplementary scenes do not substitute for completed viewpoint manuscripts; Rhela's and Ilyan's chapters are now complete, while four remain outstanding. A chapter counts as complete only when its saved file exceeds 10,001 whitespace-separated words, uses one controlling third-person-limited viewpoint and passes the existing validators. No chapter count has been increased merely by adding these foundations.

No portrait path is declared in runtime data. The deterministic SVG fallback remains available until original individual 3:4 artwork is actually created, committed and validated.

The six original vignettes and six Volume XL scenes are third-person-limited, pre-campaign authorial history. Volume XL adds daily life and private contradiction without changing chronology, knowledge or relationship scores. Neither set adds a chapter to the 10,001-word register; Rhela's completed campaign-period chapter and Ilyan's separate pre-campaign chapter are registered in the canonical chapter register.


## Integration ledger — 17 December 2026

### Integrated runtime work
- The six Peak Six identities are registered in the canonical character records and retain their individual voice, cognitive, obligation and schedule data.
- Six original 3:4 portrait assets are registered under `assets/art/characters/peak-six-*.svg`; they resolve through the illustrated-art path and do not use the legacy `assets/character-portraits/*.svg` fallback.
- Eighteen authored dilemmas are added: three linked stages for each of Ilyan Serat, Jarl Haldor Skarn, Rhela Taryn, Berric Kest, Tavren Sarven and Edran Sarven.
- The six arcs use the existing authored-event consequence pipeline, including character deltas, personal consequences, settlement outcomes, chronicle entries, story flags and snapshot persistence.
- The Peak Six integration test is included in the package test command. Event-registry expectations have been revised for 493 authored events, 23 authored arcs, 27 total arc chains and a 521-event deck.

### Remaining completion gates
- **Four full biographical manuscripts remain incomplete.** Rhela Taryn's 13,346-word viewpoint manuscript is registered as Chapter 26, and Ilyan Serat's 11,305-word pre-campaign viewpoint manuscript is registered as Chapter 27; the other four characters still require individually authored chapters exceeding 10,001 words. The bibles, original vignettes and Volume XL remain supporting canon, not substitutes for those manuscripts.
- The six individual campaign arcs are imported into the live authored-event expansion: 18 three-choice stages, six branch-dependent chains, personal consequences, directed NPC deltas and Chronicle entries. These are conditional gameplay dilemmas, not prewritten campaign memories.
- The new portrait assets are functional original vector illustrations. A final visual-art review against the repository's cinematic semi-realistic concept-art direction remains outstanding.
- A green, current run of lint, the full automated test suite, build and end-to-end validation has not been recorded in this ledger. Do not treat source edits or test definitions as proof that those commands passed.

### Completion rule
This integration is not to be marked fully complete until the remaining five long-form manuscripts are registered in the character-journey system, canonical chapter register and word-count validator; the portrait review is accepted; and the full validation run succeeds on `main`.


## 24 December 2026 — Individual lives and live consequence arcs

The six Peak Six characters now have a second authored scene each, focused on ordinary life, private habits, independent judgement and relationships beyond their professional titles. [Volume XL — The Lives Between Oaths](../expanded-journeys/40-the-lives-between-oaths.md) routes to all six existing dossier journeys. The scenes are author-only history and do not create campaign memories or count as full-length biographies.

The five conditional arcs in [Volume XXXIX — The Crowns at the Threshold](../expanded-journeys/39-the-crowns-at-the-threshold.md) and the six Peak Six arcs are wired into the existing authored-event expansion. Together they add 33 authored stages and 99 choices, retaining existing branch flags, NPC consequences, Chronicle entries and save/load paths. No parallel quest system, new population, office, settlement, force or campaign outcome is created.

Rhela's 13,346-word Chapter 26, Ilyan's 11,305-word Chapter 27 and Haldor's 14,390-word Chapter 28 are complete and registered. Three Peak Six long-form manuscripts remain the outstanding editorial gate.

## Full-length viewpoint completion — Ilyan Serat

[27 — The Price of a Final Word](../chapters/27-ilyan-serat-the-price-of-a-final-word.md) is an 11,305-word, pre-campaign third-person-limited chapter. It completes Ilyan's literary backlog without changing his player-contingent campaign stages, court jurisdiction, treaty status, office or political allegiance.


## Full-length viewpoint completion — Haldor Skarn

[28 — The Harbour That Remains Open](../chapters/28-haldor-skarn-the-harbour-that-remains-open.md) is a 14,390-word pre-campaign, third-person-limited chapter. It develops a harbour decision under the Articles of the Sea and preserves Haldor's local authority, variable physician-described condition and bounded delegation. It does not replace **The Chair Moved Three Inches**, create a successor or grant him command of the Cove garrison or an independent fleet.
