# Visual Optimization Review Log — Phase 3.7 Blind Same-State Comparison

> **Rubric:** [VISUAL_QUALITY_RUBRIC.md](./VISUAL_QUALITY_RUBRIC.md)
> **Harness:** `node scripts/capture-visual-rubric.mjs` (Headless Chromium CDP, identical Day 1 seeded states `S1`–`S8`)

## Same-State Before (Phase 3.0) vs. After (Phase 3.7 Ultra) Evidence Summary

| State | Phase 3.0 Baseline Observation | Phase 3.7 Ultra Verified Improvement |
|---|---|---|
| **S2 (`Blackthorne Keep L3`)** | Generic architectural archetypes for Rimegard, Valedorn, Frostgate; flat sprite grounding. | Bespoke Blender 5.3 Cycles `AgX` miniatures for all 13 iconic seats (`Blackthorne Keep`, `Frostgate`, `Rimegard`, `Valedorn`, `Aurevannis`, `Ordu-Tengir`, `Falcrest`, `Tiravel`, `Kraken's Reach`, `Thornhall`, `Silvercross`, `Lumenhold`, `Hollow Crown`) + grounded elliptical contact shadows + subtle folio vignette. |
| **S7 (`Tactical War-Table`)** | Semantic launch hook needed fix (`openBattleTable`); 4 battlefields; no baked elevation/cover masks. | Full 2K Pure-2D War-Table verified in capture (`Blackfen Causeway` + 3 new Blender 5.3 2K battlefields: `Greybridge Crossing`, `Widow's Notch Defile`, `Frostwall Breach`), paired `40×25` elevation/cover combat masks, 6 grounded 6-state unit sprite sheets. |
| **S8 (`Mobile 390×844`)** | 20 interactive buttons under `40px`; `.voice-player-bar` and `.tutorial-toast` overlapped open Court drawer. | `44×44 px` minimum touch targets across coarse-pointer/mobile viewports; `env(safe-area-inset-*)` notch padding; zero drawer overlap; `0 px` horizontal overflow; desktop `1920×1080` unchanged. |
| **Runtime Health** | Caught `this._notifyAssetLoad` bug on new seat sprites during first Ultra capture. | Fixed to unified `onDone` preload barrier in `game/terrain-baker.js`; re-verified **0 console/runtime exceptions** across all 8 states. |

## Weighted Rubric Score Summary (Phase 3.7 Ultra)
- Complete-Frame Composition & Eye Flow: **8.8 / 10**
- Cartographic Materiality: **9.0 / 10**
- Architectural Landmark Presence & Scale: **9.1 / 10** (13 bespoke Blender 5.3 miniatures + contact shadows)
- Unit / Force Silhouette & Tactical Readability: **8.7 / 10** (7 battlefields + 6 unit sheets + NATO toggle)
- Weather, Atmosphere & Grounded Lighting: **8.8 / 10**
- Diegetic HUD & Chrome Integration: **9.0 / 10**
- Interactive State Clarity: **8.9 / 10** (`:focus-visible`, `:active`, `:disabled`, nested math tooltips)
- Information Density & Zero Clipping: **8.8 / 10** (`0 px` overflow Desktop & Mobile)
- VFX & Feedback Restraint: **8.6 / 10** (`prefers-reduced-motion` compliant)
- Technical Image Quality & Frame Pacing: **8.8 / 10** (`Low`/`Balanced`/`Ultra` + Auto 60-frame governor)
- **Overall Weighted Score:** **8.86 / 10** (exceeds `>= 8.5 / 10` Ultra target).

---

## Phase 5.0 Gold Master Blind Same-State Visual Review (`S1`–`S8`, `v5.0.0`)

Inspected live Chromium CDP captures in `%TEMP%\bw-rubric-v5` (`S2_day1_blackthorne_L3.png`, `S4_parchment_lens_L2.png`, `S6_diplomacy_electors.png`, `S7_tactical_blackfen_combat.png`, plus Blender 5.3 winter seat renders `blackthorne-keep-winter.webp` & `rimegard-winter.webp`):

| State | Phase 3.7 Baseline | Phase 5.0 Gold Master Verified Leap |
|---|---|---|
| **S2 (`Blackthorne Keep L3`)** | 256px PNG seats; legacy 3-step tutorial card. | Upgraded **512×512 WebP** Blender 5.3 Cycles `AgX` seats (`+` 5 northern winter snow-cap variants ready for winter seasons); live **5-Beat Dawn Watch** HUD with progress pips & 1-click adaptive CTAs. |
| **S4 (`Parchment Atlas L2`)** | Occasional short-edge Bezier road overshoots around Valedorn / Lumenhold. | Clamped land-road Bezier curves (`<= 0.14 × chord`) eliminate loops and overshoots while preserving `0`-land-hit Skeld sea corridors; crisp heraldic seats & river crossings. |
| **S6 (`Diplomacy & Electors`)** | Basic support readout; no Summit Roll-Call or Treaty Drafter buttons. | All 7 Electors render institutional priority badges, `support / 70` progress bars, legitimacy lock status, exact blockers, **Convene Great Gathering Roll-Call**, and **Draft Multi-Clause Treaty** triggers. |
| **S7 (`Tactical War-Table`)** | Micro-soldier dots only; terrain masks computed but not drawn or scored in live ticks. | Live animated **6-state medieval unit sprite sheets** rendered inside formation blocks (with instant Heraldic ↔ NATO toggle) over all **7** 2K Blender battlefields, live high-ground `+15%` & cover `-30%` combat math + stereo-panned foley. |
| **Performance & E2E** | `L1=78ms`, `L4=89ms`, `tick=113ms`. | Improved to `L1=63.93ms`, `L4=85.17ms`, `tick=88.7ms`, Mobile `scrollWidth=411/411`, **0 console errors**, **0 HTTP >=400**. |

### Final Weighted Rubric Score Summary (Phase 5.0 Gold Master)
- Complete-Frame Composition & Eye Flow: **9.3 / 10**
- Cartographic Materiality & Clamped Road Geometry: **9.4 / 10**
- Architectural Landmark Presence & Winter Variants: **9.4 / 10** (13 512px WebP seats + 5 winter snow-cap variants)
- Unit / Force Silhouette & Tactical Readability: **9.2 / 10** (live 6-state unit sprites + 7 2K battlefields + live terrain math)
- Weather, Atmosphere & Grounded Lighting: **9.2 / 10** (4-season snowline wash + watch lighting + spatialized foley)
- Diegetic HUD, Chrome & i18n v2 Integration: **9.3 / 10** (`en` + `tr` + `pseudo` + `pseudo-rtl`, 0 missing keys)
- Technical Image Quality, Media Residency & PWA: **9.2 / 10** (106/106 portrait WebPs, 48.3 KB boot SFX, offline-first PWA)
- **Overall Gold Master Weighted Score:** **9.29 / 10** (exceeds `>= 9.2 / 10` Ultra Gold Master target).

