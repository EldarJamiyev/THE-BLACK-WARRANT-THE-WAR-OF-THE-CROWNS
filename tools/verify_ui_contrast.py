"""
tools/verify_ui_contrast.py — Zero-Dependency Pure-Python Pixel-Level WCAG 2.1 UI Contrast Auditor.

Decodes actual rendered RGBA/RGB PNG screenshots (no Pillow/OpenCV required!), locates antique-gold / brass
button rectangles (or explicit --region x,y,w,h boxes), separates background pixels from interior text pixels,
and computes exact WCAG 2.1 luminance contrast ratio:
    ratio = (L_bright + 0.05) / (L_dark + 0.05)
Requires >= 4.5:1 (WCAG AA normal text) on every inspected button.

Usage:
  python tools/verify_ui_contrast.py <png_path> [--region x,y,w,h ...] [--min-ratio 4.5]
"""
import sys
import os
import struct
import zlib
import json


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rel_luminance(rgb: tuple) -> float:
    r, g, b = rgb[0] / 255.0, rgb[1] / 255.0, rgb[2] / 255.0
    return 0.2126 * srgb_to_linear(r) + 0.7152 * srgb_to_linear(g) + 0.0722 * srgb_to_linear(b)


def wcag_contrast(rgb1: tuple, rgb2: tuple) -> float:
    l1 = rel_luminance(rgb1)
    l2 = rel_luminance(rgb2)
    hi, lo = (l1, l2) if l1 >= l2 else (l2, l1)
    return (hi + 0.05) / (lo + 0.05)


def paeth(a: int, b: int, c: int) -> int:
    p = a + b - c
    pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
    if pa <= pb and pa <= pc:
        return a
    return b if pb <= pc else c


def decode_png(path: str):
    with open(path, "rb") as f:
        data = f.read()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"Not a PNG file: {path}")
    pos = 8
    width = height = bit_depth = color_type = 0
    idat_chunks = []
    while pos < len(data):
        length = struct.unpack(">I", data[pos:pos + 4])[0]
        ctype = data[pos + 4:pos + 8]
        chunk = data[pos + 8:pos + 8 + length]
        pos += 12 + length
        if ctype == b"IHDR":
            width, height, bit_depth, color_type, _, _, interlace = struct.unpack(">IIBBBBB", chunk)
            if bit_depth != 8 or color_type not in (2, 6) or interlace != 0:
                raise ValueError(f"Unsupported PNG format (depth={bit_depth}, type={color_type}, interlace={interlace})")
        elif ctype == b"IDAT":
            idat_chunks.append(chunk)
        elif ctype == b"IEND":
            break
    raw = zlib.decompress(b"".join(idat_chunks))
    bpp = 3 if color_type == 2 else 4
    stride = width * bpp
    pixels = bytearray(height * stride)
    src = 0
    for y in range(height):
        flt = raw[src]
        src += 1
        row_off = y * stride
        prev_off = (y - 1) * stride
        for i in range(stride):
            x = raw[src]
            src += 1
            a = pixels[row_off + i - bpp] if i >= bpp else 0
            b = pixels[prev_off + i] if y > 0 else 0
            c = pixels[prev_off + i - bpp] if (y > 0 and i >= bpp) else 0
            if flt == 0:
                val = x
            elif flt == 1:
                val = (x + a) & 0xFF
            elif flt == 2:
                val = (x + b) & 0xFF
            elif flt == 3:
                val = (x + ((a + b) >> 1)) & 0xFF
            elif flt == 4:
                val = (x + paeth(a, b, c)) & 0xFF
            else:
                raise ValueError(f"Unknown PNG filter {flt}")
            pixels[row_off + i] = val
    return width, height, bpp, pixels


def is_gold_button_pixel(r: int, g: int, b: int) -> bool:
    # Matches rendered antique-gold / hammered-brass CTA fills across UI screens (R>145, G>110, B<120, warm yellow/gold hue)
    return r >= 145 and g >= 108 and b <= 125 and (r - b) >= 48 and (g - b) >= 24


def detect_gold_button_boxes(w: int, h: int, bpp: int, pix: bytearray) -> list:
    # Downsample 4x grid connected-component scan to locate all rendered gold button rectangles accurately
    step = 4
    gw, gh = w // step, h // step
    grid = [False] * (gw * gh)
    for gy in range(gh):
        py = gy * step
        row = py * w * bpp
        for gx in range(gw):
            px = gx * step
            off = row + px * bpp
            if is_gold_button_pixel(pix[off], pix[off + 1], pix[off + 2]):
                grid[gy * gw + gx] = True

    visited = [False] * (gw * gh)
    boxes = []
    for idx in range(gw * gh):
        if not grid[idx] or visited[idx]:
            continue
        stack = [idx]
        visited[idx] = True
        min_x = max_x = idx % gw
        min_y = max_y = idx // gw
        count = 0
        while stack:
            cur = stack.pop()
            cx, cy = cur % gw, cur // gw
            count += 1
            if cx < min_x: min_x = cx
            if cx > max_x: max_x = cx
            if cy < min_y: min_y = cy
            if cy > max_y: max_y = cy
            for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                if 0 <= nx < gw and 0 <= ny < gh:
                    ni = ny * gw + nx
                    if grid[ni] and not visited[ni]:
                        visited[ni] = True
                        stack.append(ni)
        bw = (max_x - min_x + 1) * step
        bh = (max_y - min_y + 1) * step
        fill_ratio = count / max(1, (max_x - min_x + 1) * (max_y - min_y + 1))
        # Filter to actual rectangular UI buttons (width >= 72px, height 22..96px for 1x..2x HiDPI, solid fill >= 0.55)
        if bw >= 72 and 22 <= bh <= 96 and fill_ratio >= 0.55:
            boxes.append((min_x * step, min_y * step, bw, bh))
    boxes.sort(key=lambda b: (b[1], b[0]))
    return boxes


def measure_box_contrast(w: int, h: int, bpp: int, pix: bytearray, box: tuple) -> dict:
    bx, by, bw, bh = box
    # Inset 5px from border so border stroke never contaminates text vs fill luminance
    x0 = max(0, bx + 5)
    y0 = max(0, by + 5)
    x1 = min(w, bx + bw - 5)
    y1 = min(h, by + bh - 5)

    # Sample all interior pixels
    samples = []
    for y in range(y0, y1):
        row = y * w * bpp
        for x in range(x0, x1):
            off = row + x * bpp
            samples.append((pix[off], pix[off + 1], pix[off + 2]))

    if len(samples) < 20:
        return {"box": list(box), "valid": False, "reason": "TOO_SMALL"}

    # Dominant background color = median RGB of interior pixels (text covers ~5-18% of button area)
    rs = sorted(p[0] for p in samples)
    gs = sorted(p[1] for p in samples)
    bs = sorted(p[2] for p in samples)
    mid = len(samples) // 2
    bg_rgb = (rs[mid], gs[mid], bs[mid])
    bg_luma = rel_luminance(bg_rgb)

    # Foreground text pixels = pixels clearly distinct from background (color distance >= 28)
    # Take the top 15% most distinct foreground pixels (true glyph core, ignoring anti-aliased fringe)
    fg_candidates = []
    for p in samples:
        dist = abs(p[0] - bg_rgb[0]) + abs(p[1] - bg_rgb[1]) + abs(p[2] - bg_rgb[2])
        if dist >= 28:
            fg_candidates.append((dist, p))

    if len(fg_candidates) < 12:
        return {
            "box": list(box),
            "valid": True,
            "bg_rgb": list(bg_rgb),
            "fg_rgb": list(bg_rgb),
            "bg_luma": round(bg_luma, 4),
            "fg_luma": round(bg_luma, 4),
            "contrast_ratio": 1.0,
            "text_pixels": len(fg_candidates),
            "pass": False,
            "note": "INVISIBLE_OR_BLANK_BUTTON_TEXT",
        }

    fg_candidates.sort(key=lambda item: item[0], reverse=True)
    core_n = max(10, int(len(fg_candidates) * 0.25))
    core = [item[1] for item in fg_candidates[:core_n]]
    fg_rgb = (
        int(sum(p[0] for p in core) / core_n),
        int(sum(p[1] for p in core) / core_n),
        int(sum(p[2] for p in core) / core_n),
    )
    ratio = wcag_contrast(bg_rgb, fg_rgb)
    return {
        "box": list(box),
        "valid": True,
        "bg_rgb": list(bg_rgb),
        "fg_rgb": list(fg_rgb),
        "bg_luma": round(bg_luma, 4),
        "fg_luma": round(rel_luminance(fg_rgb), 4),
        "contrast_ratio": round(ratio, 2),
        "text_pixels": len(fg_candidates),
        "pass": ratio >= 4.5,
    }


DEFAULT_QA_SCREENS = [
    "04_court_parley.png",
    "09_settings_sovereign.png",
    "16_party_troop_tree.png",
    "17_road_encounter_modal.png",
    "18_battle_aftermath_modal.png",
    "19_duel_aftermath_modal.png",
]


def audit_single_png(png_path: str, min_ratio: float, explicit_regions: list) -> dict:
    w, h, bpp, pix = decode_png(png_path)
    boxes = explicit_regions if explicit_regions else detect_gold_button_boxes(w, h, bpp, pix)
    measured = []
    for b in boxes:
        res = measure_box_contrast(w, h, bpp, pix, b)
        if res.get("valid"):
            res["pass"] = float(res.get("contrast_ratio", 1.0)) >= min_ratio
            measured.append(res)

    failed = [m for m in measured if not m["pass"]]
    worst = min((m["contrast_ratio"] for m in measured), default=0.0)
    return {
        "tool": "verify_ui_contrast.py",
        "png": png_path,
        "resolution": [w, h],
        "min_required_wcag_ratio": min_ratio,
        "buttons_detected": len(measured),
        "buttons_passed": len(measured) - len(failed),
        "buttons_failed": len(failed),
        "worst_contrast_ratio": worst,
        "all_pass": len(measured) > 0 and len(failed) == 0,
        "buttons": measured,
    }


def main():
    args = sys.argv[1:]
    if not args:
        print(json.dumps({"error": "Usage: python tools/verify_ui_contrast.py <png_path...> [--dir <qa_dir>] [--region x,y,w,h] [--min-ratio 4.5]"}))
        sys.exit(2)

    min_ratio = 4.5
    explicit_regions = []
    png_paths = []
    qa_dir = None
    i = 0
    while i < len(args):
        if args[i] == "--min-ratio" and i + 1 < len(args):
            min_ratio = float(args[i + 1])
            i += 2
        elif args[i] == "--region" and i + 1 < len(args):
            parts = [int(v) for v in args[i + 1].split(",")]
            explicit_regions.append(tuple(parts))
            i += 2
        elif args[i] == "--dir" and i + 1 < len(args):
            qa_dir = args[i + 1]
            i += 2
        else:
            png_paths.append(args[i])
            i += 1

    if qa_dir is not None:
        for fname in DEFAULT_QA_SCREENS:
            p = os.path.join(qa_dir, fname)
            if os.path.exists(p):
                png_paths.append(p)

    if not png_paths:
        print(json.dumps({"error": "No target PNG files found."}))
        sys.exit(2)

    for p in png_paths:
        if not os.path.exists(p):
            print(json.dumps({"error": f"PNG not found: {p}"}))
            sys.exit(2)

    if len(png_paths) == 1:
        summary = audit_single_png(png_paths[0], min_ratio, explicit_regions)
        print(json.dumps(summary, indent=2))
        sys.exit(0 if summary["all_pass"] else 1)

    reports = [audit_single_png(p, min_ratio, explicit_regions) for p in png_paths]
    total_detected = sum(r["buttons_detected"] for r in reports)
    total_passed = sum(r["buttons_passed"] for r in reports)
    total_failed = sum(r["buttons_failed"] for r in reports)
    worst_all = min((r["worst_contrast_ratio"] for r in reports if r["buttons_detected"] > 0), default=0.0)
    all_ok = all(r["all_pass"] for r in reports)
    batch = {
        "tool": "verify_ui_contrast.py",
        "min_required_wcag_ratio": min_ratio,
        "screens_audited": len(reports),
        "total_buttons_detected": total_detected,
        "total_buttons_passed": total_passed,
        "total_buttons_failed": total_failed,
        "worst_contrast_ratio": worst_all,
        "all_pass": all_ok,
        "screens": reports,
    }
    print(json.dumps(batch, indent=2))
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
