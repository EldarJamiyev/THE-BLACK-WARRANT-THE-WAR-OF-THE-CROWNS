"""Fetch verified Poly Haven CC0 PBR materials into a portable local cache."""

from __future__ import annotations

import json
import os
import pathlib
import argparse
import tempfile
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE_DIR = pathlib.Path(os.environ.get("BW_PBR_CACHE", ROOT / "scratch" / "pbr-cache"))
BASE = "https://api.polyhaven.com"
USER_AGENT = "TheBlackWarrant-LocalBlenderStudio/2.0 (CC0 material acquisition)"
RESOLUTIONS = ("8k", "4k", "2k", "1k")
TEXTURE_RESOLUTIONS = ("4k", "2k", "1k")
ASSETS = {
    "ashlar_stone": "stone_wall",
    "slate_roof": "roof_slates_02",
    "cliff_rock": "rock_06",
    "rough_timber": "bark_brown_02",
    "cobblestone": "cobblestone_floor_08",
}
TWO_D_ASSETS = {
    "alpine_rock": "rock_06",
    "meadow_grass": "aerial_grass_rock",
    "forest_floor": "forrest_ground_01",
    "marsh_mud": "aerial_mud_1",
    "steppe_sand": "sand_01",
    "alpine_snow": "snow_02",
    "imperial_cobble": "cobblestone_floor_08",
}
CHANNELS = {
    "diff": ("Diffuse", "diffuse", "Color", "color", "col", "albedo"),
    "nor_gl": ("nor_gl", "NormalGL", "normal_gl", "Normal", "normal"),
    "rough": ("Rough", "rough", "roughness"),
    "ao": ("AO", "ao", "AmbientOcclusion", "ambient_occlusion"),
    "metal": ("Metal", "metal", "Metallic", "metallic"),
    "arm": ("ARM", "arm", "ORM", "orm"),
    "disp": ("Disp", "disp", "Displacement", "displacement", "Height", "height"),
}
FORMAT_ORDER = ("png", "jpg", "exr")


def request(url: str, timeout: int = 45) -> bytes:
    if not url.startswith("https://"):
        raise ValueError(f"Refusing non-HTTPS asset URL: {url}")
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as response:
        if response.status != 200:
            raise RuntimeError(f"HTTP {response.status} from {url}")
        return response.read()


def image_is_readable(data: bytes, ext: str) -> bool:
    signatures = {
        "png": data.startswith(b"\x89PNG\r\n\x1a\n"),
        "jpg": data.startswith(b"\xff\xd8\xff"),
        "exr": data.startswith(b"\x76\x2f\x31\x01"),
    }
    if not signatures.get(ext, False):
        return False
    try:
        from PIL import Image
        import io

        with Image.open(io.BytesIO(data)) as image:
            image.verify()
        return True
    except ImportError:
        # Blender performs a full image decode before baking. Here verify format headers
        # and the advertised resolution so truncated/HTML error responses are rejected.
        if ext == "png" and len(data) >= 24:
            return int.from_bytes(data[16:20], "big") > 0 and int.from_bytes(data[20:24], "big") > 0
        return len(data) > 4096
    except Exception:
        return False


def select_file(files: dict, candidates: tuple[str, ...], resolutions=RESOLUTIONS):
    for channel in candidates:
        block = files.get(channel)
        if not isinstance(block, dict):
            continue
        for resolution in resolutions:
            levels = block.get(resolution)
            if not isinstance(levels, dict):
                continue
            for fmt in FORMAT_ORDER:
                entry = levels.get(fmt)
                if isinstance(entry, dict) and entry.get("url"):
                    return resolution, fmt, entry
    return None


def atomic_write(path: pathlib.Path, data: bytes):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        tmp.write(data)
        tmp_path = pathlib.Path(tmp.name)
    tmp_path.replace(path)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--profile",
        choices=("3d", "2d"),
        default="3d",
        help="3d: full 8K PBR sets; 2d: 4K-first diffuse/normal sources for Canvas2D sprites and textures.",
    )
    args = parser.parse_args()
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {"schemaVersion": 1, "provider": "Poly Haven", "license": "CC0", "assets": {}}
    failures = []
    two_d = args.profile == "2d"
    assets = TWO_D_ASSETS if two_d else ASSETS
    channels = {key: CHANNELS[key] for key in ("diff", "nor_gl")} if two_d else CHANNELS
    resolutions = TEXTURE_RESOLUTIONS if two_d else RESOLUTIONS
    for role, asset_id in assets.items():
        entry = {"assetId": asset_id, "license": "CC0", "sourceUrl": f"https://polyhaven.com/a/{asset_id}", "maps": {}}
        try:
            files = json.loads(request(f"{BASE}/files/{asset_id}").decode("utf-8"))
            for map_name, candidates in channels.items():
                selected = select_file(files, candidates, resolutions)
                if not selected:
                    continue
                resolution, ext, metadata = selected
                data = request(metadata["url"])
                if len(data) < 4096 or not image_is_readable(data, ext):
                    raise ValueError(f"Unreadable or undersized {map_name} map for {asset_id}")
                rel = (pathlib.Path("textures-2d") / role if two_d else pathlib.Path(role)) / f"{map_name}.{ext}"
                atomic_write(CACHE_DIR / rel, data)
                entry["maps"][map_name] = {
                    "path": rel.as_posix(),
                    "url": metadata["url"],
                    "resolution": resolution,
                    "format": ext,
                    "bytes": len(data),
                    "imageValidated": True,
                }
            required_maps = {"diff", "nor_gl"} if two_d else {"diff", "nor_gl", "rough"}
            if not required_maps.issubset(entry["maps"]):
                raise RuntimeError("Required diffuse, normal GL, and roughness maps were not all available")
            print(f"{role} ({asset_id}): {len(entry['maps'])} maps at {sorted({m['resolution'] for m in entry['maps'].values()})}")
        except (urllib.error.URLError, TimeoutError, ValueError, RuntimeError, json.JSONDecodeError) as exc:
            failures.append(f"{asset_id}: {exc}")
            entry["error"] = str(exc)
            print(f"FAILED {asset_id}: {exc}")
        manifest["assets"][role] = entry

    manifest_path = CACHE_DIR / ("textures-2d-manifest.json" if two_d else "manifest.json")
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    public_manifest = {
        "schemaVersion": 1,
        "provider": "Poly Haven",
        "license": "CC0 1.0 Universal",
        "assets": {},
    }
    for role, entry in manifest["assets"].items():
        public_manifest["assets"][role] = {
            "assetId": entry["assetId"],
            "sourceUrl": entry["sourceUrl"],
            "license": entry["license"],
            "maps": entry["maps"],
            **({"error": entry["error"]} if entry.get("error") else {}),
        }
    public_path = ROOT / "assets" / ("textures" if two_d else "models_3d") / ("pbr-sources.json" if two_d else "material-sources.json")
    public_path.parent.mkdir(parents=True, exist_ok=True)
    public_path.write_text(json.dumps(public_manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Poly Haven manifest: {manifest_path}")
    print(f"Repository provenance manifest: {public_path}")
    if failures:
        print(f"{len(failures)} required material acquisition(s) failed.")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
