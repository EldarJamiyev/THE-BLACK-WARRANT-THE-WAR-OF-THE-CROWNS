"""
Wave M2 Seasonal Winter Capital Seat Generator (scripts/build-winter-seats-13.py)

Synthesizes crisp 512x512 RGBA snow-dusted winter WebP variants for ALL 13 named capital seats
from the authoritative unified 512x512 hand-inked seats in assets/sprites/seats/, preserving
crisp dark ink outlines while glazing upward-facing roofs and ridges with grounded winter frost.
Updates assets/sprites/seats/manifest.json and outputs a split dark-slate/vellum QA contact sheet
at scratch/qa/winter_seats_13_qa.png for mandatory visual inspection.
"""

import json
import os
import bpy
import numpy as np

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
SEATS_DIR = os.path.join(ROOT_DIR, 'assets', 'sprites', 'seats')
MANIFEST_PATH = os.path.join(SEATS_DIR, 'manifest.json')
QA_OUT = os.path.join(ROOT_DIR, 'scratch', 'qa', 'winter_seats_13_qa.png')
os.makedirs(os.path.dirname(QA_OUT), exist_ok=True)


def load_rgba_topdown(path):
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size[0], img.size[1]
    arr = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    bpy.data.images.remove(img)
    return np.flipud(arr.reshape((h, w, 4))).copy()


def save_rgba_topdown(arr_topdown, out_path, fmt='WEBP', quality=90):
    h, w, _ = arr_topdown.shape
    flipped = np.flipud(np.clip(arr_topdown, 0.0, 1.0)).astype(np.float32)
    img = bpy.data.images.new('tmp_winter_seat', width=w, height=h, alpha=True)
    img.pixels.foreach_set(flipped.ravel())
    scene = bpy.context.scene
    scene.render.image_settings.file_format = fmt
    scene.render.image_settings.color_mode = 'RGBA'
    if fmt == 'WEBP':
        scene.render.image_settings.quality = quality
    img.save_render(os.path.abspath(out_path))
    bpy.data.images.remove(img)


def bilinear_resize_rgba(arr, nw, nh):
    oh, ow, _ = arr.shape
    if oh == nh and ow == nw:
        return arr.copy()
    ys = np.linspace(0, oh - 1, nh)
    xs = np.linspace(0, ow - 1, nw)
    y0 = np.floor(ys).astype(np.int32)
    x0 = np.floor(xs).astype(np.int32)
    y1 = np.minimum(y0 + 1, oh - 1)
    x1 = np.minimum(x0 + 1, ow - 1)
    wy = (ys - y0)[:, None, None]
    wx = (xs - x0)[None, :, None]
    top = arr[y0][:, x0] * (1.0 - wx) + arr[y0][:, x1] * wx
    bot = arr[y1][:, x0] * (1.0 - wx) + arr[y1][:, x1] * wx
    return (top * (1.0 - wy) + bot * wy).astype(np.float32)


def apply_artisan_winter_frost(sprite_512, intensity=1.0):
    out = sprite_512.copy()
    alpha = out[:, :, 3]
    fg = alpha > 0.12
    luma = out[:, :, 0] * 0.299 + out[:, :, 1] * 0.587 + out[:, :, 2] * 0.114
    h, w, _ = out.shape
    yy = np.linspace(0.0, 1.0, h)[:, None]
    gy = np.zeros((h, w), dtype=np.float32)
    gy[1:, :] = luma[1:, :] - luma[:-1, :]

    # Subtle cool winter atmospheric shift on stonework while preserving ink outlines
    cool_mask = fg & (luma > 0.16)
    out[cool_mask, 0] = np.clip(out[cool_mask, 0] * 0.94, 0.0, 1.0)
    out[cool_mask, 1] = np.clip(out[cool_mask, 1] * 0.98, 0.0, 1.0)
    out[cool_mask, 2] = np.clip(out[cool_mask, 2] * 1.05, 0.0, 1.0)

    # Glaze upper roof planes and bright ledges with snow dust; keep dark ink (luma <= 0.24) crisp
    snow_w = np.clip((1.12 - yy) * 0.72, 0.0, 1.0) * np.clip((luma - 0.32) * 2.15, 0.0, 1.0)
    snow_w = np.where(
        fg & (luma > 0.24),
        np.clip((snow_w * 0.66 + np.clip(-gy * 1.9, 0.0, 0.26)) * intensity, 0.0, 0.76),
        0.0
    )
    snow_col = np.array([0.90, 0.94, 0.98], dtype=np.float32)
    for c in range(3):
        out[:, :, c] = out[:, :, c] * (1.0 - snow_w) + snow_col[c] * snow_w
    return out


def build_contact_sheet(sprites, order, out_path, cols=5, cell_px=200):
    rows = (len(order) + cols - 1) // cols
    sheet = np.zeros((rows * cell_px, cols * cell_px, 4), dtype=np.float32)
    for r in range(rows):
        for c in range(cols):
            y0, x0 = r * cell_px, c * cell_px
            half = cell_px // 2
            sheet[y0:y0 + cell_px, x0:x0 + half, :3] = [0.12, 0.16, 0.21]
            sheet[y0:y0 + cell_px, x0 + half:x0 + cell_px, :3] = [0.87, 0.80, 0.65]
            sheet[y0:y0 + cell_px, x0:x0 + cell_px, 3] = 1.0
            sheet[y0:y0 + 2, x0:x0 + cell_px, :3] = [0.46, 0.37, 0.21]
            sheet[y0:y0 + cell_px, x0:x0 + 2, :3] = [0.46, 0.37, 0.21]
    for idx, seat_id in enumerate(order):
        r, c = idx // cols, idx % cols
        y0, x0 = r * cell_px, c * cell_px
        spr = bilinear_resize_rgba(sprites[seat_id], cell_px, cell_px)
        sa = spr[:, :, 3:4]
        bg = sheet[y0:y0 + cell_px, x0:x0 + cell_px, :3]
        sheet[y0:y0 + cell_px, x0:x0 + cell_px, :3] = spr[:, :, :3] * sa + bg * (1.0 - sa)
    save_rgba_topdown(sheet, out_path, fmt='PNG')


def main():
    with open(MANIFEST_PATH, 'r', encoding='utf-8') as f:
        manifest = json.load(f)

    seats = manifest.get('seats', {})
    winter_seats = manifest.get('winterSeats', {})
    climate_intensity = {
        'blackthorne_keep': 1.0,
        'frostgate': 1.0,
        'rimegard': 1.0,
        'falcrest': 0.95,
        'hollow_crown_citadel': 0.95,
        'valedorn_city': 0.78,
        'aurevannis': 0.65,
        'ordu_tengir': 0.82,
        'tiravel': 0.72,
        'krakens_reach': 0.85,
        'thornhall': 0.88,
        'silvercross': 0.85,
        'lumenhold': 0.74,
    }

    rendered = {}
    created = []
    for seat_id, rec in seats.items():
        slug = rec['slug']
        winter_slug = f'{slug}-winter'
        winter_rel = f'assets/sprites/seats/{winter_slug}.webp'
        winter_abs = os.path.join(ROOT_DIR, winter_rel)

        if seat_id in winter_seats and os.path.exists(winter_abs):
            rendered[seat_id] = load_rgba_topdown(winter_abs)
            continue

        base_abs = os.path.join(ROOT_DIR, rec['sprite'])
        base_rgba = load_rgba_topdown(base_abs)
        frosted = apply_artisan_winter_frost(base_rgba, climate_intensity.get(seat_id, 0.8))
        save_rgba_topdown(frosted, winter_abs, fmt='WEBP', quality=90)
        winter_seats[seat_id] = {
            'id': seat_id,
            'slug': winter_slug,
            'sprite': winter_rel,
            'resolutionPx': 512,
            'archetype': rec['archetype']
        }
        rendered[seat_id] = frosted
        created.append(seat_id)

    manifest['version'] = '6.2.0'
    manifest['winterSeats'] = winter_seats
    with open(MANIFEST_PATH, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)

    order = list(seats.keys())
    build_contact_sheet(rendered, order, QA_OUT, cols=5, cell_px=200)
    print(f'WINTER_SEATS_13_OK created={len(created)} total={len(winter_seats)} qa={QA_OUT}')


if __name__ == '__main__':
    main()
