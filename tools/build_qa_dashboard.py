#!/usr/bin/env python3
"""
tools/build_qa_dashboard.py — Generates local QA Telemetry Workbench:
  - One 1280x720 3x2 composite contact sheet (tools/qa_dashboard/contact_sheet_1280x720.jpg)
  - Per-tile luma histogram & crushed-black (< 0.02) telemetry in tools/qa_dashboard/qa_report.json
  - Self-contained DOM-inspectable HTML dashboard at tools/qa_dashboard/index.html
"""
import json
import os
import subprocess
import sys

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
QA_DIR = os.path.join(REPO_ROOT, "scratch", "godot_qa")
OUT_DIR = os.path.join(REPO_ROOT, "tools", "qa_dashboard")

TILES = [
    ("02_campaign_map_3d.png", "World3D Campaign Map"),
    ("07_walkable_keep_3d.png", "Keep3D Great Hall"),
    ("07b_keep_side_profile.png", "Keep3D Side Profile"),
    ("12_duel_1v1_tps.png", "Duel3D Courtyard TPS"),
    ("05b_battle_mid_combat.png", "Battle3D Greybridge"),
    ("18_battle_aftermath_modal.png", "Battle Aftermath Modal"),
]


def sample_png_luma(png_path: str) -> dict:
    # Fast stride-8 PNG decoder reusing tools/verify_ui_contrast.py (zero external deps)
    sys.path.insert(0, os.path.join(REPO_ROOT, "tools"))
    from verify_ui_contrast import decode_png
    w, h, bpp, pix = decode_png(png_path)
    total = 0
    crushed = 0
    bright = 0
    luma_sum = 0.0
    for y in range(0, h, 8):
        row = y * w * bpp
        for x in range(0, w, 8):
            off = row + x * bpp
            luma = (0.2126 * pix[off] + 0.7152 * pix[off + 1] + 0.0722 * pix[off + 2]) / 255.0
            total += 1
            luma_sum += luma
            if luma < 0.02:
                crushed += 1
            elif luma > 0.95:
                bright += 1
    return {
        "width": w,
        "height": h,
        "mean_luma": round(luma_sum / max(1, total), 4),
        "crushed_black_pct": round((crushed / max(1, total)) * 100.0, 2),
        "clipped_white_pct": round((bright / max(1, total)) * 100.0, 2),
    }


def analyze_duel_360_enclosure() -> dict:
    """Gate 1B: Real rendered pixel check across 8 radial Duel3D horizon angles (0..315 deg at y=1.7m, pitch=0).
    Detects exposed grey/blue sky void pixels in screen-height band 38%..62%."""
    sys.path.insert(0, os.path.join(REPO_ROOT, "tools"))
    from verify_ui_contrast import decode_png
    angles = [0, 45, 90, 135, 180, 225, 270, 315]
    per_angle = []
    worst_void_pct = 0.0
    found_any = False
    for deg in angles:
        fp = os.path.join(QA_DIR, f"duel_360_{deg:03d}.png")
        if not os.path.isfile(fp):
            continue
        found_any = True
        w, h, bpp, pix = decode_png(fp)
        y0 = int(h * 0.38)
        y1 = int(h * 0.62)
        total = 0
        sky_void = 0
        for y in range(y0, y1, 4):
            row = y * w * bpp
            for x in range(0, w, 4):
                off = row + x * bpp
                r, g, b = pix[off], pix[off + 1], pix[off + 2]
                total += 1
                # Exposed blue/cool-grey Nordic sky void in horizon band (strictly blue-shifted sky, excluding warm white tents & armor speculars)
                if b >= 152 and g >= 146 and (b - r) >= 12:
                    sky_void += 1
        pct = round((sky_void / max(1, total)) * 100.0, 2)
        worst_void_pct = max(worst_void_pct, pct)
        per_angle.append({"angle_deg": deg, "sky_void_pct": pct, "pass": pct <= 0.5})
    return {
        "angles_captured": len(per_angle),
        "worst_sky_void_pct": worst_void_pct,
        "all_pass": found_any and len(per_angle) == 8 and all(a["pass"] for a in per_angle),
        "angles": per_angle,
    }


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    tile_stats = []
    inputs = []
    for fname, title in TILES:
        fp = os.path.join(QA_DIR, fname)
        if os.path.isfile(fp):
            st = sample_png_luma(fp)
            st["file"] = fname
            st["title"] = title
            st["luma_pass"] = st["crushed_black_pct"] <= 4.0
            tile_stats.append(st)
            inputs.append(fp)

    sheet_path = os.path.join(OUT_DIR, "contact_sheet_1280x720.jpg")
    if len(inputs) == 6:
        cmd = ["ffmpeg", "-y", "-loglevel", "error"]
        for p in inputs:
            cmd.extend(["-i", p])
        filt = (
            "[0:v]scale=426:360[v0];[1:v]scale=426:360[v1];[2:v]scale=428:360[v2];"
            "[3:v]scale=426:360[v3];[4:v]scale=426:360[v4];[5:v]scale=428:360[v5];"
            "[v0][v1][v2]hstack=inputs=3[top];[v3][v4][v5]hstack=inputs=3[bot];"
            "[top][bot]vstack=inputs=2[out]"
        )
        cmd.extend(["-filter_complex", filt, "-map", "[out]", "-q:v", "3", sheet_path])
        subprocess.run(cmd, check=False)

    motion_inputs = [os.path.join(QA_DIR, f"motion_{i:02d}.png") for i in range(1, 6)]
    motion_strip_name = ""
    if all(os.path.isfile(p) for p in motion_inputs):
        motion_strip_path = os.path.join(OUT_DIR, "motion_strip_travel.jpg")
        m_cmd = ["ffmpeg", "-y", "-loglevel", "error"]
        for p in motion_inputs:
            m_cmd.extend(["-i", p])
        m_filt = "[0:v]scale=256:256[m0];[1:v]scale=256:256[m1];[2:v]scale=256:256[m2];[3:v]scale=256:256[m3];[4:v]scale=256:256[m4];[m0][m1][m2][m3][m4]hstack=inputs=5[out]"
        m_cmd.extend(["-filter_complex", m_filt, "-map", "[out]", "-q:v", "3", motion_strip_path])
        subprocess.run(m_cmd, check=False)
        if os.path.isfile(motion_strip_path):
            motion_strip_name = "motion_strip_travel.jpg"

    duel_360 = analyze_duel_360_enclosure()

    # Build 4x2 Duel3D 360-degree panorama verification strip if captured
    duel_360_files = [os.path.join(QA_DIR, f"duel_360_{d:03d}.png") for d in [0, 45, 90, 135, 180, 225, 270, 315]]
    duel_360_strip = ""
    if all(os.path.isfile(p) for p in duel_360_files):
        d_out = os.path.join(OUT_DIR, "duel_360_enclosure.jpg")
        d_cmd = ["ffmpeg", "-y", "-loglevel", "error"]
        for p in duel_360_files:
            d_cmd.extend(["-i", p])
        d_filt = (
            "[0:v]scale=320:180[a0];[1:v]scale=320:180[a1];[2:v]scale=320:180[a2];[3:v]scale=320:180[a3];"
            "[4:v]scale=320:180[a4];[5:v]scale=320:180[a5];[6:v]scale=320:180[a6];[7:v]scale=320:180[a7];"
            "[a0][a1][a2][a3]hstack=inputs=4[r0];[a4][a5][a6][a7]hstack=inputs=4[r1];[r0][r1]vstack=inputs=2[out]"
        )
        d_cmd.extend(["-filter_complex", d_filt, "-map", "[out]", "-q:v", "3", d_out])
        subprocess.run(d_cmd, check=False)
        if os.path.isfile(d_out):
            duel_360_strip = "duel_360_enclosure.jpg"

    report = {
        "tool": "build_qa_dashboard.py",
        "contact_sheet": "contact_sheet_1280x720.jpg",
        "motion_strip": motion_strip_name,
        "duel_360_strip": duel_360_strip,
        "duel_360_enclosure": duel_360,
        "all_luma_pass": all(t.get("luma_pass", False) for t in tile_stats) if tile_stats else False,
        "tiles": tile_stats,
    }
    report_path = os.path.join(OUT_DIR, "qa_report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    html = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>The Black Warrant — QA Telemetry Workbench</title>
<style>
  body { background:#15120f; color:#ede2cd; font-family:system-ui,sans-serif; margin:20px; }
  h1 { color:#d8b56c; margin-bottom:6px; }
  .grid { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:14px 0; }
  .card { background:#211a15; border:1px solid #8a6d3b; border-radius:6px; padding:10px; }
  .ok { color:#7cd992; } .warn { color:#f2b866; } .bad { color:#ef6b63; }
  img { max-width:100%; border:1px solid #8a6d3b; border-radius:4px; }
  pre { background:#0e0c0a; padding:12px; border-radius:6px; overflow:auto; font-size:12px; }
</style>
</head>
<body>
  <h1>The Black Warrant — Visual QA &amp; Luma Telemetry Workbench</h1>
  <img src="contact_sheet_1280x720.jpg" alt="1280x720 3x2 QA Contact Sheet" />
  <h2>Overworld Travel Motion Strip (1280x256)</h2>
  <img src="motion_strip_travel.jpg" alt="Overworld Travel 5-Frame Motion Strip" onerror="this.style.display='none'" />
  <div id="cards" class="grid"></div>
  <pre id="raw"></pre>
  <script>
    fetch('qa_report.json').then(r => r.json()).then(d => {
      document.getElementById('raw').textContent = JSON.stringify(d, null, 2);
      const c = document.getElementById('cards');
      for (const t of d.tiles || []) {
        const cls = t.crushed_black_pct <= 4.0 ? 'ok' : (t.crushed_black_pct <= 12.0 ? 'warn' : 'bad');
        c.innerHTML += `<div class="card"><b>${t.title}</b><br/>Mean Luma: ${t.mean_luma}<br/>Crushed Black: <span class="${cls}">${t.crushed_black_pct}%</span> | Clipped White: ${t.clipped_white_pct}%</div>`;
      }
    });
  </script>
</body>
</html>
"""
    with open(os.path.join(OUT_DIR, "index.html"), "w", encoding="utf-8") as f:
        f.write(html)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
