# Phase 2.3C — Evidence Acquisition and Canon Adjudication

**Status:** Completed adjudication of the eight current submissions; all eight character submissions and all eight quotation attributions are rejected from canon promotion.  
**Audit snapshot:** `main` at `6709689643bac2735295eac1ab7b2e0bb371abcc`  
**Date:** 2026-12-13  
**Machine-readable register:** [ELDAR_GARAMOV_HISTORICAL_TESTIMONY_EVIDENCE_ADJUDICATION.json](./ELDAR_GARAMOV_HISTORICAL_TESTIMONY_EVIDENCE_ADJUDICATION.json)

## 1. Executive decision

The repository audit located **zero independently authenticated primary-source artifacts** for the eight proposed deceased speakers. The eight exact quotation strings are present in the editorial legacy archive, which proves only that those words were proposed for the project. It does not prove that the named speakers existed in the setting, were deceased, witnessed the events, or said those words.

The decision is deliberately split:

| Adjudication unit | Reviewed | Approved | Rejected from current submission |
|---|---:|---:|---:|
| Proposed character identities | 8 | 0 | 8 |
| Attributed quotations | 8 | 0 | 8 |
| Story Card/runtime promotions | 0 attempted | 0 | 0 |

**All eight character submissions are rejected for this submission. All eight quotation attributions are rejected separately.** The editorial proposals remain in the legacy archive as proposals only. A future evidence-backed resubmission is permitted, but a character approval will not automatically approve that character's quotation, and an authenticated quotation will not automatically establish every biographical claim about its speaker.

No new historical event, death, reign, campaign, encounter, mercy act, family relationship, institution, archive, battle count, casualty figure or source artifact has been invented. No new Story Card, character record or runtime entry has been created.

## 2. Scope and evidence method

The review is bounded to the canonical repository snapshot identified above. The audit examined the proposal register and exact quotation archive against the age-anchored biographical chronicle, biography evidence ledger, named-adversary register, binding Eldar canon, Seven Empires atlas, extended Story Card export and structured character/political registries.

The review asks six separate questions for every proposed speaker:

1. **Identity:** Is there a unique canonical identity, distinct from similarly named established characters and places?
2. **Chronology:** Is there a supported lifespan, death status, office/service period and event placement relative to Eldar's age-anchored chronology?
3. **Event:** Is the encounter, campaign, captivity, mercy, loss, relief or other event claimed by the quotation established?
4. **Knowledge:** Could the speaker personally witness the event or receive the information through a traceable and credible channel?
5. **Source:** Is there an actual retrievable artifact, with author/recorder, creation date, repository/collection locator, custody chain and integrity assessment?
6. **Quotation:** Does the exact wording occur in that artifact, or is it only an editorial reconstruction/paraphrase?

The E0-E4 scale from Phase 2.3B is retained. E0 means proposal only; E3 requires an authenticated primary source; E4 requires independent corroboration. All sixteen current adjudication units remain E0. A proposal register, an archive credit line and a drafted quotation are not independent historical evidence.

### 2.1 Sources reviewed

| Audit ID | Repository record | Evidentiary result |
|---|---|---|
| P23C-SRC-01 | `docs/ELDAR_GARAMOV_HISTORICAL_TESTIMONY_SPEAKER_REGISTER.md` | Identifies eight proposals, their roles, quote prerequisites and proposed source forms. Not an independent identity/death record. |
| P23C-SRC-02 | `docs/ELDAR_GARAMOV_TWENTY_TESTIMONIES_LEGACY_ARCHIVE.md` | Confirms the exact submitted wording in sections 13-20. It is an editorial archive, not the historical artifact credited to each speaker. |
| P23C-SRC-03 | `docs/ELDAR_GARAMOV_HISTORICAL_TESTIMONY_CHRONOLOGY_PROVENANCE_MATRIX.md` | Supplies E0-E4 grades, chronology boundaries, collision controls and required provenance fields. It is a control record, not primary evidence. |
| P23C-SRC-04 | `docs/ELDAR_GARAMOV_HISTORICAL_BIOGRAPHY.md` | Supplies Eldar's age-anchored chronology. None of the eight exact names appears. |
| P23C-SRC-05 | `docs/ELDAR_GARAMOV_BIOGRAPHY_CANON_LEDGER.md` | Records unresolved facts and prohibits filling evidence gaps by invention. No proposed speaker is established. |
| P23C-SRC-06 | `docs/ELDAR_GARAMOV_NAMED_ADVERSARIES.md` | Defines established named actors and intentionally unresolved identities. None of the eight proposed speakers is established. |
| P23C-SRC-07 | `ELDAR_GARAMOV_CANON.md` | Binding character/setting canon. None of the eight exact names appears. |
| P23C-SRC-08 | `WORLD_ATLAS_SEVEN_EMPIRES.md` | Establishes the seven-empires/High Throne framework; it does not establish Theron IV or another empire. |
| P23C-SRC-09 | `adventure-USN2mtkSgpdm-story-cards-548.json` | Parsed as a JSON array of exactly 1,000 entries. None of the eight exact proposed names appears. |
| P23C-SRC-10 | `game/canon-data.js` | None of the eight exact proposed identities appears in structured runtime canon. |
| P23C-SRC-11 | `game/political-registry.js` | None of the eight exact proposed identities appears as a character, office or polity entry. |

**Evidence boundary:** These are findings about the audited repository snapshot. Absence from the snapshot is not proof that a person could never be authored in the fictional world; it means the current submission has not established that person. No external/in-world archival artifact was supplied or located in the reviewed canonical record set. No repository search result, editorial citation or proposed source concept is relabelled as a primary source.

## 3. Individual adjudications

Each decision below separates approval of the character from approval of the quotation.

### 3.1 Ser Arcturus Blackthorne

**Proposed source form:** Final knightly testament, supposedly preserved by a successor, chapter archive or household.

**Identity and chronology finding:** No character record, royal-champion appointment, service roll, lifespan, death record or dated encounter is established. Blackthorne Keep and Blackthorne Ward are place references; they do not establish a Blackthorne dynasty, ownership, ancestry or kinship.

**Quotation under review:**

> "I have crossed blades with men who could split shields, men who could break formations, and men whose names emptied entire taverns. But I have never witnessed a warrior combine strength, discipline and judgment as Eldar Garamov does. If the sword has a living master in this age, it is he."

**Quotation finding:** The wording matches the editorial archive, but no testament or contemporary copy is identified. The first-person claim of crossing blades with and witnessing Eldar has no encounter record or traceable report.

- **Character decision:** REJECTED — current submission; identity and chronology remain E0.
- **Quotation decision:** REJECTED — current attribution; exact editorial wording is not authenticated testimony.
- **Reopening evidence:** A unique identity and royal appointment/service record; a dated encounter or traceable report; an authenticated testament with author/recorder, date, repository/collection locator, textual-integrity assessment and custody chain; independent corroboration.

### 3.2 General Valerius Draven

**Proposed source form:** Final military memoir or deposition.

**Identity and chronology finding:** No imperial commission, service roll, campaign order, battle record, lifespan or death record is established. The proposed nine-battle epithet is not a verified statistic. Kael Draven is an existing, separate commander; the shared surname establishes no relationship.

**Quotation under review:**

> "I conquered territories. Eldar commands loyalty. I defeated armies. Eldar understands how to preserve the people who stand behind his banners. I once believed victory was the highest achievement of a commander. I was wrong."

**Quotation finding:** The words occur in the editorial archive only. No authenticated memoir/deposition, named campaign, dated battle record or documented observation of Eldar supports the first-person claims or comparison.

- **Character decision:** REJECTED — current submission; identity, commission and chronology remain E0.
- **Quotation decision:** REJECTED — current attribution; neither the memoir nor the attributed campaign claims are authenticated.
- **Reopening evidence:** Dated commission/service record; primary records for claimed campaigns; supported basis for the nine-battle epithet; a defensible lifespan/death chronology; authenticated memoir/deposition and evidence of the speaker's opportunity to observe Eldar.

### 3.3 Master Odran of the Seven Blades

**Proposed source form:** Philosophical testament or treatise.

**Identity and chronology finding:** No distinct sword-philosopher, Seven Blades institution, lifespan, death or meeting with Eldar is established. Master Odran Voss is an established living spymaster and must remain separate. It is not known whether "Seven Blades" is a school, institution, epithet or later label.

**Quotation under review:**

> "A thousand men may learn to swing a sword. A hundred may learn to master it. Perhaps ten may understand the art behind it. But the rarest warrior understands when the sword must remain sheathed. In Eldar, I recognize that rarest understanding."

**Quotation finding:** The aphorism is an editorial proposal. No manuscript, dated copy, authorial hand, textual tradition or credible encounter/report is identified. It cannot establish mentorship.

- **Character decision:** REJECTED — current submission; distinct identity and institution remain E0.
- **Quotation decision:** REJECTED — current attribution; no authenticated treatise or source for the assessment exists in the audited records.
- **Reopening evidence:** Independent identity evidence distinguishing this figure from Odran Voss; an explained and sourced meaning for Seven Blades; dated life/death chronology; authenticated treatise/testament; proof of a meeting, demonstration or credible report. Any mentorship claim requires its own canon decision.

### 3.4 Emperor Theron IV

**Proposed source form:** Final royal declaration.

**Identity and chronology finding:** No ruler, polity, title basis, regnal sequence, reign, lifespan or death record is established. The setting's Seven Empires and High Throne framework is binding. The proposal's "imperial coalition" is not a defined polity. It cannot create an eighth empire or rival sovereign office by implication.

**Quotation under review:**

> "I once feared that a man like Eldar would bring every crown beneath his sword. Now I understand that the greater danger is a world without men capable of standing between tyranny and the innocent. Should he ever seek the High Throne, let his deeds be examined before his enemies are permitted to judge him."

**Quotation finding:** The declaration wording appears only in the editorial archive. No royal declaration, authenticated copy, regnal record or documented diplomatic/political encounter is identified. Its final sentence is not evidence that Eldar sought or held the High Throne.

- **Character decision:** REJECTED — current submission; polity, title and reign chronology remain E0.
- **Quotation decision:** REJECTED — current attribution; no royal declaration or political encounter is authenticated.
- **Reopening evidence:** A source-backed mapping to an existing lawful polity, or a separate explicit world-canon decision; verified title/regnal sequence/reign; authenticated royal record and death/status chronology; original declaration or faithful copy with archive locator and custody chain. No eighth empire or parallel High Throne may be inferred.

### 3.5 Lady Ysandra Veyne

**Proposed source form:** Final campaign diary or dispatch archive.

**Identity and chronology finding:** No character, office appointment, command roll, biography, death record, campaign or service period is established. The Northern Marches and its Marquess/Elector office exist, but Ysandra's place within that structure is unverified. Lucien Veyne is a separate established character; surname similarity does not establish kinship.

**Quotation under review:**

> "I have watched men abandon their soldiers to save their reputations. I have watched nobles sacrifice entire villages to preserve their estates. Eldar is not beyond error, but I believe he understands something those men never did: a ruler's greatness is measured by the lives he considers worth protecting."

**Quotation finding:** The words match the editorial archive, but no campaign diary, dispatch, dated event or independent record supports the claimed observations. No established contact with Eldar is shown.

- **Character decision:** REJECTED — current submission; identity, office and chronology remain E0.
- **Quotation decision:** REJECTED — current attribution; no campaign record or authenticated diary/dispatch supports the words.
- **Reopening evidence:** Office/service record within the existing Northern Marches jurisdiction; dated campaign/dispatch records for the events observed; lifespan/death evidence; authenticated diary with author, recipient, repository, collection/folio and custody chain; separate evidence for any Veyne relationship.

### 3.6 Archhistorian Magnus Edevane

**Proposed source form:** Final historical annotation or chronicle preface.

**Identity and chronology finding:** No historian, institutional appointment, archive office, chronicle title, manuscript, lifespan or death record is established. "Imperial chronicles" is a source concept, not a retrievable repository.

**Quotation under review:**

> "I have recorded the rise and fall of dynasties, the ambitions of conquerors, and the promises of kings. History is merciless toward those who mistake power for greatness. Eldar Garamov may yet become one of its greatest names, but it will not be his victories alone that decide it. It will be what survives him."

**Quotation finding:** The exact wording exists in the proposal archive only. Its first-person claim to have recorded dynastic history is unsupported by an identified office or chronicle. No annotation/preface or evidence of the writer's access to the summarized records is identified.

- **Character decision:** REJECTED — current submission; identity, office and chronology remain E0.
- **Quotation decision:** REJECTED — current attribution; no manuscript or authenticated annotation exists in the audited record set.
- **Reopening evidence:** A named institution and appointment record; identifiable chronicle and manuscript/catalogue/folio entry; authorial hand and dating method; lifespan/death chronology and access basis; authenticated annotation/preface with custody and integrity assessment.

### 3.7 Kharzug the Iron Wolf

**Proposed source form:** Final captivity statement, court entry or neutral-witness record.

**Identity and chronology finding:** No warlord, polity, conflict, command record, captivity, legal disposition, lifespan or death record is established. "Iron Wolf" is an epithet in proposal text, not an Ashen affiliation or existing adversary identity. "Half my kingdom" identifies no realm or lawful title.

**Quotation under review:**

> "I hated his banners. I despised his name. I would have given half my kingdom to see him defeated. Yet when my own men abandoned me, he offered me the dignity of facing my fate without begging. I die his enemy, but I will not die a liar: Eldar Garamov is a greater man than I ever was."

**Quotation finding:** The words exist only in the editorial archive. The account depends on several unestablished events: a conflict, Kharzug's defeat, abandonment by his troops, an act of mercy by Eldar, and a final statement before death. No contemporaneous transcription or recorder is identified.

- **Character decision:** REJECTED — current submission; identity, polity and chronology remain E0.
- **Quotation decision:** REJECTED — current attribution; conflict, captivity, mercy and the final statement are not authenticated.
- **Reopening evidence:** Unique identity and documented polity/command status; authoritative campaign record; captivity/disposition and death/status records; contemporaneous final statement with recorder, date, locator and custody chain; independent corroboration of the mercy event.

### 3.8 Captain Edric Thornwall

**Proposed source form:** Soldier's deposition or testimony allegedly copied into the Chronicle of Fallen Names.

**Identity and chronology finding:** No captain, muster/service entry, brother, village incident, relief ledger, lifespan or death record is established. The Chronicle of Fallen Names is a memorial record, not a universal archive that independently proves this account. Keep this proposed Edric distinct from Prince Edric Aldricson; Thornwall does not establish affiliation with the Thornwald Empire.

**Quotation under review:**

> "I was no lord, no champion, and no man whose name would ever be carved into a throne. I was simply a soldier. Yet the Grand Duke knew the names of men like me. When my brother fell, his family received protection. When my village burned, it received aid. If the great men of this world are measured by how they treat the smallest among them, then Eldar Garamov is greater than they can comprehend."

**Quotation finding:** The wording matches the editorial archive only. It makes separate claims about Edric's service, personal contact with Eldar, his brother's death, a village fire, and protection/aid to the family and village. No muster, casualty/burial entry, village incident, household/treasury ledger or authenticated Chronicle entry is identified.

- **Character decision:** REJECTED — current submission; identity, service and chronology remain E0.
- **Quotation decision:** REJECTED — current attribution; none of the material service, loss, fire or relief claims is independently corroborated.
- **Reopening evidence:** Service/muster entry; separate brother casualty/burial record; named village incident record; contemporaneous aid ledger; authenticated deposition and memorial-entry locator; evidence of personal contact with Eldar and a defensible lifespan/death chronology.

## 4. Global continuity controls

The following controls remain in force after adjudication:

- Do not infer House Blackthorne from Blackthorne place names.
- Do not connect Valerius Draven to Kael Draven by surname.
- Do not merge the proposed sword-philosopher with Odran Voss or imply mentorship.
- Do not create an eighth empire, a new Theron regnal line or a rival High Throne.
- Do not connect Ysandra Veyne to Lucien Veyne without explicit evidence.
- Do not invent an imperial archive, office or historical manuscript for Magnus.
- Do not assign Kharzug to the Ashen faction or create his conflict/captivity/mercy event.
- Do not conflate Edric Thornwall with Prince Edric Aldricson or infer Thornwald allegiance.
- Do not assign a death date, age, place, cause, battle, casualty count or family tie to any of the eight.
- Do not convert any proposed quotation into campaign dialogue, a manuscript scene, a Story Card or a runtime character record.

## 5. Promotion and resubmission protocol

A future resubmission must include, for each **individual claim**, a source record with:

`source_id`, `speaker_id` (only after identity approval), exact source title/type, author or recorder, creation date and dating basis, event date/age, original-or-copy status, language/translation, repository and collection/folio/shelfmark, custody chain, integrity assessment, exact quote span, knowledge basis, independent corroboration IDs and review notes.

Unknown values must remain explicitly unknown. A source identifier must not be invented before a real artifact is located. A death record does not authenticate a quotation; a quotation does not prove an entire biography; and an approved identity does not automatically approve a source attribution.

Promotion requires the identity, chronology, event, knowledge, artifact, integrity, quotation and continuity gates to pass for the exact claims being promoted. The E4 corroboration gate is required for canon promotion under this adjudication. Any subsequent Story Card/runtime change must be a separate, bounded promotion change with its own diff and validation.

## 6. Verification and preservation

The companion regression test checks that:
- exactly eight proposed speakers are adjudicated;
- each character decision and quotation decision is recorded separately;
- every proposed quote matches the editorial archive text exactly;
- each current decision remains E0 and has no claimed source artifact;
- the extended Story Card JSON remains exactly 1,000 entries; and
- none of the eight rejected identities has been inserted into the Story Card export, `game/canon-data.js` or `game/political-registry.js`.

This is a guard against accidental promotion, not a permanent ban. If a future source-backed canon decision changes an outcome, update the adjudication ledger, test expectations and dependent canon/runtime records together.

**Final Phase 2.3C result:** 8/8 character submissions rejected; 8/8 quotation attributions rejected; 0 Story Card changes; 0 runtime canon changes. Phase 2.3C closes with the evidence gap documented rather than filled by invention.
