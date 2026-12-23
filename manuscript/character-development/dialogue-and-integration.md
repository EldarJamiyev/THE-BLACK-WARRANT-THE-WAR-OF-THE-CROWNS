# Character Voice, Psychology and Runtime Integration Standard

## 1. Voice is a pattern of attention

A distinctive voice is not a list of catchphrases. It is what a person notices, the questions they ask, what they omit, how they argue, how they handle uncertainty and what they believe words can accomplish.

Build a voice card for every principal character:

- preferred level of formality;
- sentence length and rhythm under calm conditions;
- speech changes under pressure;
- favourite kinds of evidence;
- subjects the person avoids;
- use of humour, irony and silence;
- how the person asks for help;
- how the person refuses;
- how the person speaks to equals, subordinates, family and adversaries;
- phrases or verbal habits to avoid because they sound like another character.

### Initial voice direction

| Character | Attention pattern | Speech behaviour to develop |
|---|---|---|
| Eldar | Evidence, duty, people affected, lawful authority, practical consequence | Precise and restrained; asks focused questions; does not need to proclaim his own virtue |
| Aliya | Human cost, civil obligations, accounts, delivery and fairness | Clear, composed and practical; firm without borrowing Eldar's command voice |
| Serella | Provenance, precedent, continuity, wording and institutional memory | Deliberate and exact; can expose an assumption by asking for its source |
| Cassian | Incentives, access, timing, leverage, motive and what remains unsaid | Persuasive and layered; tests reactions without turning every line into a riddle |
| Cedric | Readiness, chain of command, risk, equipment and the people who must execute an order | Direct, operational and candid; explains the cost of an impractical instruction |
| Rovan III | Northern security, constitutional obligations, winter and the interests of his realm | Royal but pragmatic; speaks as a ruler who must answer to institutions and people |
| Isolde | Continuity, recognition, public confidence and the capital's administrative reality | Controlled and politically aware; distinguishes possession of an office from legitimacy |
| Edric | Inheritance, evidence, duty and the meaning of his father's will | Personal and questioning; does not speak only in the voice of his supporters |
| Roderic Vael | Order, security, command and the consequences of delay | Decisive and forceful; his argument must remain intelligible even when rejected |
| Maerwynn Solmere | Records, history, authentication and the difference between precedent and entitlement | Patient and exact; lets a document's wording do work before making a claim |
| Darius Varkhan | Administrative capacity, infrastructure, military preparation and control | Analytical and controlled; treats systems as instruments with human consequences |
| Arslan Temur | Water, movement, remounts, route knowledge and reciprocal obligation | Direct and culturally grounded; avoid generic “steppe warrior” phrases |
| Yseld Avarenne | Coordination, mountain institutions, diplomacy and regional consent | Measured and diplomatic without becoming vague |
| Talia Ordel | River operations, convoy movement, cargo, tolls and downstream effects | Concrete and operational; turns abstractions into delivery questions |
| Ysra Hald | Navigation, sea lanes, crew readiness, island obligations and maritime leverage | Confident and practical; avoid reducing her to a pirate stereotype |

These are starting directions. Final voice cards must be based on actual scenes and checked against each character's education, region, class, office and personal history.

## 2. Dialogue must contain action

A dialogue scene should do more than exchange information. At least one of the following should change during it:

- the speaker's understanding;
- the listener's understanding;
- a relationship;
- a decision;
- a promise;
- a boundary;
- a political commitment;
- the distribution of risk;
- the information available to one side.

Use subtext where the character has a reason not to say something directly. Do not make every exchange cryptic. People who trust one another can speak plainly. People under time pressure may skip ceremony. A courtier may be indirect because access and status matter. A commander may be blunt because an unclear order can cost lives.

### Dialogue failure modes to remove

- Every character sounding like the author.
- Every character speaking in polished maxims.
- Repeating the same exposition in multiple conversations.
- Explaining a character's intelligence after they have already demonstrated it.
- Confusing rudeness with strength or silence with depth.
- Making political dialogue a sequence of convenient threats.
- Giving a character knowledge they could not have acquired.
- Letting dialogue override the legal authority of a character's office.

## 3. Psychological depth without arbitrary flaws

A psychologically rich character does not need a randomly assigned trauma or secret vice. Their psychology should be causally related to experience and current obligations.

For each principal character, distinguish:
- **need:** what would make their life or worldview more secure;
- **want:** what they are actively pursuing;
- **fear:** what they anticipate losing;
- **belief:** what they think is true about people or institutions;
- **blind spot:** what their belief makes difficult to see;
- **boundary:** what they will not do;
- **pressure:** what could test that boundary;
- **defence:** how they protect themselves emotionally or politically;
- **cost:** what their habitual method makes harder;
- **change:** what could revise their understanding.

These fields are authoring questions, not mandatory defects. Do not use a blind spot to lower Eldar's canonical intelligence. For Eldar, tension can arise from a correct analysis that still leaves competing duties, finite time or irreversible consequences.

## 4. NPC memory and dialogue-context contract

When the literary material is approved, game integration must preserve these distinctions:

1. **Biographical canon:** stable facts about identity, chronology, family, education, offices and documented incidents.
2. **Personal memory:** events the NPC personally witnessed, experienced or was credibly told.
3. **Current belief:** the NPC's interpretation, which may be incomplete or mistaken.
4. **Rumour:** information with uncertain provenance; never silently promote it to fact.
5. **Current objective:** what the character wants now, separate from historical biography.
6. **Relationship state:** trust, obligation, affection, conflict and boundaries grounded in prior interactions.
7. **Speech style:** the voice rules supported by authored dialogue.
8. **Knowledge boundary:** what the character could know at the current date, place and information state.

Do not stuff entire biographies into every prompt. Retrieve only relevant, authorized context for the current character, scene, topic and remembered events. Preserve the existing prompt architecture and offline fallback. A live AI provider must not be able to rewrite canon, manufacture a historical event or grant an NPC knowledge they do not possess.

## 5. Runtime integration order

Do not change gameplay statistics merely to represent literary depth. Integrate in this order:

1. Reconcile character identity, title, office, family and chronology across authoritative sources.
2. Add structured literary references or compact context records only where the current architecture can consume them.
3. Connect personal-memory retrieval to actual witnessed or reported events.
4. Add voice guidance to dialogue context without replacing deterministic offline behaviour.
5. Update archive dossiers to distinguish confirmed biography, current role, personal viewpoint and rumour.
6. Add regression tests for knowledge limits, stable identity, relationship links and canon-preserving dialogue.
7. Verify save/load and export parity if new persistent relationship or memory fields are introduced.

Potential touchpoints in the existing project include `game/canon-data.js`, `game/political-registry.js`, `game/npc-brain.js`, `game/gemini-bridge.js`, the archive dossier components and relevant tests. These are inspection targets, not permission to redesign the runtime.

## 6. Comparative evaluation protocol

Use the 100-point framework in this directory. For each comparison with a major Westeros character, write a short evidence sheet:

- the comparable craft dimension;
- the exact Black Warrant scenes that demonstrate it;
- the comparable Westeros scenes or source version being assessed;
- what each character does especially well;
- where the evidence is incomplete;
- a conclusion limited to the dimension actually compared.

Distinguish book canon from television adaptation. Do not mix different versions without labeling them. A duel winner is not automatically the better-written character. A political victory is not proof of psychological depth. A higher score is meaningful only when the underlying scenes justify it.

## 7. Testable editorial checks

A future validator or editorial test should be able to detect:

- missing character IDs and broken manuscript links;
- duplicate or conflicting identity records;
- age, location, office and family contradictions;
- ancient-era files containing Eldar-lifetime events;
- unapproved changes to fixed casualty or injury records;
- private events disclosed to characters without a plausible route;
- a runtime persona that contradicts binding canon;
- dialogue context that labels rumours as confirmed facts;
- a chapter below the 10,001-word minimum;
- a finished chapter with multiple controlling viewpoints.

Automated checks can prove structure, references and declared data invariants. They cannot prove emotional impact, literary originality or a character's depth. Those require a scene-level human editorial review with citations to the actual manuscript.


---

## 8. Runtime Knowledge-Boundary & Courier Enforcement Contract (Post-Audit Update)

Following a full forensic audit of the live dialogue and realm simulation (`game/gemini-bridge.js`, `game/living-realm.js`, `game/npc-brain.js`, verified by `tests/cassian-knowledge-boundaries.test.mjs`), the following strict technical and literary contracts now bind both live LLM prompts and deterministic offline dialogue synthesis:

### 8.1 Cassian Confidential-Inquiry Gating (`game/living-realm.js` & `game/gemini-bridge.js`)

1. **Initial Campaign Day 1 Holder Set:**
   - `createInitialCassianInquiryState()` authorizes **only** `['cassian_garamov', 'severic_nhal']` on Campaign Day 1 · 06:00.
   - `eldar_garamov` is explicitly **excluded** from initial `authorizedSecretHolders` and may never receive the confidential Cassian dossier until physical campaign investigation earns corroborated proof.
2. **Zero Character-ID or Keyword Bypasses:**
   - Dialogue prompt builders (`buildDialogueSystemPrompt()`, `buildDialogueContextPacket()`) must **never** grant `cassianInquirySummary` by hardcoded character ID (`odran_voss`, `aliya_jamiyeva`, `serella_garamov`) or by fuzzy string matching (`knownSecretsText.includes('cassian')`).
   - Every non-originator speaker receives `cassianInquirySummary: null` unless one of three verifiable runtime conditions holds:
     - the speaker is explicitly recorded in `authorizedSecretHolders` after verified evidentiary acquisition (`verified === true`, `confidence >= 0.72`),
     - the speaker holds an explicit epistemic secret record (`secret_cassian_veiled` or `secret_cassian_proved_*`), or
     - formal public High Court exposure has explicitly lifted secrecy (`secretProtected === false`).
3. **Two-Source Corroboration Rule (`evaluateCassianEvidence()`):**
   - Unverified single-source rumours (`verified: false` or confidence `< 0.72`) never authorize any household member—not even Odran Voss or Eldar Garamov—to access confidential inquiry summaries.
   - Only when verified evidence from a specific provenance (for example, `Odran Voss Counter-Watch`) enters the state does that verified collector gain scoped holder access; Eldar Garamov gains authorized dossier visibility only when **at least two distinct verified evidence kinds** satisfy the corroboration threshold (or when explicit authorized transfer/confession occurs).
4. **Private Household Judgment & Severic Nhal Restraint:**
   - When Eldar resolves Cassian's case via **private household judgment** (`stage === 'judged'` with `secretProtected === true`), unauthorized third parties (such as Aliya, Serella if not explicitly admitted, or external envoys) continue receiving `cassianInquirySummary: null`—preventing sealed domestic accountability from leaking across the court.
   - In both live context packets and offline dialogue (`synthesizeOfflineDialogue()`), **Master Severic Nhal** receives only his restricted commercial-leverage framing and **never** discloses `4,200 SM` or Cassian's Valedorn promissory notes unprompted to Eldar before Eldar has acquired debt-ledger proof, initiated confrontation, or opened public proceedings (`compelledByDebtSM` remains `null` until proved).

### 8.2 Day 1 · 06:00 Physical Courier Propagation Rule (`game/npc-brain.js` & `game/living-realm.js`)

1. **Valedorn-Local Confirmation Only at Dawn Watch:**
   - At **Campaign Day 1 · Late Autumn · 06:00**, only characters physically located inside **Valedorn** (`valedorn` / `valedorn_city`) initialize with confirmed episodic memory of **King Aldric III's** death.
2. **Non-Valedorn Courier Wait State:**
   - Characters at **Blackthorne Keep** (Eldar, Aliya, Serella, Cassian, Cedric, Odran, Lucien, Kael, Aldwin, Vane), **Rimegard** (King Rovan III), **Aurevannis** (Darius Varkhan), and all other non-Valedorn seats initialize with grounded late-autumn readiness memories awaiting physical couriers over mountain passes and river roads—never instantaneous Dawn Watch news of Aldric III's death.
3. **Consistency Across Offline, Live, and Manuscript Registers:**
   - Chapter 03 (`03-eldar-the-weight-of-the-black-stone.md`), Chapter 04 (`04-cassian-the-price-of-a-secret.md`), the four Eldar companion scenes, and the live runtime state now enforce the exact same Day 1 epistemic horizon—guaranteeing that dialogue, dossiers, chronicles, and automated regression tests (`tests/cassian-knowledge-boundaries.test.mjs`) speak with a single, airtight voice.


## 9. Scene-to-Runtime Character Consequence Contract

The [Relationship Consequence Architecture](./relationship-consequence-architecture.md) expands the existing directed relationship model without creating a parallel score system. Use the current dimensions and memory systems. A scene must not manufacture a relationship delta simply because the protagonist selected a dialogue response.

A consequential dialogue or event should expose a causal sequence:
- **Trigger:** what happened in the world;
- **Knowledge:** what this character actually witnessed, heard or proved;
- **Interpretation:** the character's own explanation, which may be incomplete;
- **Choice:** what the character says or does;
- **Response:** how the other person reacts based on their own knowledge;
- **Memory:** which parts are salient, and with what confidence and provenance;
- **Later behaviour:** a changed habit, willingness, access, promise, refusal or boundary;
- **Aftermath:** repair, continued damage, or deliberate non-resolution.

The same event may change each participant differently. Respect may increase while affection falls; trust may improve while resentment remains; public standing may rise while private access is withdrawn. No apology or confession forces forgiveness.

## 10. Anti-Homogenisation Scene Grammar

Do not use one default scene pattern for the whole cast. A council report and an audit may suit Serella, Odran or Lucien, but the same structure must not dominate Eldar, Aliya, Cassian, Hadrik, Caelia, Kael or Isolde. For each major chapter, deliberately vary:
- setting (home, workshop, road, market, household meal, watch post, infirmary, council);
- immediate want (comfort, recognition, time, safety, money, companionship, a finished task, a withheld answer);
- scene method (action, conversation, observation, interruption, negotiation, memory, refusal, repair);
- emotional register (humour, embarrassment, anger, grief, tenderness, impatience, relief);
- outcome (decision, new evidence, changed relationship, refused request, fulfilled obligation, unresolved question).

A scene should not end merely because the author has summarised its principle. It should end when a person has done something that changes the next moment or has consciously chosen not to act.

## 11. Integration Guardrails

The three new narrative architecture documents are authoring guidance. They do not request a second relationship store, new event engine or alternative NPC identity registry. Any later runtime integration must reuse the existing NPC dossier, political registry, persistent memory, campaign event engine and story-flag structures. Changes to runtime schemas require save/load, offline/live dialogue and regression parity tests.

All existing Day 1 Cassian confidentiality and physical courier rules remain unchanged. No private authorial viewpoint may leak into another NPC's dialogue packet. Rumour remains rumour. Event consequences must have valid actors, actual resource changes, traceable memory provenance and later behavior that can be observed.


## Toğrul Garamov — voice and dialogue integration

Toğrul's speech is low, rough, blunt and economical. Stillness and direct attention carry more threat than constant shouting. His attention tends toward immediate physical facts: distance, armour, reach, readiness, terrain, injury and the person he has been assigned to protect. He should not deliver political lectures, grand strategic exposition, constant threats or claims to command.

With Eldar, his voice becomes familiar and immediate. He answers plainly, accepts correction and obeys a clear authenticated order without bargaining. With Serella, Aliya, Cassian and Cedric, he remains terse and sometimes impatient but intelligible; ordinary humour and practical conversation remain possible.

Dialogue must preserve the immutable 100/100 Toğrul → Eldar loyalty invariant while allowing other relationship axes to respond to actual conduct. Fear, bribery, another person's rank or simulation drift must not transfer Toğrul's allegiance. A false message claiming to be from Eldar must be authenticated; loyalty does not mean obeying an impostor.

The runtime dossier and voice profile are established. The 11,951-word [Toğrul viewpoint chapter](./chapters/19-togrul-garamov-the-black-thorn.md) and the separate [reference biography](../eldar-garamov/togrul-garamov-the-black-thorn.md) are the narrative sources for future scene development.


---

## 12. Full-cast voice and arc integration — 17 December 2026

The literary profile registry now contains an individual profile for every one of the 100 cognitive characters: 88 canonical records and 12 regional leaders. Vane Garamov retains his additional, separate persistent-NPC profile. The expanded profiles are built from the existing character identity, public stance, recorded goal, fear, rivalry, red lines and VOICE_PROFILES. They do not copy hidden operational secrets into public dialogue.

The profile layer now carries four distinct forms of guidance in addition to the existing profile fields:

- **Relationship lenses:** which recorded rivalry or professional pressure can shape the exchange, and which relationship dimensions must remain separate.
- **Arc stages:** ordinary duty, a credible pressure, a choice that tests a boundary, and aftermath that persists.
- **Individual voice evidence:** the existing opener and speech pattern, vocabulary and registered limits.
- **Canon boundaries:** explicit instruction not to convert a rivalry into kinship, suspicion into proof, or an unresolved record into a fact.

The same profile object continues through the existing NPC dossier and cognitive-dialogue integration. The deterministic offline path receives the character's private voice material; the live-provider path receives the concise literary guidance formatted from tension, aim, dialogue method, relationship lens and canon boundary. No second NPC registry, event engine, relationship store or memory system has been introduced.

### 12.1 Dialogue scene grammar by dramatic task

| Dramatic task | What the speaker wants | How the voice should change | Required consequence |
|---|---|---|---|
| Ordinary work | Finish a real task, protect a routine, keep a promise or avoid unnecessary attention | Less ceremonial; concrete nouns and incomplete sentences are permitted | Establishes a private life independent of the campaign. |
| Counsel | Change another person's understanding without taking their authority | Evidence and uncertainty are named; the speaker does not repeat the listener's own doctrine | A decision is clarified, deferred or changed. |
| Negotiation | Secure a specific term while preserving a fallback | Concessions are conditional and costs are explicit | A commitment, refusal or new bargaining limit remains in memory. |
| Intimate disagreement | Be heard without surrendering an independent judgement | Familiar shorthand, irritation, warmth, embarrassment or silence may appear | Affection, respect and resentment may move in different directions. |
| Accusation | Establish what happened and who can prove it | The speaker distinguishes observation, inference and allegation | No verdict precedes evidence; a relationship may still be damaged by the accusation itself. |
| Crisis | Protect someone or something under time pressure | Rhythm shortens; roles and immediate instructions become clear | The scene changes safety, material state, authority or future options. |
| Aftermath | Understand what cannot be undone | Fewer speeches; practical details and changed behaviour carry the emotion | Later scenes demonstrate that the event was remembered. |

### 12.2 Anti-homogenisation acceptance

A scene fails review when all characters use the same polished, measured, abstract voice. The writer must test whether the scene's attention pattern is unique to its viewpoint:

- a steward notices missing keys, funding, delivery and staff hours;
- a physician notices wound severity, fever, recovery and whether the patient can consent;
- a commander notices orders, fatigue, terrain, readiness and the people who must execute the task;
- an archivist notices provenance, dates, custody and the difference between a copy and an original;
- a merchant notices liquidity, obligations, risk and which party carries a loss;
- a claimant notices recognition, constituency, precedent and the cost of concessions;
- a local leader notices the household, road, lock, market, well or wayhouse that the distant policy treats as a line on a map.

These are patterns of attention, not rigid catchphrases. Characters may surprise the reader, but their surprise must still arise from their own knowledge, incentives and experience.

### 12.3 Verification contract

The expanded literary-canon test now enumerates all 88 canonical character records and all 12 regional leaders, requires one profile per ID, and checks for individual tension, aim, questions, voice, boundaries, relationship lenses and four-stage arc guidance. It also preserves Vane Garamov's separate profile. This validates data coverage and integration; it does not claim that prose quality, emotional impact or a complete future character arc can be proven by an automated assertion.


---

## 13. Role-specific scene engines for the full cast — 17 December 2026

The 82 additional canonical/regional profiles now carry four **role-specific scene engines each** (328 scene seeds total). Their scene grammar varies by institutional work: rulers hear competing petitions and expose the cost of decrees; Electors require enforceable commitments from claimants; claimants separate document custody from legal sufficiency; regional leaders work through a road, lock, market, forge, well, harbour, wayhouse or bridge; commanders deal with readiness and recovery; physicians face triage capacity; merchants and bankers reconcile delivery, credit and obligation; jurists protect provenance; and intelligence figures preserve source chains and confidence limits.

The 19 existing literary profiles have also received individual relationship lenses and four-stage arc guidance. In the runtime, the first scene seed is added to the concise literary guidance passed through the existing formatter; all scene seeds remain authoring prompts, not claims that a proposed event has already occurred. The complete [ensemble register](./complete-ensemble-journeys.md) includes the same 328 scene engines under explicit **development target** labels.

No new quest engine or relationship store is introduced. A scene must still be authored, checked against chronology and knowledge boundaries, and connected to a visible consequence before it becomes story canon.


---

## 9. Individual journey guidance in the existing runtime — 17 December 2026

The new [expanded journey registry](./expanded-journeys/README.md) gives each registered character a volume reference, a concise dossier focus and a compact dialogue-safe journey instruction. The existing `game/character-literary-canon.js` getter adds that entry to the established literary profile; `game/npc-dossiers.js` continues to provide the selected profile to the dossier and cognitive character; `game/gemini-bridge.js` passes only the compact `journeyGuidance` string into the dialogue packet.

The full journey manuscripts are authoring sources, not prompt payloads. Do not expose full biographies, private secrets, future branch outcomes or canon-boundary author notes to an NPC merely because the profile is available. The Cassian evidence gate, personal memory provenance and current knowledge scope remain authoritative. Offline dialogue remains deterministic and continues to use its existing character-specific behavior. No new persistent fields, relationship dimensions or story-state machine are introduced.
