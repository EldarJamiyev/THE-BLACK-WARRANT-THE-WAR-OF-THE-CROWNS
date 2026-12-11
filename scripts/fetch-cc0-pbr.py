"""
Offline CC0 PBR Material Cache Downloader (Poly Haven Public API -> scratch/pbr_cache/)
Strictly offline build utility for Blender 5.3 Cycles rendering. Never used at runtime.

Downloads 1K/2K albedo/normal/roughness PBR maps for:
  - castle_brick_02 / stone_wall (ashlar masonry)
  - roof_slates_02 (slate roof tiles)
  - rock_06 / cliff_rock (alpine cliff basalt)
  - snow_02 (mountain snow & frost crust)
  - brown_mud_03 (blackfen marsh mud)
  - leaves_forest_ground (woodland floor)
  - cobblestone_floor_08 (fortress courtyard & king's road)
  - bark_brown_02 (rough timber & tree bark)
  - grass_path_2 (autumn pasture)
"""

import os
import json
import urllib.request

CACHE_DIR = os.environ.get(
    'BW_PBR_CACHE',
    r'C:\Users\eldar\.gemini\antigravity\brain\96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3\scratch\pbr_cache',
)
os.makedirs(CACHE_DIR, exist_ok=True)

POLYHAVEN_ASSETS = {
    'ashlar_stone': 'stone_wall',
    'slate_roof': 'roof_slates_02',
    'cliff_rock': 'rock_06',
    'snow_crust': 'snow_02',
    'marsh_mud': 'brown_mud_03',
    'forest_floor': 'leaves_forest_ground',
    'cobblestone': 'cobblestone_floor_08',
    'rough_timber': 'bark_brown_02',
    'meadow_grass': 'grass_path_2',
}

HEADERS = {'User-Agent': 'TheBlackWarrant-OfflineBlenderStudio/1.0'}


def fetch_json(url, timeout=20):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode('utf-8'))


def download_file(url, dest_path, timeout=45):
    if os.path.exists(dest_path) and os.path.getsize(dest_path) > 10_000:
        return True
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = resp.read()
    with open(dest_path, 'wb') as f:
        f.write(data)
    return os.path.getsize(dest_path) > 10_000


def pick_map_url(files_json, channel_candidates):
    for ch in channel_candidates:
        block = files_json.get(ch)
        if not isinstance(block, dict):
            continue
        for res in ('1k', '2k'):
            res_block = block.get(res)
            if not isinstance(res_block, dict):
                continue
            for fmt in ('jpg', 'png'):
                fmt_block = res_block.get(fmt)
                if isinstance(fmt_block, dict) and fmt_block.get('url'):
                    return fmt_block['url'], fmt
    return None, None


def main():
    manifest = {}
    for role, asset_id in POLYHAVEN_ASSETS.items():
        role_dir = os.path.join(CACHE_DIR, role)
        os.makedirs(role_dir, exist_ok=True)
        entry = {'asset_id': asset_id, 'maps': {}}
        try:
            files = fetch_json(f'https://api.polyhaven.com/files/{asset_id}')
            for map_key, candidates in (
                ('diff', ['Diffuse', 'diff', 'col', 'albedo']),
                ('nor_gl', ['nor_gl', 'Normal', 'nor_dx']),
                ('rough', ['Rough', 'rough', 'roughness']),
            ):
                url, ext = pick_map_url(files, candidates)
                if not url:
                    continue
                dst = os.path.join(role_dir, f'{map_key}.{ext}')
                if download_file(url, dst):
                    entry['maps'][map_key] = dst
            print(f'PBR {role} ({asset_id}): {list(entry["maps"].keys())}')
        except Exception as exc:
            print(f'WARN PBR {role} ({asset_id}): {exc}')
        manifest[role] = entry

    with open(os.path.join(CACHE_DIR, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)
    print(f'Cached Poly Haven CC0 manifest at {os.path.join(CACHE_DIR, "manifest.json")}')


if __name__ == '__main__':
    main()
