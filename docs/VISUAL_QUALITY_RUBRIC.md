# Visual Quality Rubric — Hybrid 2D/3D AAA Presentation Benchmark
## *The Black Warrant: The War of the Crowns* (`the-black-warrant-2d`)

> **Benchmark References:** *Crusader Kings III* (illustrated relief cartography & character dossiers), *Pentiment* (illuminated manuscript & diegetic folio chrome), *Total War: Three Kingdoms* (ink-and-relief strategic readability), *The Banner Saga* (austere hand-painted 2D silhouette staging).
> **Binding Canon & Design-First Constraint:** Strictly non-supernatural northern medieval realism (dark steel, wool, slate, iron, timber, firelight, snow, alpine weather; zero fantasy glow). Grand Strategy World Atlas & Tactical War-Table remain pure Canvas2D (`< 4 ms`); WebGL2 3D is authorized strictly on `showcase.html` & `game/scene3d/` with automatic Pure-2D fallback. Every UI/art/3D iteration must FIRST generate and visually inspect a **Nano Banana 3** design reference plate under `assets/design-refs/`.

## 1. Ten Weighted Scoring Dimensions (0–10 Each)

| # | Dimension | Weight | Target (`Ultra`) | Target (`Low`) | Evaluation Criteria |
|---|---|---:|---:|---:|---|
| 1 | **Complete-Frame Composition & Eye Flow** | 12% | `>= 8.5` | `>= 7.5` | Clear focal hierarchy; HUD frames the map without crowding central gameplay space; zero orphaned floating panels. |
| 2 | **Cartographic Materiality** | 12% | `>= 8.5` | `>= 7.5` | Crisp NW analytical hillshading, coastal bathymetry, navigable rivers, elevation snowlines, and parchment grain in Atlas lens. |
| 3 | **Architectural Landmark Presence & Scale** | 12% | `>= 8.5` | `>= 7.5` | Distinct Blender-baked isometric miniatures for all 13 major seats with grounded contact shadows and crisp silhouette legibility. |
| 4 | **Unit / Force Silhouette & Tactical Readability** | 10% | `>= 8.5` | `>= 7.5` | Clear distinction between Black Banner, Domain Wardens, and rival polities; readable animated 2D sprites + NATO counter toggle. |
| 5 | **Weather, Atmosphere & Grounded Lighting** | 10% | `>= 8.5` | `>= 7.5` | Directional mountain snow/rain, cloud shadow drift, dusk/night firelight at inhabited keeps (zero supernatural aura). |
| 6 | **Diegetic HUD & Chrome Integration** | 10% | `>= 8.5` | `>= 7.5` | Embossed iron, warm brass, parchment folio typography (`Cinzel` / `Source Serif 4`); looks like a sovereign war-table, never a generic web app. |
| 7 | **Interactive State Clarity** | 8% | `>= 8.5` | `>= 7.5` | Unambiguous default/hover/active/focus-visible/disabled states; clear selection rings, route previews, and targeting arcs. |
| 8 | **Information Density & Zero Clipping** | 10% | `>= 8.5` | `>= 8.0` | Zero truncated labels or horizontal overflow across Desktop (`1920×1080`), Tablet (`1024×768`), Mobile (`390×844`), and Pseudolocale (`+35%`). |
| 9 | **VFX & Feedback Restraint** | 6% | `>= 8.5` | `>= 7.5` | Tactile wax seals, arrow/bolt volleys with wind arc, steel impact sparks, marching dust/snow — restrained, grounded, respects `prefers-reduced-motion`. |
| 10 | **Technical Image Quality & Frame Pacing** | 10% | `>= 8.5` | `>= 8.0` | Crisp DPR rendering, zero shimmer or blurry upscaling; desktop `p95 < 4.0 ms` (`Balanced`), `< 6.0 ms` (`Ultra`); mobile `p95 < 8.0 ms` (`Low`). |

## 2. Eleven Deterministic Canonical Capture States (`S1`–`S11`) + Showcase

Captured via `node scripts/capture-visual-rubric.mjs` for blind same-state before/after comparisons against inspected **Nano Banana 3** target plates (`assets/design-refs/`):
1. `S1_title.png` — Title screen (`1920×1080`)
2. `S2_day1_blackthorne_L3.png` — Campaign Day 1 `06:00`, Blackthorne Keep L3 local theater (`1920×1080`)
3. `S3_continental_L1_political.png` — Continental L1 Political lens (`1920×1080`)
4. `S4_parchment_lens_L2.png` — Regional L2 Parchment Atlas lens (`1920×1080`)
5. `S5_parley_evidence_stage.png` — 3-Column Parley & Evidence Table stage (`1920×1080`)
6. `S6_diplomacy_electors.png` — High Throne & 7 Electors drawer (`1920×1080`)
7. `S7_tactical_blackfen_combat.png` — Pure-2D Tactical War-Table (`Blackfen Causeway`, `1920×1080`)
8. `S8_mobile_390x844_drawer.png` — Mobile portrait viewport (`390×844`) with HUD & touch ergonomics check
9. `S9_settlement_hub_blackthorne.png` — 3-Column Blackthorne Keep Settlement Hub & 3D Diorama toggle (`1920×1080`)
10. `S10_character_dossier_open_book.png` — Two-Page Open Archival Book Character Dossier (`1920×1080`)
11. `S11_audio_mixer_sovereign.png` — 3-Column Sovereign Audio Mixer (`1920×1080`)
12. `showcase.html` — Hybrid WebGL2 + Pure-2D Blackthorne Keep Interactive Showcase & Frontier Archive (`1920×1080`)
