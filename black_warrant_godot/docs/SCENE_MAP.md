# SCENE_MAP.md — Authoritative Godot 4.8 Scene Hierarchy

```text
Main (res://scenes/main.tscn)
├── World3D (scripts/world_3d.gd)
│   ├── WorldEnvironment (ACES + ProceduralSky + Dawn Fog)
│   ├── DirectionalLight3D (NW-315° relief sun, 4096px 4-split PSSM)
│   ├── ContinentMesh3D (384×192 PlaneMesh + world_terrain.gdshader)
│   ├── OceanWater3D (ocean_water.gdshader)
│   ├── Settlements3D (8 Blender 8K GLBs + multi-part stone keeps)
│   ├── ImperialRoads3D (CCW sunlit stone highways)
│   ├── NorthernPineForests3D (9,500 GPU-instanced pines)
│   ├── BlackBannerArmy3D (EldarCampaignRig + 2 rigged Banner guards)
│   └── CameraRig -> Camera3D + GPUParticles3D (radial soft snow flurries)
├── Battle3D (scripts/battle_3d.gd)
│   ├── AttackTokenManager (src/components/attack_token_manager.gd)
│   ├── VfxPool (src/components/vfx_pool.gd — 20 sparks + 24 bolts)
│   ├── Greybridge Arena (triplanar banks, 8K bridge/braziers/pines/cairns)
│   └── RiggedSoldier[] -> WeaponSocketRig -> %Skeleton3D
│       ├── BoneAttachment3D (weapon_socket_r) -> RightGripOffset -> RightWeaponMount -> wpn_*.glb
│       ├── BoneAttachment3D (weapon_socket_l) -> LeftGripOffset -> LeftWeaponMount -> wpn_*.glb
│       └── BoneAttachment3D (back_socket) -> BackWeaponMount
├── Keep3D (scripts/keep_3d.gd)
│   ├── Modular 2.0m Great Hall (Floor/Walls/Pillars/Hearth/WarTable/ArmoryRack/ReflectionProbe/KeepReverb)
│   ├── EldarGaramov3D (EldarController -> WeaponSocketRig + YawPivot/PitchPivot/SpringArm3D/Camera3D)
│   └── CourtNPC[] (Aliya Jamiyeva, Cedric Ravenshield, Korvin Varga, Alistair Penrose)
└── MainUI (scripts/main_ui.gd)
    ├── LabelsLayer, TitleOverlay, CampaignHUD, SettlementCard, BattleHUD, KeepHUD, ModalShell
    ├── DamageNumbersLayer (24 pooled labels)
    ├── TelemetryOverlay (FPS / ms / draw calls / orphans)
    └── DevConsole (` command console)
```
