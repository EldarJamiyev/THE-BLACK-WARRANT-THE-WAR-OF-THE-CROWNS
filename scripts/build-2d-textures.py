#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["Pillow>=10,<14", "numpy>=1.26,<3"]
# ///
"""Build 4K CC0 surface masters and compact, directional 2D terrain textures."""

from __future__ import annotations

import argparse
import json
import os
import pathlib
import shutil
import tempfile

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = pathlib.Path(os.environ.get("BW_PBR_CACHE", ROOT / "scratch" / "pbr-cache"))
STAGING = ROOT / "scratch" / "qa" / "2d-material-staging"
MASTER_SIZE = 4096
RUNTIME_SIZE = 1024

MATERIALS = {
    "alpine_rock": {"asset": "rock_06", "micro": "alpine-rock", "sat": 0.78, "tint": (0.96, 0.98, 1.02)},
    "meadow_grass": {"asset": "aerial_grass_rock", "micro": "meadow-grass", "sat": 0.82, "tint": (0.98, 1.00, 0.94)},
    "forest_floor": {"asset": "forrest_ground_01", "micro": "forest-floor", "sat": 0.82, "tint": (0.92, 0.99, 0.91)},
    "marsh_mud": {"asset": "aerial_mud_1", "micro": "marsh-mud", "sat": 0.70, "tint": (0.92, 0.98, 0.84)},
    "steppe_sand": {"asset": "sand_01", "micro": "steppe-sand", "sat": 0.72, "tint": (1.02, 0.99, 0.92)},
    "alpine_snow": {"asset": "snow_02", "micro": "alpine-snow", "sat": 0.34, "tint": (0.96, 0.99, 1.04)},
    "imperial_cobble": {"asset": "cobblestone_floor_08", "micro": "imperial-cobble", "sat": 0.66, "tint": (0.98, 0.98, 1.00)},
}
EXTRA_MASTERS = {
    "stone_wall": ("ashlar_stone", "stone_wall"),
    "slate_roof": ("slate_roof", "roof_slates_02"),
    "rough_timber": ("rough_timber", "bark_brown_02"),
    "cliff_rock": ("cliff_rock", "rock_06"),
    "cobblestone": ("cobblestone", "cobblestone_floor_08"),
}


def to_linear(rgb: np.ndarray) -> np.ndarray:
    return np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)


def to_srgb(rgb: np.ndarray) -> np.ndarray:
    return np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.maximum(rgb, 0) ** (1 / 2.4) - 0.055)


def grade(rgb: np.ndarray, saturation: float, tint: tuple[float, float, float]) -> np.ndarray:
    x = rgb.astype(np.float32) / 255.0
    lum = x[..., 0:1] * 0.2126 + x[..., 1:2] * 0.7152 + x[..., 2:3] * 0.0722
    x = lum + (x - lum) * saturation
    x *= np.asarray(tint, dtype=np.float32).reshape((1, 1, 3))
    return np.clip(x, 0, 1)


def load_rgb(path: pathlib.Path) -> np.ndarray:
    if not path.is_file():
        raise FileNotFoundError(f"Missing PBR source: {path}")
    with Image.open(path) as source:
        source.verify()
    with Image.open(path) as source:
        source = source.convert("RGB")
        if min(source.size) < 1024:
            raise ValueError(f"Source resolution is too small: {path} {source.size}")
        return np.asarray(source, dtype=np.uint8)


def resize_rgb(rgb: np.ndarray, size: int) -> np.ndarray:
    im = Image.fromarray(rgb, mode="RGB")
    return np.asarray(im.resize((size, size), Image.Resampling.LANCZOS), dtype=np.uint8)


def encode_webp(rgb: np.ndarray, path: pathlib.Path, quality: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgb, mode="RGB").save(path, "WEBP", quality=quality, method=6, exact=True)


def edge_delta(rgb: np.ndarray) -> float:
    x = rgb.astype(np.float32) / 255.0
    return float(np.mean(np.abs(x[0] - x[-1]) + np.abs(x[:, 0] - x[:, -1])) / 2)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Copy checked staging outputs into assets/textures.")
    parser.add_argument("--staging", type=pathlib.Path, default=STAGING)
    args = parser.parse_args()

    source_manifest_path = ROOT / "assets" / "textures" / "pbr-sources.json"
    if not source_manifest_path.is_file():
        raise SystemExit("Run `npm run fetch:pbr:2d` first; its verified Poly Haven manifest is missing.")
    source_manifest = json.loads(source_manifest_path.read_text(encoding="utf-8"))
    files: dict[str, dict[str, pathlib.Path]] = {}
    for role in MATERIALS:
        files[role] = {
            key: CACHE / record["path"]
            for key, record in source_manifest["assets"][role]["maps"].items()
        }

    stage = args.staging.resolve()
    stage.mkdir(parents=True, exist_ok=True)
    manifest = {
        "version": "4.0.0",
        "generator": "scripts/build-2d-textures.py",
        "colorSpace": "sRGB albedo; OpenGL tangent normals used only for baked NW micro-relief",
        "masterResolutionPx": MASTER_SIZE,
        "runtimeResolutionPx": RUNTIME_SIZE,
        "credit": "Surface textures: Poly Haven, CC0 1.0 Universal. See pbr-sources.json for asset IDs and source URLs.",
        "textures": json.loads((ROOT / "assets" / "textures" / "manifest.json").read_text(encoding="utf-8"))["textures"],
        "microTextures": {},
        "masters": {},
    }
    output_map: dict[str, np.ndarray] = {}

    for role, spec in MATERIALS.items():
        diffuse_path = files[role].get("diff")
        normal_path = files[role].get("nor_gl")
        if diffuse_path is None or normal_path is None:
            raise ValueError(f"{role} needs both a diffuse and OpenGL normal map")
        diff = load_rgb(diffuse_path)
        normal = load_rgb(normal_path)
        graded = grade(diff, spec["sat"], spec["tint"])
        master = resize_rgb(np.round(graded * 255).astype(np.uint8), MASTER_SIZE)
        slug = spec["asset"]
        master_rel = pathlib.Path("masters") / f"{slug}-4k.webp"
        encode_webp(master, stage / master_rel, 95)
        manifest["masters"][slug] = {
            "path": f"assets/textures/{master_rel.as_posix()}",
            "width": MASTER_SIZE,
            "height": MASTER_SIZE,
            "sourceAssetId": spec["asset"],
            "sourceUrl": source_manifest["assets"][role]["sourceUrl"],
            "license": "CC0 1.0 Universal",
            "sourceResolution": source_manifest["assets"][role]["maps"]["diff"]["resolution"],
            "format": "WebP",
        }

        # Bake restrained NW directional relief in linear light from the scanned normal map.
        diff_small = resize_rgb(diff, RUNTIME_SIZE).astype(np.float32) / 255.0
        normal_small = resize_rgb(normal, RUNTIME_SIZE).astype(np.float32) / 255.0
        normal_vec = normal_small * 2.0 - 1.0
        normal_vec /= np.maximum(np.linalg.norm(normal_vec, axis=2, keepdims=True), 1e-5)
        nw = (-normal_vec[..., 0] * 0.7071 + normal_vec[..., 1] * 0.7071)
        linear = to_linear(grade(np.round(diff_small * 255).astype(np.uint8), spec["sat"], spec["tint"]))
        shaded = np.clip(linear * (1.0 + nw[..., None] * 0.12), 0.0, 1.0)
        runtime = np.round(np.clip(to_srgb(shaded), 0, 1) * 255).astype(np.uint8)
        output_map[role] = runtime
        micro_rel = pathlib.Path("micro") / f"{spec['micro']}.webp"
        encode_webp(runtime, stage / micro_rel, 92)
        manifest["microTextures"][spec["micro"]] = {
            "path": f"assets/textures/{micro_rel.as_posix()}",
            "width": RUNTIME_SIZE,
            "height": RUNTIME_SIZE,
            "sourceAssetId": spec["asset"],
            "sourceUrl": source_manifest["assets"][role]["sourceUrl"],
            "license": "CC0 1.0 Universal",
            "sourceMaps": ["diff", "nor_gl"],
            "normalInterpretation": "Non-Color OpenGL tangent-space normal; baked as subtle NW diffuse relief",
            "edgeDelta": round(edge_delta(runtime), 5),
            "format": "WebP",
        }

    # Replace only the three broad terrain surfaces with matching scanned albedo; retain the
    # existing parchment, ocean, and forest canopy cartographic treatments.
    macro_roles = {"alpine-snow": "alpine_snow", "blackfen-marsh": "marsh_mud", "basalt-masonry": "stone_wall"}
    root_manifest = json.loads((ROOT / "assets" / "textures" / "manifest.json").read_text(encoding="utf-8"))
    for texture_id, source_role in macro_roles.items():
        if source_role in output_map:
            source = output_map[source_role]
            source_asset = MATERIALS[source_role]["asset"]
            source_url = source_manifest["assets"][source_role]["sourceUrl"]
        else:
            stone = load_rgb(CACHE / "ashlar_stone" / "diff.png")
            stone = grade(stone, 0.72, (0.94, 0.97, 1.03))
            source = resize_rgb(np.round(stone * 255).astype(np.uint8), RUNTIME_SIZE)
            source_asset = "stone_wall"
            source_url = json.loads((CACHE / "manifest.json").read_text(encoding="utf-8"))["assets"]["ashlar_stone"]["sourceUrl"]
        stem = stage / texture_id
        Image.fromarray(source, mode="RGB").save(stem.with_suffix(".png"), "PNG", optimize=True)
        Image.fromarray(source, mode="RGB").save(stem.with_suffix(".webp"), "WEBP", quality=92, method=6, exact=True)
        prior = root_manifest["textures"][texture_id]
        manifest["textures"][texture_id] = {
            **prior,
            "width": RUNTIME_SIZE,
            "height": RUNTIME_SIZE,
            "source": "polyhaven_cc0_pbr",
            "sourceAssetId": source_asset,
            "sourceUrl": source_url,
            "license": "CC0 1.0 Universal",
            "master": f"assets/textures/masters/{source_asset}-4k.webp",
        }

    # Include the already acquired stone, roofing, and timber sources as clean 4K masters.
    old_sources = json.loads((CACHE / "manifest.json").read_text(encoding="utf-8"))
    for slug, (cache_role, asset_id) in EXTRA_MASTERS.items():
        source_path = CACHE / cache_role / "diff.png"
        if not source_path.is_file():
            continue
        raw = load_rgb(source_path)
        master = resize_rgb(raw, MASTER_SIZE)
        rel = pathlib.Path("masters") / f"{asset_id}-4k.webp"
        encode_webp(master, stage / rel, 95)
        entry = old_sources["assets"][cache_role]
        manifest["masters"][asset_id] = {
            "path": f"assets/textures/{rel.as_posix()}",
            "width": MASTER_SIZE,
            "height": MASTER_SIZE,
            "sourceAssetId": asset_id,
            "sourceUrl": entry["sourceUrl"],
            "license": "CC0 1.0 Universal",
            "sourceResolution": entry["maps"]["diff"]["resolution"],
            "format": "WebP",
        }

    manifest_path = stage / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    (stage / "pbr-sources.json").write_text(json.dumps(source_manifest, indent=2) + "\n", encoding="utf-8")

    if args.apply:
        for path in stage.rglob("*"):
            if not path.is_file():
                continue
            relative = path.relative_to(stage)
            if relative.name in {"manifest.json", "pbr-sources.json"}:
                dest = ROOT / "assets" / "textures" / relative.name
            else:
                dest = ROOT / "assets" / "textures" / relative
            dest.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
                temp_path = pathlib.Path(tmp.name)
            shutil.copy2(path, temp_path)
            temp_path.replace(dest)

    print(f"Staged {len(manifest['masters'])} 4K material masters and {len(manifest['microTextures'])} 1024px micro textures at {stage}")
    print("Applied to assets/textures" if args.apply else "No project files changed; inspect staging, then rerun with --apply")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
