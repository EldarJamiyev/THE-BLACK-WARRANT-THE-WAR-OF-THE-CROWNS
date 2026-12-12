# Source Labels, Duplicate Text & Boundary Anomalies

**Scope:** Part I source archive, SRC-001–SRC-096.  
**Rule:** anomalies are recorded without renaming, moving, deleting or rewriting an original source in this audit pass.

## Confirmed source-label and boundary anomalies

| Location | Observed condition | Impact on future chapter construction | Action in this pass |
|---|---|---|---|
| SRC-021A / SRC-021B | Two different source files use legacy numeric label 21. | A bare “21” reference is ambiguous. | Kept the stable disambiguators A/B; original filenames unchanged. |
| SRC-022A / SRC-022B | Two different source files use legacy numeric label 22. | A bare “22” reference is ambiguous. | Kept the stable disambiguators A/B; original filenames unchanged. |
| SRC-001–018 | Prose sections are separated by horizontal rules rather than consistently named scene headings. | Separators may signal scene changes, section breaks or typographic pauses. They cannot automatically become final scenes. | Logged 192 separator-delimited candidate units and marked every one as a boundary / POV review item. |
| SRC-028 | The final scene heading reuses Roman numeral **XXXI** after the sequence has already advanced through XXXV. | Source scene labels do not map cleanly to ordinal positions. | Preserved the authored numeral; matrix uses a separate sequence index. |
| SRC-030 | Roman sequence advances from XIX to XXI, with no XX heading. | An apparent missing numeral must not be silently filled or renumbered. | Preserved source heading; matrix uses its own row order. |
| SRC-030, Scene VIII / Scene XXIV | **Exact duplicate scene body.** Both headings are “A hedge is not a receipt”; each body is 2,133 characters after whitespace normalisation and the bodies compare byte-for-byte equal after that normalisation. | This is not a second viewpoint retelling: the complete prose is duplicated verbatim. It inflates the source's section count and can distort future chapter-length calculations. | Recorded only. No deletion or rewrite was made. |
| SRC-039 | Scene XI contains lettered sub-sections XI-A through XI-I. | These may be beats within one sequence, not necessarily nine separate scenes or chapters. | Preserved the nested labels; review scene hierarchy before clustering. |
| SRC-040 | Scene XV and Scene XVII contain lettered sub-sections (XV-A… and XVII-A…). | Nested units should not be flattened or promoted to chapters without checking transitions and POV. | Preserved the nested labels. |

## Exact duplicate finding: SRC-030

The two source bodies compared were:

- [SRC-030, Scene VIII — “A hedge is not a receipt”](../chapter-01/30-the-stone-under-the-measure.md#L1)
- [SRC-030, Scene XXIV — “A hedge is not a receipt”](../chapter-01/30-the-stone-under-the-measure.md)

Both begin with Arven receiving the regional assessor's preliminary view on field damage. The full bodies are identical, not merely similar in subject or outcome. The duplicate should be resolved only after verifying where the unique scene belongs in the source chronology and whether a missing intended scene was overwritten.

## Distinguishing recurrence from duplication

- A later scene that revisits the same bridge, household, claim, payment or witness from a different character's position is not automatically duplicate text.
- Repeated evidence may be purposeful when the later scene adds new knowledge, a changed relationship, a consequence or a revised understanding.
- Only exact text identity or a direct source-level comparison should be labelled a duplicate.
- Similar headings are not enough to infer a duplicated scene.
- A copied report, ledger or statement inside the narrative may be intentional evidence recurrence; it is not automatically a duplicated narrative scene.

## Protection rule

Do not delete or rewrite SRC-030 Scene XXIV until the intended scene sequence is known. Do not repair source Roman numerals by renumbering. Keep source identifiers, source-row indices and future CH identifiers as three separate namespaces.
