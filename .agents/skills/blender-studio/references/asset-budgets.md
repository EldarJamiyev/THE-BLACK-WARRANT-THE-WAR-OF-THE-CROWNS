# 8K Master vs WebGL2 Runtime Budgets (`assets/models_3d/`)

| Asset Type (`--type`) | Target Poly Cap | Master Archive (`assets/studio_8k_master/`, gitignored) | Runtime `.glb` (`assets/models_3d/`, GitHub-tracked) | Max Runtime Size |
| :--- | :---: | :--- | :--- | :---: |
| `architecture` (Blackthorne Keep, Widow's Notch) | `<= 65,000` tris | `8192×8192` Albedo, Roughness, Metallic, Normal, AO + `.glb` | `4096px` WebP + ORM + Draco L6 | `<= 18 MB` |
| `hero` (Crown of Steel, War-Table, Banners) | `<= 45,000` tris | `8192×8192` 5-map PBR + `.glb` | `4096px` WebP + ORM + Draco L6 | `<= 14 MB` |
| `character` (Sovereign / Guard Statue) | `<= 40,000` tris | `8192×8192` 5-map PBR + `.glb` | `4096px` WebP + ORM + Draco L6 | `<= 14 MB` |
| `interior` (Great Hall Cockpit Frame) | `<= 55,000` tris | `8192×8192` 5-map PBR + `.glb` | `4096px` WebP + ORM + Draco L6 | `<= 16 MB` |
| `foliage` / Prop (Pine, Pillar, Cairn, Brazier) | `<= 18,000` tris | `4096–8192px` 5-map PBR + `.glb` | `2048px` WebP + ORM + Draco L6 | `<= 5 MB` |

## Mandatory QA Thresholds (`--require-pass`)
- `vertices > 0`, `triangles > 0`, `uvLayers >= 1`
- `nanVertices === 0`
- `albedoStdDev > 0.008` (proves baked texture is NOT blank black/solid!)
- `groundedDeltaZ <= 0.05` (pivot cleanly seated at `Z = 0.0`)
- `fileSizeMB <= 20` (GitHub-safe + instant browser streaming)
- 4-angle + wireframe contact sheet generated and visually inspected via `read_file` or MCP `look`.
