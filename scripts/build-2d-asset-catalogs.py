#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["Pillow>=10,<14"]
# ///
"""Build deterministic, validated catalogs for the shipped 2D art assets."""

from __future__ import annotations

import hashlib
import json
import pathlib

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[1]


def inventory(folder: pathlib.Path, prefix: str) -> list[dict]:
    result = []
    for path in sorted(p for p in folder.rglob("*") if p.is_file() and p.name != "manifest.json"):
        rel = path.relative_to(ROOT).as_posix()
        record = {"path": rel, "bytes": path.stat().st_size, "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}
        if path.suffix.lower() in {".png", ".webp", ".jpg", ".jpeg"}:
            with Image.open(path) as image:
                image.verify()
            with Image.open(path) as image:
                record.update({"width": image.width, "height": image.height, "format": image.format, "alpha": "A" in image.getbands()})
        elif path.suffix.lower() == ".svg":
            text = path.read_text(encoding="utf-8")
            if "<svg" not in text or "</svg>" not in text:
                raise ValueError(f"Invalid SVG: {rel}")
            record["format"] = "SVG"
        else:
            continue
        result.append(record)
    return result


def main() -> None:
    sprite_root = ROOT / "assets" / "sprites"
    sprites = inventory(sprite_root, "assets/sprites")
    root_entries = {}
    root_images = {}
    collections = {}
    for record in sprites:
        path = pathlib.PurePosixPath(record["path"])
        parts = path.parts[2:]
        if len(parts) == 1:
            if path.suffix == ".svg":
                root_entries[path.stem] = {"id": path.stem, "svg": record["path"], "sha256": record["sha256"]}
            elif path.name == "black-banner-wax-seal.png":
                root_images[path.stem] = {"id": path.stem, "image": record["path"], "sha256": record["sha256"]}
        else:
            group = parts[0]
            collections.setdefault(group, []).append(record)
    sprite_manifest = {
        "version": "4.0.0",
        "catalogGenerator": "scripts/build-2d-asset-catalogs.py",
        "sprites": dict(sorted(root_entries.items())),
        "images": dict(sorted(root_images.items())),
        "collections": {
            group: {
                "path": f"assets/sprites/{group}/",
                "manifest": f"assets/sprites/{group}/manifest.json" if (sprite_root / group / "manifest.json").is_file() else None,
                "assetCount": len(records),
                "assets": records,
            }
            for group, records in sorted(collections.items())
        },
    }
    (sprite_root / "manifest.json").write_text(json.dumps(sprite_manifest, indent=2) + "\n", encoding="utf-8")

    plate_root = ROOT / "assets" / "map-plates"
    plates = inventory(plate_root, "assets/map-plates")
    overview, hd = [], []
    for record in plates:
        (hd if record["path"].startswith("assets/map-plates/hd/") else overview).append(record)
    map_manifest = {
        "version": "1.0.0",
        "generator": "scripts/blender-bake-hd-world.py",
        "tileFormat": "WebP",
        "overview": {"grid": "2 rows × 4 columns", "tileCount": len(overview), "tiles": overview},
        "hd": {"grid": "4 rows × 8 columns", "tileCount": len(hd), "tiles": hd},
        "rebuildInputs": "Local DEM and mask inputs are external to the tracked runtime assets.",
    }
    (plate_root / "manifest.json").write_text(json.dumps(map_manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Catalogued {len(root_entries)} root sprites across {len(collections)} collections; {len(overview)} overview and {len(hd)} HD map plates.")


if __name__ == "__main__":
    main()
