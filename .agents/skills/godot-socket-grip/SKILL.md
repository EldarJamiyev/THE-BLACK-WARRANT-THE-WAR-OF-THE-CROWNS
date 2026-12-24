---
name: godot-socket-grip
description: Godot 4.8 SkeletonProfileHumanoid retargeting, BoneAttachment3D -> GripOffset -> WeaponMount hierarchy, AnimationTree masking, ragdolls, and <0.05m palm-to-grip verification.
---
# Godot 4.8 Skeleton & Socket-Grip Systems (`godot-socket-grip`)

## Mandatory Hierarchy (Zero `_process()` / `LookAt` Hacks)
```text
Skeleton3D (%Skeleton3D, SkeletonProfileHumanoid BoneMap)
├── BoneAttachment3D (%RightHandSocket, bone_name = "weapon_socket_r")
│   └── Node3D (%RightGripOffset — WeaponData.grip_offset local transform)
│       └── Node3D (%RightWeaponMount, scale = Vector3.ONE -> wpn_*.glb)
│           ├── Marker3D (TipMarker / MuzzlePoint)
│           └── Marker3D (ForegripMarker)
├── BoneAttachment3D (%LeftHandSocket, bone_name = "weapon_socket_l")
│   └── Node3D (%LeftGripOffset) -> Node3D (%LeftWeaponMount, scale = Vector3.ONE)
└── BoneAttachment3D (%BackSocket, bone_name = "back_socket")
```

## Hard Invariants
1. **Socket Binding Only:** Always attach weapons to non-deforming `weapon_socket_r`/`weapon_socket_l` via `BoneAttachment3D`. **Never** attach to animated finger/wrist bones, never bake weapons into character `.glb`, never leave non-unit scale on mounts.
2. **Animation & Aiming:** Use `AnimationTree` StateMachine (`Idle/Walk/Run/Charge/Attack/Block/Reload`) + `AnimationNodeBlend2` bone-filtered upper/lower body masking + `LookAtModifier3D` for head/spine tracking + call-method tracks for impact/audio timing.
3. **Hitboxes & Ragdolls:** Attach `Area3D` capsule hitboxes (`Head: 2.0x`, `Torso: 1.0x`, `Limb: 0.75x`) to bones; trigger `PhysicalBone3D` simulation on death with clean ragdoll cleanup.
4. **Combat Feel:** Apply damped spring sway/recoil on `GripOffset`, surface impact material mapping, hybrid hitscan/ballistic bolts, weapon inspect (`[F]`), and `0.04s` hitstop on heavy strikes.
5. **Automated `< 0.05m` QA Gate:** Every rigged character + weapon pair must pass automated GUT + live playtest verification proving `hand_palm_pos.distance_to(weapon_grip_pos) < 0.05` meters and `weapon_mount.scale == Vector3.ONE`.
