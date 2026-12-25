# VISUAL_STYLE.md — The Black Warrant (Godot 4.8 Vulkan Forward+)

Authoritative technical art contract governing all 3D scenes, shaders, materials, lighting, and UI under `black_warrant_godot/`.

## 1. Grounded Northern Medieval Realism — Cohesive Mid-Poly PBR Lock
- **Locked Visual Direction:** Cohesive dark-medieval mid-poly PBR (*Mount & Blade II: Bannerlord* / *Wartales* visual tier) — matched texel density (`<= 2048px`), authentic weathered materials, zero clashing hyper-real scans next to low-poly primitives.
- **Palette Balance:** 65% Dark Oak (`#211A15`), Black Iron (`#171819`), Northern Slate (`#34383A`); 20% Aged Vellum (`#E8DEC8`) + Sepia Ink (`#231A12`); 10% Hammered Brass (`#B49354` / `#C59B48`); 5% Wax Crimson (`#792F32`).
- **HARD RULE — Zero Coded 3D Geometry:** Never build characters, armor regalia, trees, grass shards, castles, watchtowers, or furniture out of procedural GDScript `BoxMesh`, `CylinderMesh`, `SphereMesh`, `TorusMesh`, or raw `SurfaceTool` cones/triangles. Every hero, troop, conifer, alpha-tested grass tuft, fortress, and hall prop MUST be a real sculpted CC0/MIT/CC-BY-4.0 `.glb` asset with matched PBR materials and baked AO.

## 2. WorldEnvironment & Post-Processing Standard
- **Tonemapping:** `TONE_MAPPER_ACES`, `tonemap_white = 6.0`, `tonemap_exposure = 1.0`.
- **Contact Grounding:** `ssao_enabled = true`, `ssil_enabled = true` (subtle `0.45–0.65`), `glow_enabled = true` with `glow_hdr_threshold = 1.15` (no clipped white bloom).
- **Shadows:** `DirectionalLight3D` 4-split PSSM (`SHADOW_PARALLEL_4_SPLITS`), `shadow_blur = 2.0`, `shadow_bias = 0.03`, `shadow_normal_bias = 1.5`.
- **Atmosphere:** Poly Haven CC0 Nordic HDRI sky dome + subtle distance fog / volumetric haze matching sky horizon tint.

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
