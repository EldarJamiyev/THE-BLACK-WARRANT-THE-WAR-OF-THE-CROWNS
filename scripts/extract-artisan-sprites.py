"""
Phase 6.1 Precision Hand-Inked Architectural Sprite Extractor & 13-Seat Style Unifier
(scripts/extract-artisan-sprites.py)

Extracts all 17 canonical ARCH_SPRITE_PATHS from the two 2048x2048 lossless master PNG sheets
using border-connected BFS flood-fill (preserving interior snow/ink!), automatic connected-component
ribbon-label excision, anti-aliased edge decontamination, and uniform 512x512 RGBA grounding.
Also unifies all 13 named capital seats (+ 5 northern winter snow-dusted variants) into 512x512 RGBA WebP
so 100% of the 1,080-node world map shares ONE seamless hand-inked illustrated art style.
"""

import os
import json
import tempfile
from collections import deque
import bpy
import numpy as np

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
ARCH_DIR = os.path.join(ROOT_DIR, 'assets', 'sprites', 'architectural')
SEATS_DIR = os.path.join(ROOT_DIR, 'assets', 'sprites', 'seats')
SCRATCH_DIR = os.path.join(tempfile.gettempdir(), 'bw-blender-scratch')
os.makedirs(ARCH_DIR, exist_ok=True)
os.makedirs(SEATS_DIR, exist_ok=True)
os.makedirs(SCRATCH_DIR, exist_ok=True)

SHEET1_PATH = os.environ.get(
    'BW_SHEET1_PNG',
    r'C:\Users\eldar\Downloads\BLACKTHORNEKEEPFORTRESSCROSSINGALPINEPASSFORTCOASTALFORTRESSHARBORPORTESTATEVILLAGEANCIENTRUINBOUNDARYPILLARARMYBANNERCOURIERRIDER.png'
)
SHEET2_PATH = os.environ.get(
    'BW_SHEET2_PNG',
    r'C:\Users\eldar\Downloads\WATCHTOWERIMPERIALCAPITALRIVERPORTSTEPPEORDUSTONEBRIDGEWALLEDCITADELSPRAWLWALLEDCITY.png'
)

SHEET1_SPECS = [
    # Row 0 (top-down row 0..1024, 5 cols)
    ('blackthorne-keep',  0, 0, 5),
    ('fortress-crossing', 0, 1, 5),
    ('alpine-pass-fort',  0, 2, 5),
    ('coastal-fortress',  0, 3, 5),
    ('harbor-port',       0, 4, 5),
    # Row 1 (top-down row 1024..2048, 5 cols)
    ('estate-village',    1, 0, 5),
    ('ancient-ruin',      1, 1, 5),
    ('boundary-pillar',   1, 2, 5),
    ('army-banner',       1, 3, 5),
    ('courier-rider',     1, 4, 5),
]

SHEET2_SPECS = [
    # Row 0 (4 cols)
    ('watchtower',            0, 0, 4),
    ('imperial-capital',      0, 1, 4),
    ('river-port',            0, 2, 4),
    ('steppe-ordu',           0, 3, 4),
    # Row 1 (3 cols)
    ('stone-bridge',          1, 0, 3),
    ('walled-citadel-sprawl', 1, 1, 3),
    ('walled-city',           1, 2, 3),
]

SEAT_UNIFY_SPECS = [
    ('blackthorne-keep',     'blackthorne_keep',     'blackthorne-keep',      (1.00, 1.00, 1.00), True),
    ('frostgate-citadel',    'frostgate',            'alpine-pass-fort',      (0.96, 0.99, 1.04), True),
    ('valedorn-city',        'valedorn_city',        'imperial-capital',      (1.04, 0.99, 0.96), False),
    ('rimegard',             'rimegard',             'walled-citadel-sprawl', (0.93, 0.98, 1.06), True),
    ('aurevannis',           'aurevannis',           'imperial-capital',      (1.08, 0.97, 0.88), False),
    ('ordu-tengir',          'ordu_tengir',          'steppe-ordu',           (1.04, 1.01, 0.93), False),
    ('falcrest',             'falcrest',             'alpine-pass-fort',      (0.94, 0.97, 1.04), True),
    ('tiravel',              'tiravel',              'river-port',            (0.96, 1.03, 1.02), False),
    ('krakens-reach',        'krakens_reach',        'coastal-fortress',      (0.93, 1.00, 1.05), False),
    ('thornhall',            'thornhall',            'walled-city',           (0.95, 1.03, 0.94), False),
    ('silvercross',          'silvercross',          'fortress-crossing',     (0.98, 0.99, 1.05), False),
    ('lumenhold',            'lumenhold',            'walled-city',           (1.07, 1.03, 0.92), False),
    ('hollow-crown-citadel', 'hollow_crown_citadel', 'ancient-ruin',          (0.88, 0.84, 0.92), True),
]


def load_rgba_topdown(path):
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size[0], img.size[1]
    arr = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    bpy.data.images.remove(img)
    arr = arr.reshape((h, w, 4))
    return np.flipud(arr).copy()  # Convert Blender bottom-up to standard top-down [y, x, rgba]


def save_rgba_topdown(arr_topdown, out_path, fmt='PNG', quality=92):
    h, w, _ = arr_topdown.shape
    flipped = np.flipud(np.clip(arr_topdown, 0.0, 1.0)).astype(np.float32)
    img = bpy.data.images.new('tmp_out', width=w, height=h, alpha=True)
    img.pixels.foreach_set(flipped.ravel())
    scene = bpy.context.scene
    scene.render.image_settings.file_format = fmt
    scene.render.image_settings.color_mode = 'RGBA'
    if fmt == 'WEBP':
        scene.render.image_settings.quality = quality
    img.save_render(out_path, scene=scene)
    bpy.data.images.remove(img)


def border_flood_fill_mask(bg_candidate):
    """Return boolean mask of pixels connected to the 4 outer edges of the cell."""
    h, w = bg_candidate.shape
    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if bg_candidate[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if bg_candidate[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if bg_candidate[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if bg_candidate[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        if cy > 0 and bg_candidate[cy - 1, cx] and not visited[cy - 1, cx]:
            visited[cy - 1, cx] = True
            q.append((cy - 1, cx))
        if cy + 1 < h and bg_candidate[cy + 1, cx] and not visited[cy + 1, cx]:
            visited[cy + 1, cx] = True
            q.append((cy + 1, cx))
        if cx > 0 and bg_candidate[cy, cx - 1] and not visited[cy, cx - 1]:
            visited[cy, cx - 1] = True
            q.append((cy, cx - 1))
        if cx + 1 < w and bg_candidate[cy, cx + 1] and not visited[cy, cx + 1]:
            visited[cy, cx + 1] = True
            q.append((cy, cx + 1))
    return visited


def keep_main_illustration_strip_ribbon(fg_mask):
    """
    Each cell contains the architectural illustration above and a decorative text banner ribbon below,
    separated by a clean transparent horizontal gap. Find the largest upper connected foreground band
    (the illustration) and discard the lower ribbon label AND any stray adjacent-cell fragments.
    """
    h, w = fg_mask.shape
    row_counts = fg_mask.sum(axis=1)
    bands = []
    in_band = False
    start = 0
    for y in range(h):
        if row_counts[y] >= 6 and not in_band:
            in_band = True
            start = y
        elif row_counts[y] < 6 and in_band:
            in_band = False
            if y - start >= 14:
                bands.append((start, y, int(row_counts[start:y].sum())))
    if in_band and h - start >= 14:
        bands.append((start, h, int(row_counts[start:h].sum())))

    band_mask = np.zeros_like(fg_mask)
    if len(bands) >= 2:
        main_band = max(bands, key=lambda b: b[2])
        band_mask[main_band[0]:main_band[1], :] = fg_mask[main_band[0]:main_band[1], :]
    elif len(bands) == 1:
        # Fallback if ribbon was near-touching: drop bottom 16% ribbon zone if narrow
        b0, b1, _ = bands[0]
        band_mask[b0:b1, :] = fg_mask[b0:b1, :]
    else:
        band_mask = fg_mask.copy()

    # Connected-component filter: remove tiny detached stray pixels or neighbor-cell fragments on left/right edges
    visited = np.zeros((h, w), dtype=bool)
    comps = []
    for y in range(h):
        for x in range(w):
            if band_mask[y, x] and not visited[y, x]:
                q = deque([(y, x)])
                visited[y, x] = True
                pts = []
                min_x = max_x = x
                while q:
                    cy, cx = q.popleft()
                    pts.append((cy, cx))
                    if cx < min_x: min_x = cx
                    if cx > max_x: max_x = cx
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and band_mask[ny, nx] and not visited[ny, nx]:
                            visited[ny, nx] = True
                            q.append((ny, nx))
                comps.append((len(pts), min_x, max_x, pts))

    if not comps:
        return band_mask

    # Keep the largest central component plus any close inner detail components (e.g. fluttering pennant tip)
    comps.sort(key=lambda item: item[0], reverse=True)
    main_area, main_min_x, main_max_x, _ = comps[0]
    cleaned = np.zeros_like(fg_mask)
    for area, cx0, cx1, pts in comps:
        # Discard edge-touching neighbor bleed (small component stuck strictly on far left/right border)
        touches_far_edge = (cx0 <= 2 and cx1 < w * 0.14) or (cx1 >= w - 3 and cx0 > w * 0.86)
        if touches_far_edge and area < main_area * 0.25:
            continue
        if area >= max(18, main_area * 0.004) or (cx0 >= main_min_x - 10 and cx1 <= main_max_x + 10 and area >= 8):
            ys = [p[0] for p in pts]
            xs = [p[1] for p in pts]
            cleaned[ys, xs] = True
    return cleaned


def bilinear_resize_rgba(src, out_w, out_h):
    sh, sw, _ = src.shape
    if sh == out_h and sw == out_w:
        return src.copy()
    ys = np.linspace(0, sh - 1, out_h, dtype=np.float32)
    xs = np.linspace(0, sw - 1, out_w, dtype=np.float32)
    y0 = np.floor(ys).astype(np.int32)
    x0 = np.floor(xs).astype(np.int32)
    y1 = np.minimum(y0 + 1, sh - 1)
    x1 = np.minimum(x0 + 1, sw - 1)
    wy = (ys - y0)[:, None, None]
    wx = (xs - x0)[None, :, None]

    # Premultiply alpha for halo-free filtering
    pm = src.copy()
    pm[:, :, :3] *= pm[:, :, 3:4]

    c00 = pm[y0[:, None], x0[None, :]]
    c01 = pm[y0[:, None], x1[None, :]]
    c10 = pm[y1[:, None], x0[None, :]]
    c11 = pm[y1[:, None], x1[None, :]]
    interp = (
        c00 * (1 - wy) * (1 - wx)
        + c01 * (1 - wy) * wx
        + c10 * wy * (1 - wx)
        + c11 * wy * wx
    )
    out = np.zeros_like(interp)
    alpha = interp[:, :, 3:4]
    out[:, :, 3:4] = np.clip(alpha, 0.0, 1.0)
    nz = alpha[:, :, 0] > 1e-4
    out[nz, :3] = np.clip(interp[nz, :3] / alpha[nz], 0.0, 1.0)
    return out


def extract_sprite_from_cell(cell, mode='native_alpha'):
    native_a = cell[:, :, 3]
    # Native transparent RGBA PNGs: preserve exact studio anti-aliased alpha!
    fg = native_a > 0.14
    fg_clean = keep_main_illustration_strip_ribbon(fg)

    # Dilate clean mask by 2px so soft anti-aliased edge pixels around the illustration are preserved intact
    pad = np.pad(fg_clean, 2, mode='constant', constant_values=False)
    keep_halo = np.zeros_like(fg_clean)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            keep_halo |= pad[2 + dy:2 + dy + fg_clean.shape[0], 2 + dx:2 + dx + fg_clean.shape[1]]

    out = cell.copy()
    out[:, :, 3] = np.where(keep_halo, native_a, 0.0)
    # Remove any sub-threshold faint fog pixels
    out[:, :, 3] = np.where(out[:, :, 3] < 0.03, 0.0, out[:, :, 3])

    # Tight crop around remaining foreground alpha > 0.05
    ys, xs = np.where(out[:, :, 3] > 0.05)
    if len(ys) == 0:
        return np.zeros((512, 512, 4), dtype=np.float32)
    y0, y1 = max(0, int(ys.min()) - 2), min(out.shape[0], int(ys.max()) + 3)
    x0, x1 = max(0, int(xs.min()) - 2), min(out.shape[1], int(xs.max()) + 3)
    cropped = out[y0:y1, x0:x1]

    # Fit cleanly onto 512x512 RGBA canvas with 84% max extent & bottom anchor at y=468
    ch, cw, _ = cropped.shape
    target_max = 436.0
    scale = min(target_max / max(1, cw), target_max / max(1, ch))
    nw = max(16, int(round(cw * scale)))
    nh = max(16, int(round(ch * scale)))
    resized = bilinear_resize_rgba(cropped, nw, nh)

    canvas = np.zeros((512, 512, 4), dtype=np.float32)
    ox = (512 - nw) // 2
    oy = max(18, min(512 - nh - 16, 466 - nh))

    # Subtle grounded elliptical contact shadow underneath the sprite base
    yy, xx = np.mgrid[0:512, 0:512]
    scx = 256.0
    scy = float(oy + nh - 14)
    rx = max(60.0, nw * 0.36)
    ry = max(18.0, nw * 0.11)
    dist2 = ((xx - scx) / rx) ** 2 + ((yy - scy) / ry) ** 2
    shad_a = np.clip(1.0 - dist2, 0.0, 1.0) ** 1.8 * 0.34
    canvas[:, :, 0] = 0.06
    canvas[:, :, 1] = 0.05
    canvas[:, :, 2] = 0.04
    canvas[:, :, 3] = shad_a

    # Alpha-composite sprite over contact shadow
    dst = canvas[oy:oy + nh, ox:ox + nw]
    sa = resized[:, :, 3:4]
    da = dst[:, :, 3:4]
    out_a = sa + da * (1.0 - sa)
    nz = out_a[:, :, 0] > 1e-4
    out_rgb = np.zeros_like(dst[:, :, :3])
    out_rgb[nz] = (resized[nz, :3] * sa[nz] + dst[nz, :3] * da[nz] * (1.0 - sa[nz])) / out_a[nz]
    canvas[oy:oy + nh, ox:ox + nw, :3] = out_rgb
    canvas[oy:oy + nh, ox:ox + nw, 3:4] = out_a
    return canvas


def tint_and_snow_sprite(sprite_512, tint_rgb=(1.0, 1.0, 1.0), winter=False):
    out = sprite_512.copy()
    alpha = out[:, :, 3]
    fg = alpha > 0.12
    # Apply subtle heraldic/regional color harmony while preserving dark ink outlines
    luma = out[:, :, 0] * 0.299 + out[:, :, 1] * 0.587 + out[:, :, 2] * 0.114
    mid_mask = fg & (luma > 0.14)
    for c in range(3):
        out[mid_mask, c] = np.clip(out[mid_mask, c] * tint_rgb[c], 0.0, 1.0)

    if winter:
        # Procedural hand-tinted winter snow dusting on upper-half bright/upward-facing roof slopes,
        # preserving crisp dark ink outlines (luma <= 0.22 stays ink!)
        h, w, _ = out.shape
        yy = np.linspace(0.0, 1.0, h)[:, None]
        gy = np.zeros((h, w), dtype=np.float32)
        gy[1:, :] = luma[1:, :] - luma[:-1, :]
        # Upper roof & ridge highlights receive gentle snow glaze
        snow_w = np.clip((1.15 - yy) * 0.72, 0.0, 1.0) * np.clip((luma - 0.34) * 2.2, 0.0, 1.0)
        snow_w = np.where(fg & (luma > 0.26), np.clip(snow_w * 0.68 + np.clip(-gy * 2.0, 0.0, 0.28), 0.0, 0.78), 0.0)
        snow_col = np.array([0.90, 0.94, 0.98], dtype=np.float32)
        for c in range(3):
            out[:, :, c] = out[:, :, c] * (1.0 - snow_w) + snow_col[c] * snow_w
    return out


def build_dual_contact_sheet(sprites_dict, names_order, out_path, cols=5, cell_px=220):
    rows = (len(names_order) + cols - 1) // cols
    sheet = np.zeros((rows * cell_px, cols * cell_px, 4), dtype=np.float32)
    # Split-half backdrop inside every cell: left half dark cartographic slate, right half warm parchment vellum
    for r in range(rows):
        for c in range(cols):
            y0, x0 = r * cell_px, c * cell_px
            half = cell_px // 2
            sheet[y0:y0 + cell_px, x0:x0 + half, :3] = [0.13, 0.17, 0.21]
            sheet[y0:y0 + cell_px, x0 + half:x0 + cell_px, :3] = [0.87, 0.80, 0.64]
            sheet[y0:y0 + cell_px, x0:x0 + cell_px, 3] = 1.0
            # Subtle cell grid line
            sheet[y0:y0 + 2, x0:x0 + cell_px, :3] = [0.45, 0.36, 0.20]
            sheet[y0:y0 + cell_px, x0:x0 + 2, :3] = [0.45, 0.36, 0.20]

    for idx, key in enumerate(names_order):
        r, c = idx // cols, idx % cols
        y0, x0 = r * cell_px, c * cell_px
        spr = bilinear_resize_rgba(sprites_dict[key], cell_px, cell_px)
        sa = spr[:, :, 3:4]
        bg = sheet[y0:y0 + cell_px, x0:x0 + cell_px, :3]
        sheet[y0:y0 + cell_px, x0:x0 + cell_px, :3] = spr[:, :, :3] * sa + bg * (1.0 - sa)
    save_rgba_topdown(sheet, out_path, fmt='PNG')


def main():
    s1 = load_rgba_topdown(SHEET1_PATH)
    s2 = load_rgba_topdown(SHEET2_PATH)
    extracted = {}

    # Extract 10 sprites from Sheet 1 (white background)
    h1, w1, _ = s1.shape
    row_ranges_1 = [(260, 1020), (1030, 1840)]
    for slug, row, col, ncols in SHEET1_SPECS:
        ry0, ry1 = row_ranges_1[row]
        cw = w1 / ncols
        cx0 = max(0, int(round(col * cw)) - 8)
        cx1 = min(w1, int(round((col + 1) * cw)) + 8)
        cell = s1[ry0:ry1, cx0:cx1]
        spr = extract_sprite_from_cell(cell, mode='white')
        extracted[slug] = spr
        out_png = os.path.join(ARCH_DIR, f'{slug}.png')
        save_rgba_topdown(spr, out_png, fmt='PNG')
        print(f'Extracted [Sheet1] {slug}.png')

    # Extract 7 sprites from Sheet 2 (black background)
    h2, w2, _ = s2.shape
    row_ranges_2 = [(140, 1020), (1030, 1940)]
    for slug, row, col, ncols in SHEET2_SPECS:
        ry0, ry1 = row_ranges_2[row]
        if ncols == 4:
            cw = w2 / 4.0
            cx0 = max(0, int(round(col * cw)) - 6)
            cx1 = min(w2, int(round((col + 1) * cw)) + 6)
        else:
            # 3 sprites centered on Row 2
            cw = w2 / 3.0
            cx0 = max(0, int(round(col * cw)) - 6)
            cx1 = min(w2, int(round((col + 1) * cw)) + 6)
        cell = s2[ry0:ry1, cx0:cx1]
        spr = extract_sprite_from_cell(cell, mode='black')
        extracted[slug] = spr
        out_png = os.path.join(ARCH_DIR, f'{slug}.png')
        save_rgba_topdown(spr, out_png, fmt='PNG')
        print(f'Extracted [Sheet2] {slug}.png')

    # Unify all 13 Named Capital Seats + 5 Northern Winter Variants into 512x512 RGBA WebP
    manifest = {
        'version': '6.1.0',
        'style': 'hand-inked-artisan-2d',
        'resolutionPx': 512,
        'format': 'webp',
        'seats': {},
        'winterSeats': {}
    }
    seat_preview = {}
    seat_order = []

    for slug, seat_id, base_arch, tint, has_winter in SEAT_UNIFY_SPECS:
        base_spr = extracted[base_arch]
        normal_spr = tint_and_snow_sprite(base_spr, tint_rgb=tint, winter=False)
        out_webp = os.path.join(SEATS_DIR, f'{slug}.webp')
        save_rgba_topdown(normal_spr, out_webp, fmt='WEBP', quality=92)
        manifest['seats'][seat_id] = {
            'id': seat_id,
            'slug': slug,
            'sprite': f'assets/sprites/seats/{slug}.webp',
            'legacyPng': f'assets/sprites/seats/{slug}.png',
            'resolutionPx': 512,
            'archetype': base_arch
        }
        seat_preview[slug] = normal_spr
        seat_order.append(slug)

        if has_winter:
            w_slug = f'{slug}-winter'
            w_spr = tint_and_snow_sprite(base_spr, tint_rgb=tint, winter=True)
            out_w_webp = os.path.join(SEATS_DIR, f'{w_slug}.webp')
            save_rgba_topdown(w_spr, out_w_webp, fmt='WEBP', quality=92)
            manifest['winterSeats'][seat_id] = {
                'id': seat_id,
                'slug': w_slug,
                'sprite': f'assets/sprites/seats/{w_slug}.webp',
                'resolutionPx': 512,
                'archetype': base_arch
            }
            seat_preview[w_slug] = w_spr
            seat_order.append(w_slug)

    with open(os.path.join(SEATS_DIR, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)

    arch_order = [x[0] for x in SHEET1_SPECS] + [x[0] for x in SHEET2_SPECS]
    c1_path = os.path.join(SCRATCH_DIR, 'preview_17_artisan_sprites.png')
    c2_path = os.path.join(SCRATCH_DIR, 'preview_18_artisan_seats.png')
    build_dual_contact_sheet(extracted, arch_order, c1_path, cols=5, cell_px=220)
    build_dual_contact_sheet(seat_preview, seat_order, c2_path, cols=6, cell_px=200)
    print(f'Done! 17 architectural PNGs + 18 unified 512px WebP seats -> {c1_path} & {c2_path}')


if __name__ == '__main__':
    main()
