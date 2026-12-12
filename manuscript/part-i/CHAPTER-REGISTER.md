# Part I — Source Register and Word-Count Audit

**Counting rule:** whitespace-separated tokens in the complete source Markdown file.  
**Reference benchmark:** 10,001 words; meeting this source-file benchmark does not prove a chapter is complete.  
**Inventory source:** live `main` branch at the time of this audit.  
**Scope:** all Markdown files in `manuscript/part-i/chapter-01/`.

## Summary

| Measure | Result |
|---|---:|
| Source files | 98 |
| Unique legacy numeric labels | 96 |
| Duplicated legacy labels | 21 and 22 |
| Uniquely identified source files | 98 |
| At or above 10,001 words | 80 |
| Below 10,001 words | 18 |
| Hypothetical words needed if all short sources stayed independent | 100,479 |

The four duplicate labels are disambiguated by A/B suffixes in stable source-reference IDs. These IDs identify files only; they are not final chapter numbers. Legacy filenames and source text are intentionally preserved.

## Full source register

| Source ID | Legacy label | Source file | Words | Status |
|---|---:|---|---:|---|
| SRC-001 | 1 | [01-the-measure-house.md](./chapter-01/01-the-measure-house.md) | 7,645 | BELOW BENCHMARK — structure first |
| SRC-002 | 2 | [02-the-river-remembers.md](./chapter-01/02-the-river-remembers.md) | 5,930 | BELOW BENCHMARK — structure first |
| SRC-003 | 3 | [03-the-measure-of-winter.md](./chapter-01/03-the-measure-of-winter.md) | 5,010 | BELOW BENCHMARK — structure first |
| SRC-004 | 4 | [04-when-the-banks-break.md](./chapter-01/04-when-the-banks-break.md) | 3,760 | BELOW BENCHMARK — structure first |
| SRC-005 | 5 | [05-the-names-beneath-the-water.md](./chapter-01/05-the-names-beneath-the-water.md) | 7,087 | BELOW BENCHMARK — structure first |
| SRC-006 | 6 | [06-a-winter-of-separate-fires.md](./chapter-01/06-a-winter-of-separate-fires.md) | 5,169 | BELOW BENCHMARK — structure first |
| SRC-007 | 7 | [07-the-weight-of-a-name.md](./chapter-01/07-the-weight-of-a-name.md) | 9,077 | BELOW BENCHMARK — structure first |
| SRC-008 | 8 | [08-the-price-of-lime.md](./chapter-01/08-the-price-of-lime.md) | 5,955 | BELOW BENCHMARK — structure first |
| SRC-009 | 9 | [09-the-water-between-us.md](./chapter-01/09-the-water-between-us.md) | 5,915 | BELOW BENCHMARK — structure first |
| SRC-010 | 10 | [10-the-seed-account.md](./chapter-01/10-the-seed-account.md) | 6,469 | BELOW BENCHMARK — structure first |
| SRC-011 | 11 | [11-the-smoke-line.md](./chapter-01/11-the-smoke-line.md) | 2,678 | BELOW BENCHMARK — structure first |
| SRC-012 | 12 | [12-the-weight-of-returning.md](./chapter-01/12-the-weight-of-returning.md) | 2,471 | BELOW BENCHMARK — structure first |
| SRC-013 | 13 | [13-the-bridge-at-rill-ford.md](./chapter-01/13-the-bridge-at-rill-ford.md) | 2,385 | BELOW BENCHMARK — structure first |
| SRC-014 | 14 | [14-the-men-who-would-not-march.md](./chapter-01/14-the-men-who-would-not-march.md) | 2,201 | BELOW BENCHMARK — structure first |
| SRC-015 | 15 | [15-the-price-of-a-witness.md](./chapter-01/15-the-price-of-a-witness.md) | 2,202 | BELOW BENCHMARK — structure first |
| SRC-016 | 16 | [16-the-north-road-does-not-answer.md](./chapter-01/16-the-north-road-does-not-answer.md) | 1,721 | BELOW BENCHMARK — structure first |
| SRC-017 | 17 | [17-the-price-of-a-green-hill.md](./chapter-01/17-the-price-of-a-green-hill.md) | 1,956 | BELOW BENCHMARK — structure first |
| SRC-018 | 18 | [18-the-road-that-broke-the-wheels.md](./chapter-01/18-the-road-that-broke-the-wheels.md) | 1,908 | BELOW BENCHMARK — structure first |
| SRC-019 | 19 | [19-the-men-at-the-bridge-stores.md](./chapter-01/19-the-men-at-the-bridge-stores.md) | 10,429 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-020 | 20 | [20-the-water-under-the-hill.md](./chapter-01/20-the-water-under-the-hill.md) | 10,368 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-021A | 21 (duplicate; A) | [21-the-waters-account.md](./chapter-01/21-the-waters-account.md) | 10,279 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-021B | 21 (duplicate; B) | [21-the-weight-of-a-crossing.md](./chapter-01/21-the-weight-of-a-crossing.md) | 11,946 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-022A | 22 (duplicate; A) | [22-the-work-before-thaw.md](./chapter-01/22-the-work-before-thaw.md) | 10,459 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-022B | 22 (duplicate; B) | [22-what-the-granary-keeps.md](./chapter-01/22-what-the-granary-keeps.md) | 12,056 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-023 | 23 | [23-the-stone-that-would-not-break.md](./chapter-01/23-the-stone-that-would-not-break.md) | 11,204 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-024 | 24 | [24-the-smoke-road.md](./chapter-01/24-the-smoke-road.md) | 10,410 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-025 | 25 | [25-the-first-frost-measure.md](./chapter-01/25-the-first-frost-measure.md) | 10,730 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-026 | 26 | [26-the-toll-at-hollow-mile.md](./chapter-01/26-the-toll-at-hollow-mile.md) | 10,189 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-027 | 27 | [27-the-treasurys-answer.md](./chapter-01/27-the-treasurys-answer.md) | 10,229 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-028 | 28 | [28-the-roads-other-price.md](./chapter-01/28-the-roads-other-price.md) | 10,279 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-029 | 29 | [29-the-line-that-belonged-to-the-road.md](./chapter-01/29-the-line-that-belonged-to-the-road.md) | 11,232 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-030 | 30 | [30-the-stone-under-the-measure.md](./chapter-01/30-the-stone-under-the-measure.md) | 10,185 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-031 | 31 | [31-the-register-at-the-lower-store.md](./chapter-01/31-the-register-at-the-lower-store.md) | 11,675 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-032 | 32 | [32-the-winter-quota.md](./chapter-01/32-the-winter-quota.md) | 10,436 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-033 | 33 | [33-the-first-thaw-assembly.md](./chapter-01/33-the-first-thaw-assembly.md) | 10,149 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-034 | 34 | [34-the-writ-at-the-three-gates.md](./chapter-01/34-the-writ-at-the-three-gates.md) | 11,986 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-035 | 35 | [35-the-surveyors-second-measure.md](./chapter-01/35-the-surveyors-second-measure.md) | 11,240 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-036 | 36 | [36-the-snow-ledger.md](./chapter-01/36-the-snow-ledger.md) | 13,389 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-037 | 37 | [37-the-spring-inspection.md](./chapter-01/37-the-spring-inspection.md) | 11,566 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-038 | 38 | [38-the-blank-record.md](./chapter-01/38-the-blank-record.md) | 21,127 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-039 | 39 | [39-the-measure-of-what-was-taken.md](./chapter-01/39-the-measure-of-what-was-taken.md) | 10,045 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-040 | 40 | [40-the-winter-of-accountable-hands.md](./chapter-01/40-the-winter-of-accountable-hands.md) | 10,522 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-041 | 41 | [41-the-thaw-has-a-price.md](./chapter-01/41-the-thaw-has-a-price.md) | 10,974 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-042 | 42 | [42-the-ridge-without-a-name.md](./chapter-01/42-the-ridge-without-a-name.md) | 10,823 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-043 | 43 | [43-the-winter-register.md](./chapter-01/43-the-winter-register.md) | 12,280 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-044 | 44 | [44-the-order-at-rill-ford.md](./chapter-01/44-the-order-at-rill-ford.md) | 11,167 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-045 | 45 | [45-the-ash-under-the-road.md](./chapter-01/45-the-ash-under-the-road.md) | 11,380 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-046 | 46 | [46-the-winter-of-the-unclaimed-road.md](./chapter-01/46-the-winter-of-the-unclaimed-road.md) | 10,811 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-047 | 47 | [47-the-spring-assessment.md](./chapter-01/47-the-spring-assessment.md) | 14,004 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-048 | 48 | [48-the-cost-of-the-red-seal.md](./chapter-01/48-the-cost-of-the-red-seal.md) | 15,356 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-049 | 49 | [49-the-men-who-kept-the-ford.md](./chapter-01/49-the-men-who-kept-the-ford.md) | 14,797 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-050 | 50 | [50-the-winter-between-the-fires.md](./chapter-01/50-the-winter-between-the-fires.md) | 15,122 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-051 | 51 | [51-the-ten-days-of-ash.md](./chapter-01/51-the-ten-days-of-ash.md) | 14,840 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-052 | 52 | [52-the-road-that-chose-its-dead.md](./chapter-01/52-the-road-that-chose-its-dead.md) | 13,985 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-053 | 53 | [53-the-counterseal-winter.md](./chapter-01/53-the-counterseal-winter.md) | 15,313 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-054 | 54 | [54-the-old-drains-measure.md](./chapter-01/54-the-old-drains-measure.md) | 14,717 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-055 | 55 | [55-the-broken-dispatch.md](./chapter-01/55-the-broken-dispatch.md) | 15,652 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-056 | 56 | [56-the-oath-divided.md](./chapter-01/56-the-oath-divided.md) | 10,839 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-057 | 57 | [57-the-toll-of-salt.md](./chapter-01/57-the-toll-of-salt.md) | 15,883 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-058 | 58 | [58-the-fifth-winters-measure.md](./chapter-01/58-the-fifth-winters-measure.md) | 14,834 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-059 | 59 | [59-the-names-the-road-kept.md](./chapter-01/59-the-names-the-road-kept.md) | 12,864 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-060 | 60 | [60-the-measure-of-every-house.md](./chapter-01/60-the-measure-of-every-house.md) | 12,095 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-061 | 61 | [61-the-weight-of-an-exemption.md](./chapter-01/61-the-weight-of-an-exemption.md) | 16,873 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-062 | 62 | [62-the-bell-under-ice.md](./chapter-01/62-the-bell-under-ice.md) | 16,179 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-063 | 63 | [63-the-thaws-narrow-permission.md](./chapter-01/63-the-thaws-narrow-permission.md) | 16,845 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-064 | 64 | [64-the-account-at-the-upper-gate.md](./chapter-01/64-the-account-at-the-upper-gate.md) | 20,357 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-065 | 65 | [65-the-grain-edda-would-not-give-away.md](./chapter-01/65-the-grain-edda-would-not-give-away.md) | 14,282 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-066 | 66 | [66-vhalzareth-and-the-ninth-winter.md](./chapter-01/66-vhalzareth-and-the-ninth-winter.md) | 14,598 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-067 | 67 | [67-hessa-and-the-guard-rota.md](./chapter-01/67-hessa-and-the-guard-rota.md) | 17,828 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-068 | 68 | [68-mal-and-the-road.md](./chapter-01/68-mal-and-the-road.md) | 15,519 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-069 | 69 | [69-lysa-and-the-river-that-could-not-be-spent-twice.md](./chapter-01/69-lysa-and-the-river-that-could-not-be-spent-twice.md) | 15,309 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-070 | 70 | [70-keld-and-the-toll-no-receipt-could-make-lawful.md](./chapter-01/70-keld-and-the-toll-no-receipt-could-make-lawful.md) | 17,744 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-071 | 71 | [71-orra-and-the-field-beneath-the-retaining-wall.md](./chapter-01/71-orra-and-the-field-beneath-the-retaining-wall.md) | 13,926 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-072 | 72 | [72-deren-and-the-bell-that-would-not-promise-safe-water.md](./chapter-01/72-deren-and-the-bell-that-would-not-promise-safe-water.md) | 14,541 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-073 | 73 | [73-aven-and-the-levy-that-could-not-be-taken-from-seed.md](./chapter-01/73-aven-and-the-levy-that-could-not-be-taken-from-seed.md) | 11,422 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-074 | 74 | [74-teren-and-the-six-horses-that-could-not-be-sent.md](./chapter-01/74-teren-and-the-six-horses-that-could-not-be-sent.md) | 14,441 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-075 | 75 | [75-mira-and-the-school-table-that-could-not-be-fed-by-borrowed-seed.md](./chapter-01/75-mira-and-the-school-table-that-could-not-be-fed-by-borrowed-seed.md) | 14,532 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-076 | 76 | [76-dela-and-the-infirmary-water-that-had-to-be-counted-before-the-wounds-could-be-washed.md](./chapter-01/76-dela-and-the-infirmary-water-that-had-to-be-counted-before-the-wounds-could-be-washed.md) | 13,605 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-077 | 77 | [77-ressa-and-the-measure-of-relief.md](./chapter-01/77-ressa-and-the-measure-of-relief.md) | 12,535 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-078 | 78 | [78-merek-and-the-wheel-that-could-carry-the-mill-load.md](./chapter-01/78-merek-and-the-wheel-that-could-carry-the-mill-load.md) | 13,324 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-079 | 79 | [79-sera-and-the-line-that-could-not-be-taken-as-compensation.md](./chapter-01/79-sera-and-the-line-that-could-not-be-taken-as-compensation.md) | 14,334 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-080 | 80 | [80-seli-and-the-ferry-that-could-open-only-when-the-river-allowed.md](./chapter-01/80-seli-and-the-ferry-that-could-open-only-when-the-river-allowed.md) | 16,903 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-081 | 81 | [81-edras-and-the-third-measure-the-mill-could-not-grind-on-a-promise.md](./chapter-01/81-edras-and-the-third-measure-the-mill-could-not-grind-on-a-promise.md) | 14,845 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-082 | 82 | [82-nessa-and-the-crop-measure-that-could-not-be-promised-twice.md](./chapter-01/82-nessa-and-the-crop-measure-that-could-not-be-promised-twice.md) | 13,352 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-083 | 83 | [83-corren-and-the-hours-the-road-had-accepted-but-the-office-had-not-yet-paid.md](./chapter-01/83-corren-and-the-hours-the-road-had-accepted-but-the-office-had-not-yet-paid.md) | 15,452 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-084 | 84 | [84-maelor-and-the-register-that-could-not-make-a-harvest-certain.md](./chapter-01/84-maelor-and-the-register-that-could-not-make-a-harvest-certain.md) | 14,234 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-085 | 85 | [85-darel-and-the-loads-the-road-could-not-carry-all-at-once.md](./chapter-01/85-darel-and-the-loads-the-road-could-not-carry-all-at-once.md) | 12,650 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-086 | 86 | [86-sivren-and-the-winter-stores-that-could-not-be-counted-twice.md](./chapter-01/86-sivren-and-the-winter-stores-that-could-not-be-counted-twice.md) | 11,842 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-087 | 87 | [87-edran-and-the-winter-request-that-could-not-become-a-command-before-funding.md](./chapter-01/87-edran-and-the-winter-request-that-could-not-become-a-command-before-funding.md) | 11,846 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-088 | 88 | [88-hesta-and-the-bowl-that-could-not-be-filled-by-an-estimate.md](./chapter-01/88-hesta-and-the-bowl-that-could-not-be-filled-by-an-estimate.md) | 13,407 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-089 | 89 | [89-calven-and-the-stone-course-that-could-not-be-called-a-road-before-water-had-tested-it.md](./chapter-01/89-calven-and-the-stone-course-that-could-not-be-called-a-road-before-water-had-tested-it.md) | 13,940 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-090 | 90 | [90-ordan-and-the-petition-that-could-not-make-an-unlawful-toll-lawful-by-being-collected.md](./chapter-01/90-ordan-and-the-petition-that-could-not-make-an-unlawful-toll-lawful-by-being-collected.md) | 17,116 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-091 | 91 | [91-marren-and-the-bridge-limit-that-could-not-be-raised-by-a-new-board-a-familiar-cart-or-a-mans-need-to-reach-market.md](./chapter-01/91-marren-and-the-bridge-limit-that-could-not-be-raised-by-a-new-board-a-familiar-cart-or-a-mans-need-to-reach-market.md) | 13,202 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-092 | 92 | [92-varrin-and-the-grain-that-could-not-be-sold-twice-promised-before-funding-or-delivered-before-the-road-was-ready.md](./chapter-01/92-varrin-and-the-grain-that-could-not-be-sold-twice-promised-before-funding-or-delivered-before-the-road-was-ready.md) | 15,107 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-093 | 93 | [93-dela-and-the-measure-of-care-that-could-not-be-promised-before-water-medicine-labour-and-a-lawful-road-had-each-been-counted.md](./chapter-01/93-dela-and-the-measure-of-care-that-could-not-be-promised-before-water-medicine-labour-and-a-lawful-road-had-each-been-counted.md) | 12,248 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-094 | 94 | [94-sera-and-the-garden-boundary-that-could-not-be-given-to-the-road-before-the-survey-drainage-temporary-access-and-household-loss-had-been-separately-measured.md](./chapter-01/94-sera-and-the-garden-boundary-that-could-not-be-given-to-the-road-before-the-survey-drainage-temporary-access-and-household-loss-had-been-separately-measured.md) | 13,510 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-095 | 95 | [95-edda-and-the-pasture-agreement-that-could-not-be-extended-by-gratitude-alone.md](./chapter-01/95-edda-and-the-pasture-agreement-that-could-not-be-extended-by-gratitude-alone.md) | 12,828 | SOURCE LENGTH PASS — chapter status unverified |
| SRC-096 | 96 | [96-aven-and-the-return-that-could-not-turn-separate-duties-into-a-common-treasury.md](./chapter-01/96-aven-and-the-return-that-could-not-turn-separate-duties-into-a-common-treasury.md) | 12,526 | SOURCE LENGTH PASS — chapter status unverified |

## Expansion backlog

The following source files fall below the 10,001-word reference benchmark. The final column shows the hypothetical number of additional words required only under the assumption that each source file remains an independent chapter. This is not the final expansion target; actual chapter grouping must be established first.

| Source ID | Current source words | Hypothetical additional words if independent |
|---|---:|---:|
| SRC-001 | 7,645 | 2,356 |
| SRC-002 | 5,930 | 4,071 |
| SRC-003 | 5,010 | 4,991 |
| SRC-004 | 3,760 | 6,241 |
| SRC-005 | 7,087 | 2,914 |
| SRC-006 | 5,169 | 4,832 |
| SRC-007 | 9,077 | 924 |
| SRC-008 | 5,955 | 4,046 |
| SRC-009 | 5,915 | 4,086 |
| SRC-010 | 6,469 | 3,532 |
| SRC-011 | 2,678 | 7,323 |
| SRC-012 | 2,471 | 7,530 |
| SRC-013 | 2,385 | 7,616 |
| SRC-014 | 2,201 | 7,800 |
| SRC-015 | 2,202 | 7,799 |
| SRC-016 | 1,721 | 8,280 |
| SRC-017 | 1,956 | 8,045 |
| SRC-018 | 1,908 | 8,093 |
| **Total** | **79,539** | **100,479** |

## Counting provenance and limitations

- SRC-001 through SRC-042 were counted in this audit by retrieving each complete source blob from GitHub and counting whitespace-separated tokens.
- SRC-043 through SRC-096 use the 54 individual counts already recorded as read-back-verified in `manuscript/README.md`. Those 54 counts are documented there as originating from complete Markdown files fetched back from GitHub; they were not independently recalculated again during this pass.
- Passing the word-count threshold does not certify narrative quality, single-viewpoint integrity, chronology or absence of repetition.
- The full scene-level POV audit, cross-chapter chronology audit, internal-link audit and title review remain open. Do not mark those dimensions complete based only on this table.
- No source Markdown content was changed, deleted, shortened, merged or moved by this audit.


> **Interpretation rule:** this register inventories source installments, not approved chapters. Source word counts cannot establish a chapter's POV integrity, chronology, dramatic completeness or final word-count status. Final chapter IDs and expansion targets will be assigned only after the scene-level viewpoint map is complete.
