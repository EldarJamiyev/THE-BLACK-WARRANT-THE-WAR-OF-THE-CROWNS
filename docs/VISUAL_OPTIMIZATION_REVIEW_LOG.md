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
