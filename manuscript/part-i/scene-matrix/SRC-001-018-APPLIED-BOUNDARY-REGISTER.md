# SRC-001–018 — Applied Boundary, POV and Continuity Register

**Phase:** 2.1B  
**Applied:** 13 December 2026  
**Status:** Source-level edits applied; boundary and cross-reference inventory reconciled.

## Result

| Measure | Verified value |
|---|---:|
| Original adjudicated candidate units | 192 |
| Inserted scene boundaries | 16 |
| False scene boundaries removed | 1 |
| Current post-edit source-scene IDs | **207** |
| Source files retained | 18 |
| Post-edit matrix entries across SRC-001–096 | 3,555 |
| Chapter clusters / arc boundaries / CH identifiers assigned | 0 |

The original manuscript filenames and source order remain unchanged. The S01-style keys are preserved as historical adjudication references. The current source-scene identifiers use the distinct form `SRC-###-SC###`; these are **not** chapter IDs.

## Applied boundary operations

| Source | Legacy reference | Operation | Result |
|---|---|---|---|
| SRC-003 | S05 | Split | Teren's arrival begins a separate administrative inspection sequence. |
| SRC-004 | S01 | Split into 3 | Ilven's river warning, Caldus's chapel response and Rava's upper-fold warning are separated. |
| SRC-004 | S03 | Split | Mara's preparation is separated from Halen's rescue sequence. |
| SRC-004 | S04 | Split | Pell's camp-yard actions are separated from the camp officer's private decision. |
| SRC-005 | S05 | Split | Mill consequences are separated from Teren's Measure House return. |
| SRC-005 | S08 | Split | Nerin's account is separated from Teren's dawn archive search. |
| SRC-006 | S11 | Split | Avedon's ration decision is separated from Pell's distribution sequence. |
| SRC-006 | S13 | Split | Avedon's departure/inventory is separated from the incoming commander's arrival. |
| SRC-007 | S03 | Split | Caldus's chapel concerns are separated from Teren's private reflection. |
| SRC-008 | S05 | Split | The charcoal-household dispute is separated from Vey's next-morning meeting. |
| SRC-008 | S09 | Split | Dena's appeal is separated from Vey's subsequent private response. |
| SRC-010 | S04 | Split | Calven's mill report is separated from Vey's office decision. |
| SRC-010 | S05 + S06 | Merge | The mill-to-healer sequence is now one continuous encounter. |
| SRC-011 | S06 | Split | Soren's aftermath coda is separated from Teren's receipt of revised watch terms. |
| SRC-018 | S07 | Split | Erenna's compensation questions are separated from Joric's negotiation. |
| SRC-018 | S09 | Split | Erenna's compensation receipt is separated from Joric's bedside visit. |

## POV/access corrections

- **SRC-001-S04:** Othen's motives and experience are presented as Teren's evidence-based inference.
- **SRC-002-S06:** Arven's history and fear are attributed to what he tells the group, not direct narrative access to his private mind.
- **SRC-003-S06:** Halen's reasons for remaining with the transfer wagon are framed as Caldus's uncertain inference.
- **SRC-003-S10:** Mara's future burden is framed as Heddan's understanding rather than unmarked access to Mara's thoughts.
- **SRC-014-S04:** The soldier's fear is framed as Rell's uncertain inference.
- **SRC-006-S01 adjudication correction:** the source is the Joric-centred charcoal-order scene. The previous Soren/forest-fire description was a misplaced carry-over from SRC-011; no source prose change was appropriate.

## CODA / MONTAGE separation

The post-edit crosswalk labels the following material as `coda-montage`, separate from limited-POV scenes:

- `SRC-002-SC009` (legacy: SRC-002-S09)
- `SRC-003-SC009` (legacy: SRC-003-S08)
- `SRC-004-SC010` (legacy: SRC-004-S06)
- `SRC-004-SC013` (legacy: SRC-004-S09)
- `SRC-005-SC014` (legacy: SRC-005-S12)
- `SRC-006-SC002` (legacy: SRC-006-S02)
- `SRC-006-SC013` (legacy: SRC-006-S12)
- `SRC-007-SC006` (legacy: SRC-007-S05)
- `SRC-007-SC019` (legacy: SRC-007-S18)
- `SRC-007-SC021` (legacy: SRC-007-S20)
- `SRC-008-SC012` (legacy: SRC-008-S10)
- `SRC-008-SC015` (legacy: SRC-008-S13)
- `SRC-009-SC016` (legacy: SRC-009-S16)
- `SRC-010-SC010` (legacy: SRC-010-S10)
- `SRC-010-SC016` (legacy: SRC-010-S16)
- `SRC-010-SC019` (legacy: SRC-010-S19)
- `SRC-011-SC006` (legacy: SRC-011-S06)
- `SRC-018-SC009` (legacy: SRC-018-S08)

Where an original candidate was split, the register classifies each resulting segment separately. In particular, SRC-011-S06 becomes a coda segment followed by an externally staged record-receipt segment.

## Identifier and source fingerprints

The machine-readable [JSON register](SRC-001-018-APPLIED-BOUNDARY-REGISTER.json) is authoritative for the complete legacy-to-current crosswalk, all 207 current IDs, per-scene classifications, pre-edit source SHAs and post-edit source blob SHAs. It is validated against the 18 actual source files by `scripts/validate-manuscript-boundaries.mjs`.

## Deferred work

SRC-019–066 remain the next manual adjudication range: **1,846 scenes**. No definitive chapter clusters, arc boundaries, chapter word-count targets or CH identifiers are assigned in Phase 2.1B.
