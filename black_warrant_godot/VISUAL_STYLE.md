# VISUAL_STYLE.md — The Black Warrant (Godot 4.8 Vulkan Forward+)

Authoritative technical art contract governing all 3D scenes, shaders, materials, lighting, and UI under `black_warrant_godot/`.

## 1. Grounded Northern Medieval Realism — Cohesive Mid-Poly PBR Lock
- **Locked Visual Direction:** Cohesive dark-medieval mid-poly PBR native to *The Black Warrant: The War of the Crowns* — matched texel density (`<= 2048px`), authentic weathered northern materials, zero clashing scans next to untextured primitives.
- **Palette Balance:** 65% Dark Oak (`#211A15`), Black Iron (`#171819`), Northern Slate (`#34383A`); 20% Aged Vellum (`#E8DEC8`) + Sepia Ink (`#231A12`); 10% Hammered Brass (`#B49354` / `#C59B48`); 5% Wax Crimson (`#792F32`).
- **Character GLB Preservation Lock:** All existing character `.glb` skins, mesh identities, and textures are canonical and preserved unchanged. Improvements are delivered strictly via rigging, skinning, procedural animation/pose calibration, pedestal/prop cleanup, runtime shader/lighting calibration, and performance optimization.

## 2. WorldEnvironment, Tiered GPU Presets & Post-Processing
- **Tonemapping:** `TONE_MAPPER_ACES`, `tonemap_white = 6.0`, `tonemap_exposure = 1.0`.
- **Tiered GPU Scaling (Intel Arc iGPU >= 60 FPS @ 2880x1800):**
  - `Low / Integrated`: `FSR 1.0` + `FXAA`, 2-split shadows, reduced particle ratio, active GPU skinning (`16–20 Hz` distant throttling).
  - `Auto / Medium (Arc iGPU Default)`: `FSR 2.2` / `FSR 1.0` + dynamic resolution scaling (`DRS`), 2-split PSSM shadows, `LightmapGI` + `ReflectionProbe` interior bounce.
  - `High / Sovereign (Discrete GPU)`: `MSAA 2x`, 4-split 4096px PSSM shadows, `SSAO + SSIL`, `glow_hdr_threshold = 1.15`.
- **Atmosphere:** Poly Haven CC0 Nordic HDRI sky dome + horizon-matched distance fog.

## 3. PBR Roughness & Metallic Budgets
- **Forged Steel / Darkened Plate:** `metallic = 0.75`, `roughness = 0.36–0.44` + real micro-roughness/normal variation (never plastic mirror-black).
- **Granite / Basalt / Flagstone:** `metallic = 0.0`, `roughness = 0.80–0.92`, world-space triplanar normal mapping on slopes `> 38°`.
- **Alpine Snow:** `metallic = 0.0`, `roughness = 0.62–0.70`, Perlin noise border blending with rock crevices.
- **Wet Riverbank / Shoreline:** `roughness = 0.15–0.24`, darkened wet albedo near `water_y`.
- **Heavy Northern Wool / Tapestry / Carpet:** `metallic = 0.02`, `roughness = 0.86–0.94` + fabric weave normal map.

## 4. Character Rigging & Socket Contract
- Single humanoid `Skeleton3D` (`<= 64` bones), `SkeletonProfileHumanoid` compatible, `BoneAttachment3D -> GripOffset -> WeaponMount` at `(1, 1, 1)` scale, palm-to-grip `< 0.05 m`, randomized idle offsets (`seek(randf())`), soft radial ground contact shadows.

## 5. Asset Folders & Performance Caps
- PBR Texture Maps (`<= 2048px`): `res://assets/pbr/<material>/{albedo,normal,roughness}.jpg`
- HDRIs: `res://assets/hdri/`
- CC0 3D Props/Foliage: `res://assets/models/props/`
- Recolored Brass SVG Icons: `res://assets/icons/sovereign/`
- Budgets: `VIEWPORT_DRAW_CALLS_IN_FRAME < 1500`, `OBJECT_ORPHAN_NODE_COUNT == 0`, `60Hz` Jolt Physics + interpolation.
