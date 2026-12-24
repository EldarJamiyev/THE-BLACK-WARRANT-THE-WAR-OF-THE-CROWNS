# World Geography Single Source of Truth

**Status:** Authoritative Engineering & Canon Specification  
**Scope:** Continental scale (`16,384 × 8,192`), 13 polities, 120 canonical locations, 960 generated strategic sites, 68 administrative regions, 420 counties, 18 major rivers, Garamov Domain survey geometry, Skeld archipelago land geometry, Hollow Crown land geometry, and ownership state separation.

---

## 1. Authoritative Data Precedence

| Domain | Authoritative Source | Derived / Consuming Modules |
|---|---|---|
| Polity registry & canonical `areaKm2` | `POLITIES` in `game/canon-data.js` | `game/world-geography-contract.js` → `game/world-scale-manifest.js`, `scripts/validate-world-geography.mjs`, `scripts/validate-world-canon.mjs` |
| Canonical 120 settlement coordinates, `polityId`, `isDomainInterior`, `isOutsideBoundary`, `sealed` | `GAZETTEER_LOCATIONS` in `game/world-gazetteer.js` (synchronized onto `CANON_SETTLEMENTS` in `game/canon-data.js`) | `game/world-geography-contract.js`, `game/world-expansion.js`, `game/province-graph.js` |
| Campaign Day 1 operational baselines (Blackthorne Keep `4,400` pop / `240` garrison, 40-person Keep roster, starting garrisons) | Tier-A anchor definitions in `CANON_SETTLEMENTS` (`game/canon-data.js`) | `game/engine-core.js`, `game/living-realm.js`, `game/world-geography-contract.js` |
| Garamov Domain survey perimeter (`18,240 km²`, `565.0 km`, 121 pillars, 14 gateways, 31 watch stations, 7 sectors) | `game/domain-boundary-geometry.js` + `DOMAIN_SURVEY_REGISTRY` (`game/canon-data.js`) | `game/world-scale-manifest.js`, `game/map-renderer.js`, `game/terrain-baker.js`, `game/world-expansion.js` |
| Skeld archipelago (`180,000 km²`, island-only, 0 mainland borders) & Hollow Crown (`14,000 km²`, volcanic island + Elyrath headland) | `game/special-territory-geometry.js` | `game/world-scale-manifest.js`, `game/world-expansion.js`, `scripts/validate-world-geography.mjs` |
| Mainland territory partition (10 mainland polities, `2,548,760 km²` exclusive sum) | `game/world-scale-manifest.js` calibrated directly from `EXCLUSIVE_MAINLAND_AREA_TARGETS_KM2` | `game/terrain-baker.js`, `game/map-renderer.js`, `game/world-expansion.js` |
| Schematic overview atlas | `world-map.js` (explicitly labeled schematic overview aligned to gameplay geography) | `black_warrant_fandom_ultimate.html` |

> **Obsolete Reference Removed:** Older comments in `game/world-gazetteer.js` and `game/canon-data.js` referenced a non-existent `master_world_data.json`. That file is not part of the repository; `game/world-gazetteer.js`, `game/canon-data.js`, and `WORLD_ATLAS_SEVEN_EMPIRES.md` are the authoritative runtime and lore sources.

---

## 2. World Constants & Dual-Scale Reconciliation

| Constant | Canonical Value | Notes |
|---|---:|---|
| World Canvas | `16,384 × 8,192` px | Immutable |
| Route Pacing Scale (`KM_PER_WORLD_PX`) | `0.28 km/px` | Preserved for route distances & logistics marching |
| Total Outer World Canonical Area | `2,761,000 km²` | Sum of 12 outer polities (Garam `420,000 km²` includes nested Garamov Domain `18,240 km²`) |
| Exclusive Mainland Calibration Target | `2,548,760 km²` | 10 mainland polities excluding Skeld (`180,000`), Hollow Crown (`14,000`), and nested Garamov Domain (`18,240`) |
| Canonical Locations | `120` | Immovable canonical coordinates |
| Generated Strategic Sites | `960` | `isCanonical: false`, `canonStatus: 'GENERATED'`, `isNavigable: true`, `0` inside Domain |
| Total Navigable Locations | `1,080` | `120 + 960` |
| Administrative Regions / Counties | `68` / `420` | Deterministic seed `8420914` |
| Major Rivers / Validated Routes | `18` / `>= 2,110` (`2,357` baseline) | Zero invalid land/sea crossings |

### Areal Measurement Methodology
The pre-baked 8K HD continental relief plates and 120 immovable canonical settlements occupy `~62.7M px²` of land on the `16,384 × 8,192` world canvas. Under the continental areal projection (`totalWorldLandArea = 2,761,000 km²`), each land pixel² represents `2,761,000 / totalLandPx² ≈ 0.0440 km²/px²` (`~0.2098 km/px` areal length scale), while overland marching retains `KM_PER_WORLD_PX = 0.28 km/px` for tactical travel pacing. Every polity's measured area is evaluated on an independent high-resolution land-only grid (`>= 1024 × 512`, cross-checked against a finer convergence grid):
- **Water pixels (`sampleWorldElevation(x, y) < 0`) are never counted as territorial land.**
- **Garam (`420,000 km²`)** is measured as `exclusiveGaramMainland + nestedGaramovDomain`.
- **Garamov Domain (`18,240 km²`, `565.0 km` perimeter)** is measured both by exact shoelace polygon geometry and by high-resolution interior land-pixel count, strictly nested inside Garam.
- **Tolerance:** `<= 3.0%` preferred, `<= 5.0%` hard CI maximum error across all 13 polities.

---

## 3. Reconciliation of Overlapping Tier-A & Gazetteer Records

All 23 Tier-A anchors in `CANON_SETTLEMENTS` share identical IDs, coordinates (`x`, `y`), `polityId`, and boundary flags (`isDomainInterior`, `isOutsideBoundary`, `closedFrontier`, `sealed`) with `GAZETTEER_LOCATIONS`. Intentional operational vs. gazetteer distinctions are explicitly preserved via `game/world-geography-contract.js`:
- **Blackthorne Keep (`blackthorne_keep`):** Retains Campaign Day 1 operational seat baseline (`population: 4,400`, `garrison: 240`, representing the Keep & Seat-Town combined opening state), while exposing explicit `keepPopulation: 650`, `keepGarrison: 420` (fortress proper in `GAZETTEER_LOCATIONS`) and distinct `blackthorne_ward` (`4,400` / `180`).
- **Second Founding Domain Baselines:** `GAZETTEER_LOCATIONS` retains its canonical protected baselines (`frostgate_outer_hall: 280/40`, `ironvein: 2,900/90`, `grimwater: 2,200/60`, `pinefall: 920/20`, `wolfcross: 740/20`, `whitebarrow: 1,080/25`).
- **Frostgate Outer Hall (`frostgate_outer_hall`):** Legally administered by House Garamov (`polityId: 'garamov_domain'`), yet canonically located **strictly outside** the 565.0 km surveyed Domain boundary (`isOutsideBoundary: true`, `isDomainInterior: false`), so its geographic coordinate resolves to host empire `'garam'` outside the closed frontier.

---

## 4. Strict Ownership & Control State Separation

Simulation and UI systems must never conflate the three distinct territorial concepts:
1. **`polityId` (Permanent Geographic Polity):** Immutable canonical/geographic jurisdiction of a coordinate or holding.
2. **`ownerPolityId` (Current Legal Sovereign Owner):** Changes only through ratified peace treaties, legal cessions, or lawful edicts in `game/territorial-engine.js`.
3. **`controllerPolityId` (Current Military Occupier / Controller):** Changes immediately when a siege or assault succeeds; visually and logically distinct from permanent annexation until ratified by peace.
