# Part I — Full Manuscript Architecture Audit

**Audit date:** 13 December 2026  
**Scope:** all 98 Markdown source files in manuscript/part-i/chapter-01/, plus the current manuscript continuity handoff.  
**Status:** source inventory and structural/chronology pass completed; final scene-level POV attribution and chapter clustering remain open. This document deliberately does not invent a final chapter count.

## 1. Executive finding

The current 98-file directory is a source archive, not a finished chapter architecture. The 98 source files carry 96 distinct legacy numeric labels because labels 21 and 22 are duplicated. The CH-prefixed IDs in the original PR register therefore must not be treated as final chapter numbers; this audit uses SRC-* identifiers for source files and reserves CH-* for chapters created by the final architecture.

The source material has three different structural patterns:

- **SRC-001–SRC-018:** short opening installments, all below 10,001 words. They have no explicit scene headings and need scene boundaries and viewpoint changes reconstructed from the prose before they can be grouped safely.
- **SRC-019–SRC-066:** long ensemble-style source installments with approximately 20–56 numbered scene sections per file. Their headings describe actions, places and developments but do not consistently declare a POV character. Treating each file as one chapter would risk mixing unrelated viewpoints.
- **SRC-067–SRC-096:** thirty long source installments with named focal characters in their titles and openings, each containing approximately 26–68 scene sections. They provide thirty strong chapter nuclei, but title/opening alignment alone does not prove every scene remains inside one viewpoint. The existing continuity record explicitly confirms strict third-person limited POV for SRC-095 (Edda) and SRC-096 (Aven); SRC-067–SRC-094 still require full scene-level validation.

**Conclusion:** the definitive chapter count cannot responsibly be set from file count or word count alone. The final structure must be produced from a scene-by-scene viewpoint and chronology map. The 18-file, 100,479-word shortfall is only a hypothetical calculation under the assumption that all 18 short files become separate chapters. It is not the final expansion target.

## 2. Inventory and numbering corrections

| Measure | Verified result |
|---|---:|
| Source Markdown files | 98 |
| Distinct legacy numeric labels | 96 |
| Duplicate labels | 21 and 22 |
| Files below 10,001 words | 18 |
| Files at or above 10,001 words | 80 |
| Hypothetical deficit if the 18 short files stayed independent | 100,479 words |

Use the identifiers below for file references only:

- SRC-001 through SRC-020, except where duplicate labels occur;
- SRC-021A and SRC-021B for the two legacy 21 files;
- SRC-022A and SRC-022B for the two legacy 22 files;
- SRC-023 through SRC-096 for the remaining source sequence.

The original filenames, text and file locations remain authoritative source material. No source file has been deleted, shortened, moved or rewritten in this audit. Final chapter IDs will be assigned only after the scene map is approved.

## 3. Structural and viewpoint findings

### SRC-001–SRC-018: opening fragments

All eighteen files are below the 10,001-word benchmark. They cover the road project's initial disruption, the river and bridge failures, labour orders, household displacement, the missing and transferred workers, local witnesses, the first winter and the immediate movement of people and supplies.

The first paragraphs identify several distinct focal characters and settings: Teren Aul, Ilven Marr, Dena, the quarry and charcoal communities, river and ferry workers, and the road convoy. The files do not provide explicit scene-heading boundaries. A source-file-to-chapter one-to-one conversion would therefore be unsafe. First map every scene's focal character, date/season, location and new information; then combine adjacent material only where viewpoint and causal continuity support it.

### SRC-019–SRC-066: scene-rich ensemble source files

These forty-eight files are already long enough to satisfy the raw 10,001-word benchmark, but their internal scene headings range from roughly 20 to 56 per source file. The sequence develops the bridge stores, water and drainage, mills, quarry and road work, household and grain accounts, tolls, treasury and regional authority, winter logistics, the corridor authority, armed coercion, dispatch failures and the ninth-winter military position.

The scene headings alone do not establish a single viewpoint for each whole file. Many headings move between distinct people, institutions and locations. Before assigning chapters, create one row per scene with:

1. exact source file and scene heading;
2. scene date/season and location;
3. focal character and the evidence that identifies that character;
4. what the focal character knows, learns or misunderstands;
5. the scene's causal function and consequences;
6. links to the preceding and following scenes.

Where a scene changes focal character, split the sequence at the scene boundary. Group same-POV scenes into chapters only when they form a continuous dramatic unit and do not require knowledge the focal character could not possess. Do not preserve an entire source file as a chapter merely because its total word count exceeds 10,000.

### SRC-067–SRC-096: named focal-character sequences

The following are **chapter nuclei**, not yet approved chapter IDs. Their focal character is supported by the source title and opening. The complete scene-level POV check remains mandatory.

| Source | Candidate focal character | Scene sections | Main narrative function |
|---|---|---:|---|
| SRC-067 | Hessa | 68 | Guard rota, Leth's death, the mother's grief, school and watch responsibilities, and the limits of public accountability. |
| SRC-068 | Mal | 59 | Military readiness, the upper gate, restricted routes, command responsibility and the tenth-winter cost. |
| SRC-069 | Lysa | 50 | Mill operations, river use, water rights, household and garrison resource separation. |
| SRC-070 | Keld | 60 | Unlawful tolls, carrier choices, private protection offers and the distinction between receipts and lawful authority. |
| SRC-071 | Orra | 52 | A household field, seed security, drainage works and the cost of granting road access. |
| SRC-072 | Deren | 60 | Ferry operations, safe crossing windows, inspection, wages and river limits. |
| SRC-073 | Aven | 26 | Assessment, seed protection and refusal to turn an unharvested crop into a false surplus. |
| SRC-074 | Teren | 40 | The garrison's six-horse request, animal condition and road capacity. |
| SRC-075 | Mira | 38 | School meals, flour stores, children's needs and the separation of school food from other reserves. |
| SRC-076 | Dela | 40 | Infirmary water, medicine, linen, care duties and patient needs. |
| SRC-077 | Ressa | 44 | Relief provision, household survival and the difference between relief and earned wages. |
| SRC-078 | Merek | 48 | Wheelwright work, materials, bridge limits and the practical requirements of mill transport. |
| SRC-079 | Sera | 38 | Garden boundaries, survey stakes, consent, drainage and compensation. |
| SRC-080 | Seli | 50 | Ferry work, intermittent crossings, wages and the consequences for a worker's household. |
| SRC-081 | Edras | 42 | Mill capacity, water and grain accounting, unpaid work and the third measure. |
| SRC-082 | Nessa | 44 | Crop risk, household reserves, broker obligations and the danger of promising the same harvest twice. |
| SRC-083 | Corren | 50 | Road labour, certified hours, delayed payment and the physical cost of work. |
| SRC-084 | Maelor | 50 | Harvest and household registers, source evidence, jurisdiction and unreliable estimates. |
| SRC-085 | Darel | 50 | Carrier capacity, load limits, routes, ferry intervals and transport promises. |
| SRC-086 | Sivren | 50 | Separate winter stores, ration accounting, stable and kitchen requirements. |
| SRC-087 | Edran | 52 | The winter military request, funding limits, harvest uncertainty and lawful access. |
| SRC-088 | Hesta | 60 | Garrison kitchen, ration reality, household needs and the limits of a cook's authority. |
| SRC-089 | Calven | 52 | Stone-course construction, water testing, inspection and certification. |
| SRC-090 | Ordan | 60 | Reeve's authority, household petitions, unlawful tolls and the limits of district power. |
| SRC-091 | Marren | 52 | Bridge limits, inspection, carriers and the consequences of unsafe passage. |
| SRC-092 | Varrin | 55 | Grain ownership, market contracts, funding and the risk of selling or promising the crop twice. |
| SRC-093 | Dela | 50 | Infirmary care, water, medicine, labour and the limits of what care can promise. |
| SRC-094 | Sera | 60 | Garden boundary, restoration, household loss, consent and compensation. |
| SRC-095 | Edda | 52 | The limited pasture-care agreement for the injured mare; strict third-person limited is documented in the continuity record. |
| SRC-096 | Aven | 50 | Correction of the mare's misclassified payment and the non-allocating inter-office status index; strict third-person limited is documented in the continuity record. |

Repeated focal-character names (Aven, Dela and Sera) do not automatically mean their separated source installments belong to one chapter. Their chronology, intervening consequences and dramatic shape must decide whether they remain distinct chapters or contribute scenes to a larger same-POV chapter.

## 4. Chronology ledger: confirmed anchors

The existing manuscript continuity handoff and the source texts establish the following hard anchors:

| Source range / item | Chronology marker | Editorial consequence |
|---|---|---|
| SRC-001–SRC-018 | Initial road disruption, first winter and immediate aftermath | Establish the opening chronology and origins of the river, labour and displacement conflicts. |
| SRC-053 | Third winter is explicitly named | Use as a fixed seasonal anchor when checking earlier source material. |
| SRC-054–SRC-055 | Fourth-winter account and fourth winter | Keep the broken-dispatch sequence and its consequences together where POV continuity allows. |
| SRC-058 | Fifth winter | Check the intervening harvest and winter transitions against this anchor. |
| SRC-059–SRC-060 | Sixth spring and sixth winter | Preserve the seasonal progression and the separate political status of the districts. |
| SRC-061–SRC-062 | Seventh year and seventh winter | Reconcile taxation, stores and winter events against both markers. |
| SRC-064 | Eighth year | Do not collapse the upper-gate developments into an earlier winter. |
| SRC-066 | Ninth winter | Vhalzareth's command position remains unresolved; the hidden archives have not been found. |
| SRC-067–SRC-068 | Tenth year and tenth-winter consequences | Keep the aftermath of Leth's death and military readiness chronologically distinct. |
| SRC-095–SRC-096 | Early growing-season aftermath at the current handoff | Preserve the mare's return to the stable, the open upper-gate petition and the non-allocating index. |

The continuity file states that the current position is after SRC-096. The eleventh winter, Elyrath's fall, coalition victory, Vhalzareth's escape and discovery of the hidden archives remain future anchors. Chapter II must not begin before Elyrath falls and the surviving coalition discovers the hidden archives.

A separate cross-reference ledger is still required for exact day/date references, travel times, route status, river/ferry windows, weather, ages, character presence and the source of each character's knowledge. The anchors above are not permission to infer missing dates.

## 5. Repetition and title audit findings

The later source titles repeatedly use constructions such as “could not”, “measure”, “account”, “road”, “price” and “promise”. These phrases are often thematically relevant, but the pattern becomes mechanically similar across consecutive installments. The final chapter titles must be reviewed against each chapter's actual dramatic turn and focal character rather than mechanically preserving or replacing the wording.

The scene lists also revisit recurring administrative processes: a demand arrives, capacity is measured, authority is disputed, a limited permission or refusal is recorded, and the issue is deferred. Preserve the logistical and legal facts that matter, but ensure each recurrence changes a relationship, reveals evidence, imposes a different cost or advances a new institutional or personal consequence. Repeated accounting language is not itself a new plot event.

## 6. Master-architecture decision

The established top-level structure is:

**Book → Part → Narrative Arc → Chapter → Scene**

- **Book:** Book I — *The Black Warrant: The War of the Crowns*.
- **Part:** Part I — *The Straight Road Through Bone*.
- **Narrative arcs:** use the four candidate movements in ARCS.md as an audit framework only; final boundaries await verified turning points.
- **Chapters:** do not assign final CH-* identifiers until scene-level POV segmentation and chronology clustering are complete.
- **Scenes:** each must remain inside one chapter's third-person limited focal character and carry only information that character can credibly know.

The source files are preserved as source records. A final chapter may draw scenes from more than one source installment, and one source installment may contribute scenes to more than one chapter. That is the intended mechanism for reconstructing the novel; it must be based on verified viewpoint and continuity, not word-count convenience.

## 7. Audit completion gates still outstanding

- [ ] Produce the complete scene-level POV matrix for SRC-001–SRC-066.
- [ ] Verify every scene in SRC-067–SRC-096 for viewpoint continuity, including any scene where the focal character is absent.
- [ ] Build the dated chronology and character-presence ledger across all 98 source files.
- [ ] Identify repeated scenes, duplicated information, title patterns and repeated conflict/resolution structures.
- [ ] Assemble same-POV scene clusters into actual chapters without combining unrelated viewpoints.
- [ ] Establish final narrative arcs at verified turning points.
- [ ] Publish the definitive numbered master outline and recalculate chapter word counts.
- [ ] Only then calculate the true expansion deficit and begin substantive expansion/editing.
- [ ] Preserve every original source file and verify hashes/word counts after any migration or reorganization.

## 8. Immediate next task

Create the full scene-level POV and chronology matrix for SRC-001–SRC-066, then validate the thirty named focal-character sequences in SRC-067–SRC-096. Use that evidence to produce the definitive chapter clusters and final chapter count. Keep SRC-097–SRC-098 on hold until the architecture is approved. Do not expand the eighteen short source files yet.
