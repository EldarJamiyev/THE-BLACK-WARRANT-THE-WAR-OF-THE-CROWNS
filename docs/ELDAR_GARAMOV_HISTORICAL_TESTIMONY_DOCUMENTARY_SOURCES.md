# Historical Testimonies — Phase 2.3D Documentary Source Creation & Evidence-Backed Resolution

**Phase:** 2.3D — Documentary Source Creation, Evidence-Backed Resolution, and Adjudication Continuity  
**Preserved Baseline:** Phase 2.3A (`ELDAR_GARAMOV_HISTORICAL_TESTIMONY_SPEAKER_REGISTER.md`), Phase 2.3B (`ELDAR_GARAMOV_HISTORICAL_TESTIMONY_CHRONOLOGY_PROVENANCE_MATRIX.md`), and Phase 2.3C (eight independent character rejections and eight independent quotation rejections).  
**Machine-Readable Ledger:** `docs/ELDAR_GARAMOV_HISTORICAL_TESTIMONY_DOCUMENTARY_SOURCES.json`  
**Individual Dossiers:** `docs/historical-testimony-sources/01-ser-arcturus-blackthorne.md` through `08-captain-edric-thornwall.md`  
**Automated Guardrail Test:** `tests/historical-testimony-provenance.test.mjs`  
**Authority:** Subordinate to `AGENTS.md`, `ELDAR_GARAMOV_CANON.md`, the pre-war manuscript (`manuscript/README.md`), the canonical biography & ledger, the 1,000-entry extended Story Card export (`adventure-USN2mtkSgpdm-story-cards-548.json`), the 10 core Story Cards, and runtime registries (`game/canon-data.js`, `game/political-registry.js`).

---

## 1. Executive Resolution & Phase 2.3C Preservation

Phase 2.3D resolves documentary source framing for all eight proposed historical speakers **without fabricating primary history or silently overriding Phase 2.3C**:

1. **All 8 Phase 2.3C character rejections are preserved** (`characterDecision: "rejected"` for all 8).
2. **All 8 Phase 2.3C quotation rejections are preserved independently** (`quotationDecision: "rejected"` for all 8).
3. **Zero subjects are promoted to runtime canon, Story Card export, or manuscript prose** (`runtimePromotionAuthorizedCount: 0`; extended Story Card export remains capped at `1,000` entries + `10` core cards; all `98` manuscript files remain untouched).
4. **Zero auto-assigned `E3` or `E4` grades**: Every newly structured candidate documentary artifact in this phase is explicitly tagged `artifactOrigin: "project_authored_candidate_fiction"` and `isAuthenticatedPrimarySource: false`. Authorship, integrity, and narrative applicability are kept visibly distinct so project-authored candidate drafts can never masquerade as corroborated in-world primary history.
5. **Eldar Garamov Peak-Human Canon & Non-Supernatural Boundary Preserved**: Eldar remains `100/100` peak-human, strictly non-supernatural, with no ghostly dialogue or retroactive chronology alterations past **Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)**.

---

## 2. Three-Axis Documentary Governance Model

Every subject dossier in `docs/historical-testimony-sources/` and every record in `docs/ELDAR_GARAMOV_HISTORICAL_TESTIMONY_DOCUMENTARY_SOURCES.json` enforces three independent evaluation axes:

| Axis | Governance Rule | Phase 2.3D Outcome Across All 8 Subjects |
|---|---|---|
| **1. Documentary Authorship** | Separates in-world speaker, in-world transcriber/recorder, and out-of-world project author. Candidate drafts created in Phase 2.3D are explicitly labelled `project_authored_candidate_fiction`. | `unlocated_in_world_author` for all 8; transcriber marked `unassigned_unresolved`. |
| **2. Documentary Integrity** | Prohibits fabricated shelfmarks, folios, custody chains, or seal checks. "Unlocated" and "unestablished" are recorded honestly. | `repositoryAndCollection: unlocated`, `custodyChain: unestablished`, `textualStatus: unverified_editorial_proposal`. |
| **3. Narrative Applicability** | Prohibits leaking uncorroborated speakers, dates, deaths, battles, or quotations into runtime registries, Story Cards, or manuscript chapters. | `usableInRuntime: false`, `usableInManuscript: false`, `canonPromotionAuthorized: false` for all 8. |

---

## 3. Master Evidence, Collision & Reopening Table (All 8 Subjects)

| # | Proposed Speaker & Epithet | Phase 2.3C Char / Quote | Highest Claim Grade (Proposed / Context) | Mandatory Collision Control | Candidate Artifact ID (`project_authored_candidate_fiction`) | Phase 2.3D Reopening Status | Dossier |
|---:|---|---|---|---|---|---|---|
| 1 | **Ser Arcturus Blackthorne** (*the last knight of the old guard*) | Rejected / Rejected | `E0` proposed / `E1` context | Separate from Blackthorne Keep & Blackthorne Ward; no invented duel | `CAND-23D-01-BLACKTHORNE-TESTAMENT` | `remains_rejected_deferred` | [Dossier 01](./historical-testimony-sources/01-ser-arcturus-blackthorne.md) |
| 2 | **General Valerius Draven** (*the conqueror of nine battles*) | Rejected / Rejected | `E0` proposed / `E1` context | Separate from Kael Draven; no invented 9-battle tally | `CAND-23D-02-DRAVEN-DEPOSITION` | `remains_rejected_deferred` | [Dossier 02](./historical-testimony-sources/02-general-valerius-draven.md) |
| 3 | **Master Odran of the Seven Blades** (*the sword philosopher*) | Rejected / Rejected | `E0` proposed / `E1` context | **CRITICAL:** Strictly separate from living spymaster Master Odran Voss | `CAND-23D-03-SEVEN-BLADES-TREATISE` | `remains_rejected_deferred` | [Dossier 03](./historical-testimony-sources/03-master-odran-of-the-seven-blades.md) |
| 4 | **Emperor Theron IV** (*the fallen golden emperor*) | Rejected / Rejected | `E0` proposed / `E1` context | No 8th empire; no rival High Throne; no claim Eldar sought throne | `CAND-23D-04-THERON-DECLARATION` | `remains_rejected_deferred` | [Dossier 04](./historical-testimony-sources/04-emperor-theron-iv.md) |
| 5 | **Lady Ysandra Veyne** (*the shield of the northern marches*) | Rejected / Rejected | `E0` proposed / `E1` context | Separate from Lord Lucien Veyne & living Valric Thornwall office | `CAND-23D-05-YSANDRA-DISPATCHES` | `remains_rejected_deferred` | [Dossier 05](./historical-testimony-sources/05-lady-ysandra-veyne.md) |
| 6 | **Archhistorian Magnus Edevane** (*keeper of the imperial chronicles*) | Rejected / Rejected | `E0` proposed / `E1` context | No invented repository; no post-Day-1 hindsight | `CAND-23D-06-EDEVANE-PREFACE` | `remains_rejected_deferred` | [Dossier 06](./historical-testimony-sources/06-archhistorian-magnus-edevane.md) |
| 7 | **Kharzug the Iron Wolf** (*the fallen enemy*) | Rejected / Rejected | `E0` proposed / `E1` context | No Ashen affiliation; no unverified mercy/captivity fact | `CAND-23D-07-KHARZUG-STATEMENT` | `remains_rejected_deferred` | [Dossier 07](./historical-testimony-sources/07-kharzug-the-iron-wolf.md) |
| 8 | **Captain Edric Thornwall** (*the forgotten soldier*) | Rejected / Rejected | `E0` proposed / `E1` context | Separate from Thornwald Empire, Valric Thornwall & Prince Edric Aldricson | `CAND-23D-08-THORNWALL-MEMORIAL` | `remains_rejected_deferred` | [Dossier 08](./historical-testimony-sources/08-captain-edric-thornwall.md) |

---

## 4. Source-to-Claim Traceability & Chronology Compliance

- **Claim Granularity:** Every subject carries four explicitly numbered claims (`C01-1` through `C08-4`) separating (a) speaker existence (`E0`), (b) proposed knowledge/encounter premise (`E0`), (c) verified background institutional/canon context (`E1`, strictly contextual—never authenticating the speaker), and (d) quotation authenticity (`E0`, `rejected_unverified_quotation`).
- **Chronology Compliance:** Every subject's `birthDate`, `deathDate`, `deathPlace`, and `deathCause` remain explicitly `"unassigned_unresolved"`. No calendar dates (such as forbidden `842 AC` or `Frostveil`), unverified ages, casualty totals, or post-opening campaign events are fabricated.
- **Individual Reopening Protocol:** Future canon development may reopen any single subject **individually**—never as a bundled batch—only after fulfilling every prerequisite listed in that subject's `reopenDecision.requiredPrerequisitesToReopen` array and passing independent `E3`/`E4` adjudication plus a separate runtime/Story Card capacity review.

---

## 5. Automated Regression Enforcement

`tests/historical-testimony-provenance.test.mjs` enforces all Phase 2.3C and 2.3D invariants automatically on every `npm test` and `npm run build` run:
1. Validates JSON schema, all 8 dossier Markdown files, and cross-references.
2. Asserts all 8 Phase 2.3C character and quotation decisions remain `"rejected"`, all 8 `canonPromotionAuthorized === false`, all candidate artifacts carry `artifactOrigin === "project_authored_candidate_fiction"` and `isAuthenticatedPrimarySource === false`, and zero claims are graded `E3` or `E4`.
3. Asserts **hard runtime/canon isolation**: none of the 8 unapproved speaker names appear in `game/canon-data.js`, `game/political-registry.js`, or `adventure-USN2mtkSgpdm-story-cards-548.json` (which remains `1,000` extended cards + `10` core cards).
4. Asserts **Master Odran Voss** remains a distinct living spymaster and **Eldar Garamov** retains `100/100` peak-human honour and non-supernatural canon.
