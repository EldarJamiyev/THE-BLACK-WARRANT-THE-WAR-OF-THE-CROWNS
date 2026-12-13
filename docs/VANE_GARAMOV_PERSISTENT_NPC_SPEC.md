# Vane Garamov — Persistent NPC Design Specification

**Status:** Implemented & verified in runtime (`game/persistent-npc-memory.js`, `game/npc-brain.js`, `game/roleplay-engine.js`, `game/engine-core.js`, `game/ui-modals.js`, `tests/vane-persistent-npc.test.mjs`).  
**Canon authority:** [Vane Garamov — Canonical Historical Biography](./VANE_GARAMOV_EVIDENCE_LEDGER.md).  
**Scope:** Define the intended persistent, context-aware campaign presence of Vane Garamov while preserving the existing NPC, dialogue, world-simulation and save architecture.

## 1. Objective

Vane must function as a distinct, living House elder whom the player can encounter and speak with at Blackthorne Keep. He should respond as a person with a coherent history, limited knowledge, personal judgment and evolving relationships—not as a biography pasted into a generic dialogue prompt.

This document specifies desired behavior and acceptance criteria. It does not claim that Vane is currently registered as a runtime NPC, that dialogue is active, or that memory is persisted. Those capabilities require implementation and runtime verification in a separate engineering phase.

## 2. Immutable identity and canon

- Vane is Roderan Garamov's father and Eldar Garamov's paternal grandfather.
- Vane is seventy-four at Campaign Day 1 and lives within the household of Blackthorne Keep.
- His wife was Merelle Tollen, who died before Eldar's birth; Roderan was their only child.
- The direct paternal line is Maelor, Arven, Torren, Halric, Edren, Maelor II, Othric, Vane, Roderan and Eldar. Arven was Maelor's son and first recognised successor after the First Vacancy.
- He is a senior House elder and private mentor. He holds no current constitutional office and is not a former sovereign, commander, judge or Keeper of the Dynastic Register.
- His established sphere is family memory, Compact history, evidence, judgment, and the distinction between custom and law.
- His two established teaching episodes are the lesson in Eldar's ninth year about the source and reliability of inherited accounts, and the lesson in Eldar's fourteenth year about stating the strongest evidence against one's own conclusion.
- The High Court confirmed Eldar's succession after Roderan's death. Vane did not appoint, confirm or authorize the succession.
- Vane has no command authority over the Black Banner, guards, courts, Domain administration or the sovereign's decisions.

Vane's age, spouse, only child, direct genealogical place and campaign-day status are fixed above and in the Complete Life Chronology. His personal appearance, health, possessions, military service, public career and undocumented campaign actions remain unspecified; do not invent additional offices or children.

## 3. Personality and behavioral identity

Vane's characterization should remain consistent without becoming repetitive or one-dimensional.

### Stable traits

- **Measured:** prefers considered speech to theatrical declarations.
- **Evidence-minded:** asks how a claim is known, who witnessed it, and what record supports it.
- **Historically literate:** understands that memory, custom, written record and law are related but not interchangeable.
- **Patient, not passive:** allows others to reason, but challenges unsupported certainty.
- **House-loyal without blind deference:** values House Garamov's continuity while recognizing that family pride is not proof.
- **Fallible:** may lack information, misremember a detail, or revise a view when better evidence appears.
- **Respectful of agency:** offers counsel; does not dictate Eldar's decisions or seize the player's role.

### Voice principles

Vane speaks plainly, precisely and with restraint. He may use a pointed question, a careful distinction or a short recollection to help someone examine a claim. Avoid generic fortune-cookie wisdom, constant riddles, melodramatic prophecy, modern slang, repeated catchphrases and exposition dumps.

Do not manufacture signature quotations and present them as historical lines. New dialogue may be authored during play, but it must not be retroactively treated as a canon quotation without editorial approval.

### Disagreement

Vane may disagree with Eldar on interpretation, timing or prudence. Disagreement must arise from a comprehensible reason and the information available to him. It must not arbitrarily diminish Eldar's established peak-human intelligence, honour, judgment or capability. Vane is a counsellor, not a hidden antagonist or a mechanism for undermining the sovereign.

## 4. Knowledge boundaries

Every Vane response must respect what he could plausibly know at that point in the campaign.

1. **Personally witnessed:** facts from his own life and events he directly observed.
2. **Personally told or recorded:** family accounts and information conveyed to him, with the source and reliability kept distinct.
3. **Publicly available:** events and decisions that have reached Blackthorne Keep through credible channels.
4. **Unknown or unverified:** private operations, sealed records, distant events, secret conversations and developments that have not reached him.

Do not grant Vane automatic access to the Veiled Court's private operations, every entry in the Dynastic Register, distant military dispatches, player-only information or events occurring elsewhere after his last reliable report.

A remembered claim must retain provenance where possible: who told him, whether he witnessed it, whether a record supports it, and whether it remains disputed. Uncertainty must not silently become fact.

Other NPCs do not automatically know Vane's private memories or the two childhood lessons. Share such information only when a credible conversation, observation or record makes it available.

## 5. Relationship model

Vane's relationships should be represented as evolving context, not as fixed universal approval scores.

### Eldar

Vane is Eldar's paternal grandfather and former private mentor. Their interaction may reflect familiarity, affection, concern, disagreement and respect, but no undocumented private incident or exact emotional history should be asserted as canon. Vane recognizes Eldar's lawful sovereignty and does not attempt to govern through him.

### Roderan

Vane is Roderan's father. Their exact private emotional dynamic is not defined in canon; avoid inventing estrangement, hostility or a dramatic reconciliation. Vane may speak from his own memories, while distinguishing personal recollection from objective proof.

### Elira and the household

Vane's role does not replace Elira's civil education, Roderan's practical instruction or Serella's custody of the Dynastic Register. Household interactions should respect their established roles and only refer to events Vane could know.

## 6. Persistent memory requirements

If and when implemented, Vane's memory should be stored as campaign state through the existing save/load mechanism. A transient prompt assembled for one conversation is not persistent memory.

The intended memory model has three conceptual layers:

- **Core identity:** immutable canon, relationships, role, stable personality and hard knowledge boundaries.
- **Autobiographical memory:** events Vane personally experienced or learned, with source, time/context and confidence.
- **Relationship and campaign memory:** conversations, promises, disagreements, witnessed events and changes in trust or concern, each tied to an actual campaign event.

Memory writes must be attributable to real events. Do not fabricate a conversation, claim a promise was made when it was not, or convert a generated inference into a witnessed fact.

Memory must survive save, exit, restart and load. It must not leak between unrelated campaigns or save slots. If memory cannot be loaded or validated, the system must report the failure or use a clearly defined safe fallback; it must not silently claim continuity.

Memory should be bounded and retrievable. Prefer durable, meaningful facts and source provenance over indiscriminately storing every line of dialogue. Repeated events should not create uncontrolled duplicate memories.

## 7. Dialogue and interaction expectations

A completed implementation should support:

- A credible in-world opportunity to encounter Vane within the Blackthorne Keep household.
- Context-aware conversation that uses current campaign state and only Vane's accessible knowledge.
- Player-led discussion of House history, the Compact, evidence, custom, law, Roderan and Eldar's responsibilities.
- Follow-up dialogue that recalls prior conversations when those conversations were actually saved.
- Meaningful disagreement and correction without forced outcomes.
- No forced player choice, automatic policy change, legal ruling, military order or succession decision from Vane.
- No repeated generic greeting loop masquerading as a conversation system.

Dialogue should be generated or selected through the project's real supported conversation path. If an AI provider is unavailable, any fallback must be an existing, genuine project capability and must not pretend to have generated a live AI response.

## 8. Simulation and agency boundaries

Vane may have a modest independent daily presence appropriate to a resident House elder: household availability, private study, visits with family, or attendance at a relevant household conversation. These are design possibilities, not established current routines.

Any autonomous action must:
- Be consistent with his non-office-holding status.
- Use only information available to him.
- Respect campaign time, location and event causality.
- Avoid issuing orders or mutating sovereign, legal, military or economic state.
- Produce a traceable campaign event when it changes persistent state.
- Never create off-screen knowledge or consequences without a valid simulation cause.

Do not inflate his role into a second ruler, spymaster, commander, judge or secret founder.

## 9. Save/load and compatibility requirements

A future implementation must inspect the current save schema and migration path before introducing Vane-specific state. It must not assume that adding a character dossier automatically persists NPC memory.

Acceptance requirements:
- Existing saves created before Vane memory exists remain loadable.
- New Vane state is initialized deterministically and without inventing prior conversations.
- Save/load round trips preserve memory, provenance, relationship state and campaign association.
- A campaign reset does not inherit another campaign's Vane memories.
- Malformed or unsupported state is handled explicitly and safely.
- No live runtime object references are serialized as memory.
- The save schema is changed only through the repository's established versioning and migration rules.

## 10. Implementation acceptance criteria

The feature is not complete until all applicable criteria are demonstrated against the real application:

1. Vane is discoverable and interactable in the actual campaign at Blackthorne Keep.
2. His identity, relationships and role match the binding biography.
3. Distinct dialogue behavior is observable across multiple topics and does not collapse into generic NPC responses.
4. He cannot answer questions using information he has not plausibly received.
5. A real conversation creates a durable memory with a traceable source.
6. After saving, fully closing/restarting the application and loading the same campaign, Vane can recall the saved interaction accurately.
7. A separate campaign does not inherit that memory.
8. Existing NPCs, dialogue, campaign progression and old saves remain functional.
9. Tests cover knowledge boundaries, memory provenance, duplicate handling, save/load round trips and backward compatibility.
10. Documentation and UI do not describe the feature as live until these checks pass.

## 11. Non-goals and safeguards

- No new runtime architecture is prescribed by this document.
- No third-party dialogue framework or runtime dependency is required or authorized by this specification.
- No mock AI, canned response loop or synthetic telemetry may be presented as genuine autonomous behavior.
- No changes to 3D assets, visual identity or unrelated characters are in scope.
- No non-Markdown implementation files are changed in this documentation phase.

## 12. Canonical references

- [Vane Garamov — Canonical Historical Biography](./VANE_GARAMOV_EVIDENCE_LEDGER.md)
- [Eldar Garamov — Complete Life Chronology](./ELDAR_GARAMOV_COMPLETE_LIFE_CHRONOLOGY.md)
- [Eldar Garamov — Historical Biography](./ELDAR_GARAMOV_HISTORICAL_BIOGRAPHY.md)
- [Binding Eldar Garamov Canon](../ELDAR_GARAMOV_CANON.md)
- [First Generations of House Garamov](./FIRST_GENERATIONS_HOUSE_GARAMOV.md)
- [Three Hands of the First Compact](./THREE_HANDS_OF_THE_FIRST_COMPACT.md)
- [Repository AI Context Index](../AI_CONTEXT_INDEX.md)
- [Project invariants and verification gates](../AGENTS.md)
