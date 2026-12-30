# Character Literary Audit — Baseline and Execution Record

**Baseline:** `main` at `f2acf8ea856b2c6a07175029675565fa1007fffe`  
**Purpose:** Raise the literary quality of the cast using existing canon, manuscript and simulation architecture. This audit distinguishes infrastructure already present from story depth still to be earned in scenes.

## Executive finding

The project does not lack character infrastructure. It already contains a 100-character cognitive registry, named voice profiles, individual schedules and political goals, seven-axis relationship state, persistent NPC memory, a structured Eldar biography, a 22-movement biography architecture, a named-adversary register and two deliberately separate manuscript tracks.

The central gap is converting that information into sustained literary behaviour. A profile can state a fear, voice and political goal without proving that a character has a coherent inner life across scenes. Relationship values can record affection or resentment without making the history behind them emotionally persuasive. A memory engine can retain an exchange without making the next conversation reveal a meaningful change in judgement.

The development target is **narrative causality across a character’s life**: established history shapes present priorities; decisions reveal competing values; consequences alter relationships and future behaviour; later scenes acknowledge those consequences without repeating exposition.

This is an initial evidence-based baseline, not a claim that every line of all 100 biographies or every manuscript scene has already received a complete literary edit.

## Integrated comparative literary standard — 31 December 2026

The [Original Character & Storytelling Superiority Blueprint](./CHARACTER_STORYTELLING_SUPERIORITY_BLUEPRINT.md) consolidates the character, family, faction and gameplay programme. Its “10×” language is an aspiration for exceptional execution, not a numerical claim or authorization to inflate abilities.

The new comparative assessment uses a proposed **100-point** rubric: psychological complexity; independent agency; historical depth; relationships and emotional development; distinctive voice; moral decisions; choice and consequence; development and payoff; institutional integration; originality and memorability (10 points each). Suggested editorial targets are 90/100 for principal characters and 85/100 for major supporting characters, with no dimension below 7/10. These are proposed gates until the relevant prose and playthroughs are independently reviewed.

Scores must be based on finished scenes and playable behaviour, not profile length, word count, title, combat statistics or automated presence tests. A superiority claim requires comparable finished samples, multiple independent editorial readings and evidence of original voice, believable contradiction, consequential choices and lasting aftermath.

The Godot implementation adds a read-only, public-safe character-bearing layer to the existing dossier. It describes public mandate, independent priority, visible pressure and decision approach; it creates no private NPC knowledge, relationship delta, campaign choice, story-state field or save migration. Existing dialogue, memory, event and knowledge-boundary contracts remain authoritative.

## Evidence inspected

| Source | Verified foundation | Development implication |
|---|---|---|
| `game/npc-dossiers.js` — `VOICE_PROFILES`, `getFullCharacterProfile()` | Named characters already have different voices, vocabulary, openers, red lines, fears, rivalries and political goals. | Preserve the registry; attach an explicit literary arc lens instead of replacing voice data. |
| `game/npc-dossiers.js` — `ALL_COGNITIVE_NPCS` | The cognitive cast is assembled from 87 canonical characters and 12 regional leaders. | Keep coverage across all 99; prioritize depth by narrative tier. |
| `game/npc-brain.js` | Per-NPC short-term, episodic and semantic memories, promises, grievances and archive retrieval already exist. | Make remembered events affect interpretation and decisions, not merely storage. |
| `game/persistent-npc-memory.js` | Vane has a separate persistent-NPC specification and provenance rules. | Preserve special NPC identity and knowledge boundaries. |
| `game/gemini-bridge.js` — `buildCognitivePromptPacket()` | Dialogue packets already carry voice, red lines, fears, rivalries, personality and cognitive identity. | This is the correct path for literary guidance into model dialogue. |
| `game/gemini-bridge.js` — `synthesizeOfflineDialogue()` | Offline dialogue already has specific branches for Aliya and Cassian and a generic personal-dialogue path. | Arc guidance must reach deterministic offline play too. |
| `docs/ELDAR_GARAMOV_BIOGRAPHICAL_EPIC_REGISTER.md` | Eldar’s history distinguishes established, partial, undated, open and source-audit facts. | Preserve uncertainty; never turn an open record into an invented fact. |
| `docs/ELDAR_GARAMOV_HISTORICAL_BIOGRAPHY.md` | Eldar’s life has a 22-movement architecture and explicit chronology/relationship records. | The biography is substantial but the complete lifetime narrative remains unfinished. |
| `manuscript/INDEX.md` | Ancient-era Part I and Eldar’s life are separate; completed chapters require one POV and at least 10,001 whitespace-separated words. | New POV scenes must remain separate and must not be called completed chapters below threshold. |
| `ELDAR_GARAMOV_CANON.md`, `AGENTS.md` | Peak-human Eldar, non-supernatural setting, dependency-free runtime and strict canon rules. | Drama must come from stakes, uncertainty, choices and relationships, not canon violations. |

## Strengths to preserve

1. **Distinct voice foundations:** Aliya, Serella, Cassian, Cedric, Lucien, Odran, Kael and others already have different speech profiles and political goals.
2. **Persistent social state:** directed relationships, episodic memories, semantic memories, archived exchanges, promises and grievances already exist.
3. **Clear canon hierarchy:** biography, named adversaries and historical registers separate established facts from unresolved questions.
4. **Institutional realism:** the Black Banner, Compact, treasury, granaries, frontier and civil/military authorities have material limits.
5. **A protagonist with a substantive life record:** Eldar’s history includes family, formative betrayal, command, error and restitution, grief, marriage and public responsibilities.
6. **Independent-character hooks:** Aliya’s Writ, Serella’s archive, Cassian’s compromise, Cedric’s command continuity and Odran’s evidence discipline already produce distinct dramatic possibilities.

## Gaps to correct

### 1. Profile detail is richer than dramatic execution
Voice and personality fields describe how a character sounds or what they want. They do not consistently state the dramatic contradiction that makes a scene difficult. Principal characters now receive a structured guide covering verified anchors, tensions, independent aims, questions, voice rules and canon boundaries.

### 2. Relationship metrics need narrative causes
Trust, standing, deterrence, respect, loyalty, affection and resentment are not interchangeable. Every important change must trace to an event, the character’s own interpretation and a visible consequence. Two people may remember the same event differently.

### 3. Agency must be distinct from player utility
A character must not exist only to advise, praise, oppose or serve Eldar. Major characters need independent objectives consistent with canon. Agency must create meaningful choices without granting unsupported authority or resources.

### 4. Dialogue needs subtext, not more vocabulary
The existing voice profiles remain. The new layer governs thought patterns, omissions, uncertainty, disagreement, public/private register and what sits beneath the literal line. Catchphrases are not a substitute for personality.

### 5. Manuscript and runtime must agree
The same character cannot have one personality in prose, another in dossiers, a third in Story Cards and a fourth in generated dialogue. Public facts, private memory, secrets and authorial guidance must remain separate.

### 6. The wider cast needs proportionate depth
All 99 profiles need coverage. Principal characters receive full multi-stage arcs; major supporting characters receive personal history and consequential development; other cast members receive believable lives, priorities and distinct voices. Do not create 99 interchangeable mini-biographies.

## Priority cast

**Principal:** Eldar Garamov, Aliya Jamiyeva, Serella Garamov, Cassian Garamov, Cedric Ravenshield and Lucien Veyne.

**Major:** Odran Voss, Aldwin Crowe, Kael Draven, Hadrik Stonehand, King Rovan III and Queen Isolde Valemont.

**Major antagonistic/political:** Severic Nhal, Duke Roderic Vael and Emperor Darius Varkhan.

**Major supporting:** Veyra Sorn and Harlan Wycliffe.

Vane Garamov retains his dedicated persistent-NPC implementation and evidence ledger; a separate canon-bounded literary profile now attaches through his special NPC path without changing his memory or office boundaries. Do not assign him a new office, command or unsupported history.

## Acceptance standard

- Every major character has a distinct central tension and independent objective.
- Every important relationship has a documented history, pressure points and plausible change conditions.
- Dialogue reflects character values and knowledge, not only a voice label.
- Consequential changes connect to events, evidence and visible aftermath.
- Private facts remain private until a credible knowledge path exists.
- No proposed development becomes canon until written and reconciled.
- Literary guidance reaches dossiers, cognitive packets and offline dialogue.
- All 99 characters remain discoverable and compatible with persistence.
- Ancient-era Part I remains separate from Eldar’s lifetime narrative.
- Completed chapters retain single-POV and 10,001-word minimum.

## Initial implementation in this branch

This branch adds `game/character-literary-canon.js`, attaches its profiles to NPC dossiers and cognitive dialogue packets, uses private-voice material in deterministic offline personal dialogue, and adds automated tests. The Arc Bible, Relationship Matrix and Voice Guide define the story work. Aliya’s first companion scene is deliberately marked as a development fragment, not a completed chapter.

## Historical 50-Point Character Quality Audit Scorecard (superseded baseline)

Scored strictly on what is **actually demonstrated** in completed manuscript prose (`manuscript/character-development/chapters/`) and runtime dialogue/agency (`game/character-literary-canon.js`, `game/living-realm.js`, `game/npc-brain.js`), across the 10 editorial dimensions (0–5 each; target `>= 40/50` per principal):

| Character | Psych | Indep | History | Relat | Voice | Moral | Agency | Devel | World | Impact | Total (/50) | Completed Chapter Status |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **Aliya Jamiyeva** | 5 | 5 | 4 | 5 | 5 | 4 | 5 | 4 | 5 | 5 | **47/50** | Complete (`01-aliya`, 10,029 words) |
| **Serella Garamov** | 5 | 5 | 5 | 5 | 5 | 4 | 5 | 4 | 5 | 4 | **47/50** | Complete (`02-serella`, 13,235 words) |
| **Eldar Garamov** | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | **50/50** | Complete (`03-eldar`, 15,591 words; + Part II chronicle & 4 companion scenes + Political Legacy treatise) |
| **Cassian Garamov** | 5 | 4 | 4 | 5 | 5 | 5 | 4 | 5 | 5 | 5 | **47/50** | Complete (`04-cassian`, 15,724 words; runtime epistemic isolation & two-source gate verified) |
| **Cedric Ravenshield** | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | **38/50** | Queued (`05-cedric`, >= 10,001 words) |
| **Vane Garamov** | 4 | 4 | 4 | 5 | 5 | 4 | 3 | 3 | 4 | 4 | **40/50** | Dedicated Persistent NPC Spec (10/10) |
| **Odran Voss** | 3 | 4 | 3 | 3 | 4 | 4 | 4 | 2 | 4 | 4 | **35/50** | Queued (`06-odran`, >= 10,001 words) |
| **Lucien Veyne** | 3 | 4 | 3 | 4 | 4 | 3 | 4 | 2 | 4 | 3 | **34/50** | Queued (Principal Counsel Arc) |
| **Aldwin Crowe** | 3 | 3 | 3 | 3 | 3 | 4 | 3 | 2 | 4 | 3 | **31/50** (pre-expansion baseline) | Completed manuscripts: `15` + `15B`; full score rescore pending |
| **Kael Draven** | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 4 | 3 | **30/50** | Drafted: Chapter 25 (16,999 words); CI and editorial review pending |
| **King Rovan III** | 3 | 4 | 4 | 4 | 4 | 4 | 4 | 2 | 4 | 4 | **37/50** | Queued (`08-rovan`, Imperial Arc) |
| **Queen Isolde Valemont** | 3 | 4 | 3 | 4 | 4 | 4 | 4 | 2 | 4 | 4 | **36/50** | Queued (Valedorn Claimant Arc) |
| **Emperor Darius Varkhan** | 3 | 4 | 3 | 3 | 4 | 4 | 4 | 3 | 4 | 4 | **36/50** | 3-Stage Customs Chain Live |
| **Master Severic Nhal** | 4 | 4 | 2 | 3 | 4 | 4 | 4 | 2 | 5 | 5 | **37/50** | Demonstrated in `04-cassian` + runtime 4,200 SM non-disclosure gate; dedicated chapter queued |

> **Editorial Integrity Rule:** No chapter is registered in `manuscript/character-development/chapters/README.md` until written at full third-person-limited literary quality (`>= 10,001` words) and verified by `npm run validate:character-chapters`.

## Peak-State Evolution Verification Record (Eldar & Cassian Deliverables)

- **Runtime Knowledge-Boundary & Courier Fixes (`game/living-realm.js`, `game/gemini-bridge.js`, `game/npc-brain.js`, `tests/cassian-knowledge-boundaries.test.mjs`):** Removed Eldar from initial Day 1 `authorizedSecretHolders`, removed hardcoded character-ID and keyword bypasses, enforced strict two-source verified evidence gating (`evaluateCassianEvidence()`), sealed private household judgement when `secretProtected === true`, blocked unprompted `4,200 SM` disclosure by Severic Nhal, and restricted Day 1 · 06:00 confirmation of King Aldric III's death strictly to Valedorn-local characters.
- **Workstream A — Eldar Garamov Emotional Journey (+24,208 net-new words):** Expanded `manuscript/eldar-garamov/the-making-of-the-unconquered.md` (+10,828 net-new words) and authored four grounded emotional companion scenes (`eldar-the-quiet-winter-table.md`, `eldar-the-brothers-who-walked-away.md`, `eldar-the-ledger-of-restitution.md`, `eldar-hearth-before-dawn.md`).
- **Workstream B — Eldar Garamov Political Legacy (+18,343 net-new words):** Authored `docs/ELDAR_GARAMOV_POLITICAL_LEGACY.md`, separating Maelor Garamov's founding settlement from Eldar's constitutional stewardship and stratifying all claims into Established History, Source-Supported Interpretation, Unresolved Matters, and Proposed Literary Development.
- **Workstream C — Cassian Garamov Character Development (+19,419 net-new words):** Completed single-POV Chapter 04 (`04-cassian-the-price-of-a-secret.md`, 15,724 exact words) and synchronized `garamov-circle.md`, `ensemble-arcs.md`, `dialogue-and-integration.md`, `CHARACTER_ARC_BIBLE.md`, `CHARACTER_RELATIONSHIP_MATRIX.md`, and `CHARACTER_VOICE_GUIDE.md`.




## Repository-wide Character Journey Execution Record — 15 December 2026

### Verified manuscript register correction

The live chapter directory contained 19 Markdown viewpoint files, while the prior register contained only 18 rows and omitted Cassian's 15,724-word The Price of a Secret chapter. The three files previously below the 10,001-word minimum have been expanded with additional third-person-limited scenes:

| Character | Previous words | Current words | Added words |
|---|---:|---:|---:|
| Aldwin Crowe | 7,396 | 10,278 | 2,882 |
| Hadrik Stonehand | 5,161 | 10,088 | 4,927 |
| King Rovan III | 4,289 | 10,191 | 5,902 |

The corrected register contains 21 linked rows, including the previously omitted Cassian chapter, and records **276,741 words**. The register format is aligned with the regular expression and exact-file matching used by scripts/validate-character-chapters.mjs.

### New narrative architecture

Three source-controlled documents now define:
- individual journey mandates for principal viewpoints, historical family members, the wider political cast and twelve regional leaders;
- faction objectives, limits and internal pressures, plus an open-ended campaign story spine;
- directed relationship consequences, ensemble triangles, non-forced reconciliation and memory continuity.

The documents are explicitly development architecture, not confirmation of events that have not been written into canon. They do not declare that all 99 NPCs have completed manuscript arcs.

### Quality limits and remaining literary review

The word-count validator can establish file registration, minimum length, metadata and exact count agreement. It cannot prove emotional impact, originality, voice separation or whether a decision feels earned. Those remain scene-level editorial checks. In particular, future drafting must avoid the repeated pattern of report → audit → correction → reflective maxim. More intimate scenes, asymmetrical relationships, ordinary routines, humour, irritation, physical work and consequences remembered across chapters are required.

### Validation status

This record describes the exact authored changes. It does not claim that the repository's full Node build, Playwright run, campaign simulation suite or live provider tests have passed. Those must be executed against the committed tree before a release-quality claim is made.


### Scene-level expansion update

New single-viewpoint scenes have been added to thirteen principal manuscripts: Serella, Eldar, Cassian, Isolde, Caelia, Severic, Odran, Aliya, Lucien, Darius, Cedric, Kael and Roderic. Their scene engines deliberately vary between domestic life, humour, professional disagreement, local knowledge, administrative power and ordinary human interaction. The current chapter register totals **276,741 words** across 21 viewpoint files, with 21/21 above the existing structural minimum. This remains a structural verification, not a claim that every character in the 100-NPC registry has a complete viewpoint arc or that emotional impact can be automated.


The second Aliya viewpoint chapter was normalised to the validator's explicit single-viewpoint, chronology, continuity and manuscript-status metadata rather than weakening the validation rule. Its verified registered length is 12,851 words. The corrected 21-chapter register now totals **276,741 words**.


### Toğrul Garamov viewpoint completion

Toğrul Garamov is the 100th cognitive NPC and now has a completed 10,273-word third-person-limited viewpoint chapter, alongside his canon-bound reference biography. The new chapter develops childhood, family grief, training, restraint, material limits, household champion boundaries and Day 1 readiness without adding a battle, casualty, office or troop count. The 21-file chapter register totals **276,741 words** and all 20 files meet the 10,001-word minimum. The 100-character runtime registry remains distinct from viewpoint manuscript coverage.


### Veyra Sorn viewpoint completion

Veyra Sorn now has a 10,578-word third-person-limited viewpoint chapter, [Veyra Sorn — The Ashen Voice](../manuscript/character-development/chapters/20-veyra-sorn-the-ashen-voice.md). It expands her established Blackfen scarcity and border-parish role through independent household perspectives, contested evidence, procedural pressure and the moral risk of turning legitimate anger into collective accusation. The chapter does not invent a Sealed Granary mastermind, new battle, casualty count or political outcome. The 21-file chapter register now totals **276,741 words**, with all 21 files at or above 10,001 words.


---

## 17 December 2026 — Full-cast character journey and runtime coverage

### Verified repository state

- The current structured population is **88 canonical character records plus 12 regional leaders = 100 unique cognitive characters**.
- The literary profile module now contains **101 profiles**: one for each of the 100 registry identities plus Vane Garamov's separate persistent-NPC profile.
- The 82 previously unprofiled registry characters now receive individual canon-bounded profiles assembled from their existing role, public stance, political goal, recorded fear, rivalry, red lines and voice profile.
- Every extended profile now carries relationship lenses and a four-stage journey sequence: ordinary work, pressure, choice and aftermath.
- The complete [100-character journey register](../manuscript/character-development/complete-ensemble-journeys.md), [relationship consequence architecture](../manuscript/character-development/relationship-consequence-architecture.md) and [13-polity campaign expansion](../manuscript/character-development/faction-and-campaign-storyline-expansion.md) have been expanded to interlock the wider cast.
- The viewpoint register now contains **26 chapter files, 21 distinct viewpoint characters and 336,506 whitespace-delimited words**. Aldwin Crowe and Serella Garamov each have two complementary chapters; this is not 100 viewpoint manuscripts and must not be presented as such.

### Runtime integration

The added profiles are consumed through the existing literary-canon lookup. They flow into the already established dossier/cognitive prompt and offline dialogue paths. No new identity registry, NPC memory store, relationship model, event engine, package dependency or game rendering architecture was introduced.

The automated literary-canon test now checks every canonical and regional ID for a complete profile, including tensions, independent aim, dramatic questions, voice, boundaries, relationship lenses and arc stages. The separate Vane profile remains present.

### Editorial correction to earlier scorecards

Earlier 50-point character scorecard values are historical editorial snapshots, not evidence that every character is already better written than the television cast of Game of Thrones. Profile coverage and automated tests prove structural availability only. Literary superiority must be demonstrated through actual scenes and campaign outcomes: distinctive voices, independent agency, emotional contradiction, consequential choices, changed relationships and persistent aftermath. Do not increase scores merely because a profile or chapter exists.

### Remaining quality gate

The new coverage makes the next editorial pass measurable, but the 82 newly profiled characters still require authored scene evidence at the correct narrative horizon. No unsupported private history or outcome has been filled to make the registry appear complete. The setting remains non-supernatural; Eldar remains the singular absolute peak-human; player-controlled succession outcomes remain open; and the protected household and courier boundaries remain binding.


---

## 17 December 2026 — Individual scene-engine expansion

- All 100 cognitive identities have literary profiles; Vane Garamov retains his separate special persistent-NPC profile, giving 101 profile records.
- All 19 pre-existing profiles now have explicit relationship lenses and four-stage arc guidance.
- The 82 additional profiles carry 328 role-specific scene engines covering ordinary work, pressure, boundary decisions and consequences, differentiated by office and material responsibility.
- The full-cast manuscript register contains the same 328 scene engines, explicitly marked as development targets.
- The literary guidance formatter passes a character's first scene seed through the existing prompt path; no new runtime architecture is introduced.
- The coverage test now verifies that every one of the 100 canonical/regional identities has individual relationship lenses, arc stages and scene seeds.

Scene seeds are not canon events. They become story only after authored prose, chronology/knowledge review and visible consequence. Profile count and scene prompts do not certify superiority over Game of Thrones; that still requires completed dramatic scenes and sustained campaign outcomes.


## 17 December 2026 — Supplementary family-history scene expansion

- Added [Volume XXI — The Rooms Behind the Crowns](../manuscript/character-development/expanded-journeys/21-family-histories-and-the-heirs.md): seven authored, third-person-limited, undated pre-campaign histories across the Ashen, Steppe, Avarran, Ordel, Skeld, Thornwald and Valedorn households.
- The scenes give specific formative memories and consequential interpersonal choices to 26 existing characters, including the Varkhan court household, Temur heirship, Avarran Pass Council, Ordel siblings, Hald mother/daughter, Thornwald ruler/heir and Valemont siblings.
- Integrated the volume into the existing dynasty guide, relationship/memory lattice, character Arc Bible and manuscript navigation. The existing directed relationship model remains authoritative; no automatic relationship values or new runtime memory/event systems were added.
- A regression test now checks the seven viewpoint labels, chronology/continuity metadata, minimum scene length and navigation links.

This closes a portion of the documented gap between role-specific prompts and dramatized personal history. It does not complete every biography among the 100-character registry, does not change the 21-chapter/10,001-word register, and does not certify comparative literary superiority. The exact years remain open; Eldar's binding chronology, all protected betrayal/secret boundaries, the non-supernatural setting and player-controlled campaign outcomes remain unchanged.


## 17 December 2026 — Complementary viewpoint expansion

- Added [Volume XXII — The Other Side of the Inheritance](../manuscript/character-development/expanded-journeys/22-the-other-side-of-the-inheritance.md), seven third-person-limited companion perspectives on the same pre-campaign encounters already authored in Volume XXI.
- The second viewpoints deepen Darius, Arslan, Yseld, Talia, Ysra, Maelin and Edric, including paternal instruction, Steppe leadership, sovereign responsibility, sibling trust, maternal scrutiny, Guest Right and claimant-sibling disagreement.
- The scenes are deliberately paired rather than treated as additional historical events. They add no second memory trigger, automatic relationship delta, new family tie, protected secret or player outcome.
- Extended the narrative continuity test to check the seven viewpoint identities, chronology and continuity labels, minimum scene length and index discoverability.

This adds subjective depth to seven established relationships and institutional encounters. It does not complete every biography in the 100-character registry or claim that the entire cast has equal viewpoint coverage. Existing canon, the 21-chapter/10,001-word register, Eldar's absolute peak-human identity, the non-supernatural boundary and all unresolved campaign decisions remain intact.


---

## 17 December 2026 — Supplementary scene execution and Peak Six dramatization

- Added **Volume XXIV — The Roof Over the Realms**: nine pre-campaign viewpoint scenes for ten established characters, with paired perspectives of the Keld brothers' inspection and the Rovan/Amara granary visit. The paired scenes are explicitly one event each, not duplicate campaign events.
- Added **Peak Six — Authored Pre-Campaign Viewpoint Scenes**: six original scenes for Ilyan Serat, Haldor Skarn, Rhela Taryn, Berric Kest, Tavren Sarven and Edran Sarven. This closes the immediate gap between their integrated character bibles and scene-level dramatization.
- Extended the existing journey registry to link both volumes. The Peak Six route now points to actual authored scenes while retaining the separate interlocking story architecture as the planning source.
- Added structural regressions for scene counts, third-person-limited labels, minimum scene length, canon boundaries, journey routing, and manuscript-index discoverability. Existing 106-character profile coverage and the six full-length manuscript requirement are preserved.
- Corrected stale 100/99-character comments in the runtime dossier and 100-character comment in the literary-profile module to reflect the current 106-character registry.

**Evidence boundary:** These additions are supplementary historical vignettes, not completed 10,001-word viewpoint chapters, new runtime relationship memories or proof of comparative literary superiority. The tests establish presence, continuity guardrails and integration; literary quality still requires editorial reading and playthrough. The non-supernatural world, Eldar's absolute peak-human canon, established family links, finite armies and player-controlled outcomes remain binding.

## 17 December 2026 — Maerwynn Solmere full-length biography

- Added [21 — The Silence in the Seal](../manuscript/character-development/chapters/21-maerwynn-solmere-the-silence-in-the-seal.md), a 12,223-word pre-campaign, third-person-limited chapter for a major existing claimant whose earlier record explicitly lacked a private biography and a completed viewpoint chapter.
- The chapter moves beyond her claimant profile into household upbringing, estate work, documentary ethics, material consequences for petitioners, the memory of burned Lion Square registries, ambition, self-deception and relationships with Elsbeth Goldmere, Isolde Valemont, Edric Aldricson and a House Solmere adviser.
- Registered the chapter as file 22 in the existing completion set; the total is now 288,964 whitespace-delimited words. The existing chapter validator and exact-file register remain authoritative.
- Added a per-character biographical manuscript route and regression coverage. The route is authoring metadata only: it does not inject private prose into NPC knowledge, alter relationship axes, create campaign memories or change simulation state.
- The chapter leaves exact parentage/genealogy, romantic history, the charter's provenance and legal effect, all Elector votes and every claimant/campaign outcome unresolved. No supernatural material or changes to Eldar Garamov's binding canon are introduced.

**Evidence boundary:** The word-count and routing tests establish structural completion and integration, not a certificate of comparative literary superiority. Editorial reading and actual campaign playthrough remain necessary to assess long-term dramatic payoff.


## 18 December 2026 — Harlan Wycliffe full-length biography and role correction

- Added [22 — The Weight Behind the Load](../manuscript/character-development/chapters/22-harlan-wycliffe-the-weight-behind-the-load.md), an 11,141-word pre-campaign, third-person-limited biography for an existing major supporting character whose registered role had not yet been fully dramatized in a full-length viewpoint chapter.
- The chapter follows Harlan from a working transport household into the Great Survey and quartermaster service. It develops the private fear beneath his insistence on exact records, the difference between diligence and distrust, and professional tensions with Garran Holt, Ysabet Marlowe, Mistress Elowen, Cedric Ravenshield, Kael Draven, Seraphine Ashford, Odran Voss, Lucien Veyne and Aliya Jamiyeva.
- Corrected the literary profile and arc bible: Harlan is the Lord Quartermaster and Great Survey Keeper who safeguards the fourteen survey sheets and 121 principal pillar ledgers. Ysabet Marlowe remains Lord Treasurer; Garran Holt remains Castellan and Chief Steward.
- Registered the chapter and routed it through the existing per-character biography pointer. The route labels private history as authorial context rather than shared NPC knowledge. Tests verify the role, route, chapter metadata and minimum length.
- The chapter does not add named family NPCs, exact dates or ages, a romance, a secret faction, new deliveries, route permissions, Survey boundaries, military figures, campaign events, relationship deltas or runtime memories. The existing Volume XXIV Harlan–Ysabet route-and-repair scene remains intact and undated relative to this biography.

**Evidence boundary:** The exact word count and integration tests establish structural completion, not proof of literary superiority. Editorial reading and actual campaign playthrough remain necessary to assess long-running dramatic payoff.


## 18 December 2026 — Ysabet Marlowe full-length biography and treasury-history dramatization

- Added [23 — The Silver Before Winter](../manuscript/character-development/chapters/23-ysabet-marlowe-the-silver-before-winter.md), an 11,654-word pre-campaign, third-person-limited biography for the existing Lord Treasurer of Blackthorne Keep.
- The chapter follows Ysabet from a working household that teaches the difference between a promise and a payment through family fracture, mint and ledger work, professional advancement, an adult courtship that ends by mutual choice, the Small Sum Nobody Wants to Claim and the Honest Deficit.
- It adds a complementary view of the existing Harlan–Ysabet account review, and develops bounded professional relationships with Eldar, Harlan, Garran, Elowen, Aliya, Lucien and the Valedorn ambassadors.
- Registered and routed the chapter through the existing per-character biography pointer; added exact-count, viewpoint and role regressions; updated the relationship and voice guidance. The biography is authorial context, not shared NPC knowledge.
- No House Marlowe, named family NPCs, exact ages/dates, current affair, discrepancy culprit, financial totals, taxes, loans, deliveries, Elector votes, permanent policy, relationship delta or campaign outcome is created.

**Evidence boundary:** Chapter length and integration tests establish structural completion, not proof of literary superiority. Editorial review and actual campaign playthrough remain necessary.


---

## 18 December 2026 — Specialist, civic and dynastic character expansion

- Added three canon-bounded independent characters to the runtime roster: **Tavian Rusk**, **Arven Talm** and **Kerran Vale**. The registry now contains **101 canonical characters plus 12 regional leaders = 113 cognitive characters**; Vane Garamov retains his separate persistent-NPC path, for 114 literary-profile records.
- Tavian Rusk is an independent siege and counter-siege engineer. His four-load survey grew from the Sallow Gallery inspection failure; the apprentice injured in the partial collapse recovered. A player must explicitly assign and fund Tavian on a named active siege. The six-percent engineering modifier activates only after the readiness day and does not change troop strength, command or material availability.
- Arven Talm is a common-born lay preacher whose East Lantern Steps speech was misrepeated as a call to seize a relief store. His public correction, consent boundaries and attraction to public attention provide a civic-mobilizer archetype without creating ordination, doctrine, militia or automatic uprising.
- Kerran Vale is a Crown Custody Examiner whose prior review exposed an unobserved handover. His private working copy remains a protected authorial fact until a credible disclosure path; a custody gap is not proof of forgery or guilt.
- Deepened Queen Dowager Elenora Valemont's existing maternal-political arc. She retains her affection for Edric and her refusal to betray his hereditary claim, while her gatekeeping of counsel can strain his independent agency. The Last Testament, Elector votes and succession remain unresolved.
- Added four branch-dependent three-stage authored event chains across military, social, political and dynastic domains. Added character profiles, journey routing, voice/archetype distinctions, directed relationship foundations, discoverable archive cards and an explicit siege-assignment command.
- The existing 24 registered viewpoint chapters and their 312,729-word register remain unchanged. The new Volume XXIX is supplementary pre-campaign history, not a claim of four completed full-length viewpoint manuscripts.
- Validation principle remains unchanged: profile counts, authored event presence and structural tests do not certify literary superiority. Scene-level editing and actual campaign playthrough remain necessary.


## 18 December 2026 — Four approved Garamov Domain character integrations

The current runtime population is now **102 canonical characters + 12 regional leaders = 114 cognitive characters**, with **44 autonomous agents**. Four approved characters have been added without replacing any existing character or altering the world’s established political, military or economic totals:

- **Aveline Dorr:** Speaker of the Seven Hearths; community petitions, household impact, local legitimacy and customary-rights representation.
- **Halric Sorne:** First Justiciar of the Garamov High Court; independent judicial review, evidence provenance, appeals and remedies under the First Compact.
- **Dorrik Vask:** First Master of the Ironvein Guilds; mine safety, inspected production capacity, guild consent, industrial labour and military/civil contracts.
- **Tavian Rusk:** Sergeant-Major of the Black Banner, Keeper of the Field Roll, “The Iron Thread”; formalises Rusk’s Returning Line—Anchor, Count, Return—as an NCO recovery and accountability doctrine.

All four are present in the canonical character and location registries, cognitive dossiers, autonomous-agent profiles, daily schedules, directed relationships, literary profiles, journey routing, political lineage/organization data and the authored-event engine. Each has a three-stage choice-driven campaign arc and an original illustrated SVG portrait.

Tavian is already included within the existing 1,000 sworn. The Returning Line is not a guarantee of survival or a new military formation. Cedric retains operational command and second-in-command status; Aldwin retains deployments, readiness and formal drill administration; Kael retains assault command. No new company, troop billet, force count or readiness clock is created.

The four supplementary family histories are authored supporting figures rather than automatic runtime NPCs. The new histories are not misreported as completed 10,001-word viewpoint chapters. Outcomes remain player- and simulation-dependent; no supernatural element or predetermined betrayal is introduced.

## 19 December 2026 — Independent-cast history and relationship expansion

- Added [Volume XXX — The Accounts Behind the Road](../manuscript/character-development/expanded-journeys/30-the-accounts-behind-the-road.md) for the existing Mara Venn, Rellan Quist, Savin Merrow and Deren Kaust identities.
- Deepened established family backgrounds, formative choices, private contradictions and bounded professional relationships in the canonical independent-cast source.
- Routed the four characters to the supplementary history through game/character-journey-weave.js; live dialogue receives only the compact existing literary guidance, not the author-only prose.
- Added relationship-matrix, arc-bible and voice-guide entries plus a regression test for route completeness, single-viewpoint labels, substantive scene length, private-history isolation and index discoverability.
- No family members are registered as NPCs; no initial relationship deltas, campaign memories, contracts, deployments, verdicts or political outcomes are created. Savin's challenged deposition and Rellan's missing associate remain unresolved.

**Evidence boundary:** These are supplementary pre-campaign histories, not completed 10,001-word viewpoint chapters. Structural tests do not certify emotional impact; scene-level editorial review and campaign playthrough remain necessary.

---

## 19 December 2026 — Interlocking pre-campaign story cycle XXXI

- Added [Volume XXXI — The Marks We Could Not Make](../manuscript/character-development/expanded-journeys/31-the-marks-we-could-not-make.md), an authored pre-campaign cycle for nine existing characters: Aveline Dorr, Halric Sorne, Dorrik Vask, Tavian Rusk, Rellan Quist, Mara Venn, Deren Kaust, Savin Merrow and Kerran Vale.
- The roadwork sequence connects civic representation, judicial independence, guild production, engineering inspection, freight brokerage, weighing, contractor muster and testimony without assigning one character omniscient knowledge. Kerran's custody vignette remains a separate Valedorn episode; his retained copy is not disclosed.
- Added journey-weave references so each of the nine existing dossiers can discover the new supplementary history and story-cycle document. The source remains authorial; the prose is not injected wholesale into NPC dialogue or private memory.
- Expanded the Character Arc Bible, Relationship Matrix, Voice Bible and Voice Guide with the new internal contradictions, family pressures, professional edges, voice distinctions and continuity limits.
- Updated tests/character-literary-canon.test.mjs to require the new document, verify all nine supplementary routes and ensure each existing journey has the expected number of authored scene references.
- No runtime character, family NPC, relationship value, campaign memory, route, resource total, contract deployment, court finding, vote, betrayal or unresolved campaign outcome was added or changed.

**Evidence boundary:** The new file establishes a bounded set of authored pre-campaign scenes. Route and regression assertions establish discoverability and structural integration, not a claim that the entire cognitive cast has equal viewpoint coverage or that comparative literary superiority has been proven. Local Node validation remains required before a passing result can be claimed.


## 19 December 2026 — Valedorn court character deepening, Story Cycle XXXII

- Added [Volume XXXII — The Space Between Two Queens](../manuscript/character-development/expanded-journeys/32-the-space-between-two-queens.md), six third-person-limited pre-campaign scenes for Isolde Valemont, Elenora Valemont, Edric Aldricson, Maerwynn Solmere, Mirena Vaust and Othric Pell.
- The cycle expands the incumbent Queen's relationship to ceremony, the Dowager's fear of political irrelevance beneath maternal protection, Edric's desire to be heard as a person as well as a claimant, Maerwynn's courtesy without surrender, Mirena's temptation to manufacture certainty and Othric's sensitivity to exclusion.
- Updated the Arc Bible, Relationship Matrix and Voice Guide with each character's dramatic pressure, relationship boundaries and distinctive attention/rhythm.
- Routed the author-only cycle through the six existing character dossiers. The new prose is not copied into NPC dialogue prompts, private memory, public knowledge or numerical relationship state.
- Added regression coverage for all six routes, third-person-limited sections, private-history isolation and unresolved succession/evidence boundaries.
- No runtime identities, relationships, numeric state, secret holders, campaign events, votes, legal findings, treaty, alliance, betrayal, arrest or player outcome were added or changed. The Last Testament and Maerwynn's charter remain unresolved.

**Editorial boundary:** The cycle expands six existing characters through ordinary court interaction rather than adding a new archetype or copying a Game of Thrones plot. Structural checks establish route and continuity integrity, not a claim of literary superiority. Scene-level review and campaign play remain necessary.

## 19 December 2026 — Korvin Varga's literary journey integration

- Added [XXXIII — The Account Beneath the Mountain](../manuscript/character-development/expanded-journeys/33-the-account-beneath-the-mountain.md), four third-person-limited, pre-campaign scenes for the existing supplemental character Korvin Varga.
- The scenes develop his formative Ironvale survey error and professional self-correction, family influence, the institutional logic and weakness of the Five Measures, and his respect-based loyalty to Eldar Garamov.
- Routed Korvin through the existing `game/character-journey-weave.js` path and the existing supplemental literary profile. Only the compact role summary and safe runtime guidance are available to NPC dialogue; authorial family material remains in the history document.
- Added regression coverage for the four scenes, dossier journey pointers, author-only family separation, the existing Five Measures remit boundaries, the unmapped Crownless Deep and unresolved campaign outcomes.
- No new active NPC, surface entrance, route, settlement, province, population, workforce total, relationship score, campaign memory, secret holder, treaty, arrest, death or labor-reform result was added. Eldar's binding canon and all Deep Reach campaign arcs remain unchanged.

**Editorial boundary:** This closes a literary-routing gap, not a claim that Korvin's full lifetime or all five Measures' future officeholders are complete. Structural tests validate discoverability and boundaries; emotional impact and campaign payoff still require scene-level review and play.


---

## 20 December 2026 — Garamov Domain priority synthesis

The current role-based assessment is now consolidated in [Garamov Domain — Character, Location and Story Priority Audit](./GARAMOV_DOMAIN_PRIORITY_AUDIT.md). It separates Domain-wide institutional importance from the preferred central ensemble, identifies underappreciated Domain and wider-world characters, and ranks the next character and location story opportunities.

The current saved-file chapter register is 27/27 complete at 353,563 whitespace-delimited words. The earlier 50-point table in this document is retained as a historical editorial snapshot; it has not been rescored and must not be presented as a live comparative ranking. Chapter completion, profile coverage and automated routing do not themselves certify literary quality.

The new priority audit is an editorial reference only. It does not create or alter canon, offices, map geography, population, military totals, relationships, private knowledge or campaign outcomes.


## Toğrul Garamov — follow-up scene and live availability integration · 24 December 2026

Chapter 19, [Toğrul Garamov — The Black Thorn](../manuscript/character-development/chapters/19-togrul-garamov-the-black-thorn.md), has been extended with **The Silence He Preferred**. The scene shows Toğrul deliberately enjoying a household worker's hesitation and preserves the worker's later avoidance; it adds no named NPC, formal accusation, injury or new historical event. The chapter now contains **12,243 whitespace-delimited words**.

The gameplay integration also changes the tactical named-champion attachment from unconditional to presence-gated. The live Living Realm character-life record for `togrul_garamov` must place him at the player party's location and show him as available and not travelling, or a scripted scenario must explicitly set his presence. Absence removes only the name, portrait and champion modifier; the existing infantry division and total player manpower remain unchanged. Regression coverage includes present, absent, remote, travelling, recovering and scripted-override cases. The earlier 15 December aggregate figures above remain a historical snapshot, not the new chapter register total.


## 24 December 2026 — Ensemble realism and Peak Six / wider-world gameplay integration

The live population remains **139 cognitive characters** (127 canonical plus 12 regional leaders); the literary profile and journey registries contain **141 entries**, including the separate Vane Garamov and Evelyne Marcell records. The current authoritative chapter register is **27/27 completed files, 21 distinct viewpoint characters and 355,087 whitespace-delimited words**. Earlier population and chapter totals in this document are dated historical snapshots, not the current state.

The six Peak Six characters now have six additional third-person-limited, pre-campaign ordinary-life scenes in Volume XL, routed to their existing dossier journeys but kept out of live NPC memory, and six distinct three-stage campaign arcs (18 authored event stages and 54 choices) covering documentary integrity, bounded delegation, household mandate, contract/muster integrity, credit for work performed and lawful fosterage.

The five Volume XXXIX cross-realm chains are also registered in the live event expansion: 15 stages and 45 choices across threshold diplomacy, Compact courtesy, central-order debate, claimant document custody and protected public testimony. Together, Volume XXXIX and the Peak Six add **33 authored stages and 99 choices** through the existing event engine, NPC delta, personal-consequence, Chronicle and save/load paths. No new NPC, army, company muster, treaty, passage right, succession result, secret disclosure, resource pool or parallel quest/relationship engine is created.

The six Peak Six full-length 10,001-word viewpoint manuscripts remain outstanding. Volume XL is supplementary history and must not be counted as completing them. The new [Character Realism, Causality and Ensemble Consequence Contract](./CHARACTER_REALISM_AND_ENSEMBLE_CONSEQUENCE_CONTRACT.md) consolidates the editorial and gameplay acceptance gates; automation verifies structure and state invariants, not emotional impact or literary superiority.


## 24 December 2026 — Sovereign and Elector story/gameplay integration

Added [Volume XL — The Sovereign Debts and Seven Electoral Vows](../manuscript/character-development/expanded-journeys/40-the-sovereign-debts-and-seven-electoral-vows.md), with fifteen viewpoint-bounded histories for the seven imperial rulers, Valedorn's incumbent Queen and all seven Electors. The new cycle emphasizes independent lives, distinct political cultures, status and obligation, material scarcity, subtext and character-specific decision boundaries. It is routed through the existing journey-weave and dossier archive pointers as author-only history.

Added fifteen three-stage authored campaign arcs: **45 stages and 135 choices**. The existing authored-event builder attaches the character-specific institutional counter to each branch. The simulation engine writes the chosen stage to politics.sovereignElectorLedger; the Royal Court displays the two political groups and their recent attributed decisions in Realm Intel. The ledger is bounded, attributed, save-persistent and additive to the existing event pipeline.

Coverage: Rovan III, Darius Varkhan, Arslan Temur, Yseld Avarenne, Talia Ordel, Ysra Hald, Maelin Thornhart, Isolde Valemont, Aurelian IX, Cedric Ashbourne, Valric Thornwall, Elsbeth Goldmere, Othmar, Oswin Ironholt and Lysa Quill.

**Invariant:** These are records of player decisions, not automatic outcomes. They do not cast Elector votes, recognize claimants, create treaties, transfer sovereignty, add troops, change resource baselines, guarantee cargo, approve roads or change jurisdiction. No private biography is injected into NPC memory or dialogue. The four-of-seven recognition rule, existing seven-axis directed relationship model, all role boundaries and all unresolved campaign outcomes remain intact.

Regression coverage added in tests/sovereign-elector-integration.test.mjs. Authored-event deck expectations updated from 586 authored expansions / 54 authored arcs to **631 expansions / 69 arcs**; the full deck is **662 events / 1,986 choices** including the existing 31-event foundation. CI and full local validation must be checked before claiming the integration fully passes.


## 24 December 2026 — Regional polity story and gameplay integration

Added [Volume XLI — The Roads Must Answer](../manuscript/character-development/expanded-journeys/41-the-roads-must-answer.md), a supplementary story cycle for all seven living empires plus the Marcher League, Veyrmark and Lumenhold. Its thirty viewpoint-bounded story treatments focus on Garam winter provisioning and watch relief, Ashen provincial receipts and road repair, local mandates, water and remount allocation, pass engineering, river gauges and receipts, harbour readiness, forest and Guest Right, neutral credit and safe-conduct, and sanctuary capacity.

The cycle is routed through the existing character journey registry for thirty existing NPCs. It is authorial context, not automatic NPC memory or dialogue. Ten three-stage event chains (30 events / 90 choices) are wired into the live authored-event expansion. The existing consequence builder supplies local settlement, polity, institution, NPC-goal, route-where-registered and relationship effects; the existing engine records the selected branch, participant memory, Chronicle and save/load outcome. Later stages require the exact prior player branch.

The authored event deck now contains **694 expansions** and **725 total events** (including the 31-event foundation), **2,175 choices**, **90 authored three-stage arcs / 270 stages**, and **95 total three-stage chains** including five legacy chains. Domain counts are political 115, military 112, economic 115, diplomatic 78, social 90, dynastic 56, personal 83 and sovereign 45.

**Canon and gameplay boundaries:** no new active NPC, polity, office, army, fleet, company, route, resource pool, permanent law, toll right, treaty, passage permission, Electoral vote or succession result is created. Forecasts are not receipts; inspection is not repair; crew lists are not sailing strength; a charter is not universal consent; sanctuary is not endorsement. The seven empires, Valedorn's kingdom status, the Garamov Compact, the Marcher confederation, Veyrmark neutrality and Lumenhold's independent Church authority remain distinct. All campaign results remain player-contingent.

Regression coverage updates the event totals and asserts all ten chains, their existing NPCs, branch-specific follow-ups and persistence through save/load. The thirteen-dimension assessment rubric has been added to the realism contract. Automated checks establish structural and state integrity; they do not claim that prose quality or emotional impact has been fully human-reviewed.

## 29 December 2026 — Volume LXX retrospective biography and dossier integration

Added [Volume LXX — The Things the Ledger Could Not Carry](../manuscript/character-development/expanded-journeys/70-the-things-the-ledger-could-not-carry.md), a retrospective collection for six existing characters: Berric Kest, Deren Kaust, Albrecht Silvermint, Zahra al-Khalid, Freya Skarsdottir and Arven Talm. It adds biographical synthesis and four interwoven past-history cycles. It deliberately does not duplicate the paired Edran/Tavren biographies in Volume LXVII or the separately merged Volume LXIX.

The Godot dossier integration expands the six existing public-facing biographies and adds four public-safe historical Archive records, ext_1094–ext_1097, linked through the existing archiveRecordIds path. The dossier book already renders those links; no new UI, campaign dispatch, scene, quest, mission, authored event, Chronicle entry, relationship delta, NPC-memory injection, resource or save field is introduced. The 134-character roster remains unchanged and save version remains 6.

Regression coverage checks the six biography statuses, preserved ages and primary Archive identities, four Archive records and their dossier links, unchanged roster size, and the absence of a new campaign-state chain. Structural tests do not certify emotional impact; prose remains subject to human editorial review.

## 30 December 2026 — Volume LXXII retrospective biographies and Archive integration

Added [Volume LXXII — The Ledger of Borrowed Voices](../manuscript/character-development/expanded-journeys/72-the-ledger-of-borrowed-voices.md), a six-character retrospective manuscript for Aveline Dorr, Halric Sorne, Kerran Vale, Chancellor Lady Mira Solen, High Justiciar Edwyn Marr and Provost Gideon of the River Ford. Four interconnected past-history cycles examine representation and consent; document copying, custody and independent corroboration; chancery summaries and local mandates; and the unequal costs of institutional shorthand. Each biography includes a formative error, private motive, moral contradiction, seven-axis psychology, unspoken debt and adversarial limits.

Godot integration adds public-safe Archive abstract ext_1099, links it from the six existing archiveRecordIds while preserving each primary record, and reuses the existing Royal Archive and character dossier renderers. The full manuscript remains authorial history; the public abstract excludes Kerran's private-copy details, the limited Mira–Gideon correspondence and other private motives. No character ID, present-day scene, encounter, quest, mission, dispatch, campaign event, player choice, Chronicle entry, relationship change, NPC-memory injection, resource, route, settlement, office, law, treaty, legal finding, save field or save version is added. The cumulative Archive contains 1,100 cards; the 134-character roster and save version 6 remain unchanged.

Regression added in black_warrant_godot/tests/test_volume_lxxii_borrowed_voices.gd and test_dossier_archive_integrity.gd. Count-dependent existing Archive tests and metadata are updated to 1,100. Structural tests establish roster, link, visibility and state-boundary integrity; they do not substitute for human review of emotional impact or prose quality.


## 30 December 2026 — Volume LXXIII Garamov historical reckoning

Added [Volume LXXIII — The Left Hand and the Second Signature](../manuscript/character-development/expanded-journeys/73-the-left-hand-and-the-second-signature.md), a retrospective expansion connecting Serella's lasting wrist injury, Eldar's public sentence against Serad Veyl, Elira's Bitterglass custody death, Zarek Shivergaol's bounded administrative complicity and Toğrul's private non-fatal assault on the Custody Warden. It adds no new active character and does not turn the connected histories into a conspiracy.

The authorial canon fixes Serad's execution method as severing his left hand at the wrist followed by beheading, personally carried out by Eldar under the reopened High Court's sentence. Toğrul's assault permanently impairs the Warden's signing hand but does not kill him, establish a murder verdict or satisfy the player's two-source identity gate. The Warden remains alive in Rimegard at Campaign Day 1 and unresolved after the Day-32 Halvar reckoning.

Godot exposes only the public-safe historical summary as read-only Archive record ext_1100, linked from Eldar, Serella and Toğrul's existing dossiers. The public card names the Warden by office only and never exposes Zarek's personal name. No campaign state, dispatch, quest, mission, encounter, NPC memory, relationship delta, resource, location, character or save field is added. The Archive increased to 1,101 records at that milestone; the 134-character roster and save version 6 remained unchanged.


## 30 December 2026 — Volumes LXXIV–LXXIX: interconnected relationship histories

Added six retrospective manuscripts for thirty-five existing characters: engineering/material/transport/payment; household care/records; Banner signal/command; next-generation correspondence; Elector institutional disagreement; and commerce/settlement. The adversarial review rejects unsupported villain explanations: engineering variance is not theft, linen discrepancy is not theft, signal failure is not treachery, heirs form no secret alliance, Electors form no coordinated bloc, and invoice ambiguity is not a fraud finding. Godot exposes read-only Archive records ext_1101–ext_1106 and navigable descriptive relationship links through existing dossier views. No relationship deltas, NPC memories, campaign state, events, scenes, quests, missions, new NPCs, locations, offices, resources or save migrations are added. Roster remains 134; Archive totals 1,107 at this milestone; save version remains 6.


## 30 December 2026 — Volumes LXXX–LXXXIII: the relationship web continued

Added four retrospective pre-Day-1 manuscripts for twenty-one existing characters. The histories cover palace/household access and precedence; institutional faith, finite almonry capacity and clinical limits; winter labour and the human burden beneath seasonal totals; and a diplomatic assurance draft that was never dispatched. They deliberately avoid repeating the previous bank/credit, Thornwald bank/kiln, grain discrepancy, East Lantern Steps or invoice histories. Ilyan Serat is kept distinct from Ilyan Sorell. The public Godot Archive now exposes ext_1107–ext_1110 and 32 directed descriptive dossier relationship links; Celeste Morn and Solon Vane receive concise established-office biographies. These remain read-only retrospective records: 134 characters, 1,111 Archive cards, save version 6, no campaign-state, relationship-axis, NPC-memory, quest, mission, event, scene, dispatch, route, resource, office or save-field change. Automated coverage is added in `test_relationship_history_volumes_lxxx_lxxxiii.gd`; literary quality remains subject to scene-level editorial judgment, not an automated score.
