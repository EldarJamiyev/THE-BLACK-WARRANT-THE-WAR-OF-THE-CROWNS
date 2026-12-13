"""
Phase 4.5 Offline Portrait Thumbnail Baker (Blender 5.3 native WEBP, zero external deps).
Bakes derived 160x160 WEBP thumbnails for all canonical character portraits that do not yet
have a legacy WebP thumb in assets/art/thumbs/, writing them into assets/art/thumbs-extended/
and updating assets/art/extended-manifest.json (leaving all 238 original JPGs & assets/art/manifest.json 100% untouched).
"""

import os
import json
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
CHARS_DIR = os.path.join(ROOT_DIR, 'assets', 'art', 'characters')
LEGACY_THUMBS_DIR = os.path.join(ROOT_DIR, 'assets', 'art', 'thumbs')
EXT_THUMBS_DIR = os.path.join(ROOT_DIR, 'assets', 'art', 'thumbs-extended')
EXT_MANIFEST_PATH = os.path.join(ROOT_DIR, 'assets', 'art', 'extended-manifest.json')
os.makedirs(EXT_THUMBS_DIR, exist_ok=True)


def slugify_thumb(filename):
    base = os.path.splitext(filename)[0].lower()
    out = []
    for ch in base:
        if ('a' <= ch <= 'z') or ('0' <= ch <= '9'):
            out.append(ch)
        else:
            if not out or out[-1] != '-':
                out.append('-')
    return ''.join(out).strip('-')


def main():
    scene = bpy.context.scene
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.quality = 82
    scene.render.image_settings.color_mode = 'RGB'

    char_files = sorted(f for f in os.listdir(CHARS_DIR) if f.lower().endswith(('.jpg', '.jpeg')))
    legacy_thumbs = set(os.listdir(LEGACY_THUMBS_DIR)) if os.path.isdir(LEGACY_THUMBS_DIR) else set()

    extended_map = {}
    baked = 0
    legacy_covered = 0

    for fname in char_files:
        base_no_ext = os.path.splitext(fname)[0]
        legacy_candidate = f'{base_no_ext}.webp'
        if legacy_candidate in legacy_thumbs:
            legacy_covered += 1
            continue

        slug = slugify_thumb(fname)
        out_name = f'{slug}.webp'
        out_abs = os.path.join(EXT_THUMBS_DIR, out_name)
        src_abs = os.path.join(CHARS_DIR, fname)

        img = bpy.data.images.load(src_abs, check_existing=False)
        img.scale(160, 160)
        img.save_render(out_abs, scene=scene)
        bpy.data.images.remove(img)

        extended_map[f'assets/art/characters/{fname}'] = f'assets/art/thumbs-extended/{out_name}'
        baked += 1

    with open(EXT_MANIFEST_PATH, 'r', encoding='utf-8') as f:
        manifest = json.load(f)

    manifest['version'] = '4.5.0'
    manifest['portraitThumbCoverage'] = {
        'totalCanonicalCharacterPortraits': len(char_files),
        'legacyWebpThumbs': legacy_covered,
        'extendedWebpThumbs': len(extended_map),
        'totalWebpThumbsCovered': legacy_covered + len(extended_map),
        'extendedThumbMap': extended_map
    }
    manifest['winterSeatMiniaturesCount'] = 5

    with open(EXT_MANIFEST_PATH, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)

    print(f'Baked {baked} extended 160x160 WebP portrait thumbs ({legacy_covered} legacy + {len(extended_map)} extended = {legacy_covered + len(extended_map)}/{len(char_files)} total).')


if __name__ == '__main__':
    main()
