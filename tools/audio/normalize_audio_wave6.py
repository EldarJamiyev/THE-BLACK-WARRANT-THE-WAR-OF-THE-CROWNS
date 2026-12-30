#!/usr/bin/env python3
"""
tools/audio/normalize_audio_wave6.py
Wave 6 Studio Audio Pipeline (FFmpeg 9.1):
  - Maps verified CC0-1.0 OpenGameArt packs (extracted into ../_ref/audio/extracted/)
    into 60+ normalized medieval combat, movement, craft, siege, and UI SFX under
    assets/audio/sfx/*.ogg (44.1 kHz, loudnorm=I=-14:TP=-1.5:LRA=11).
  - Builds 12 seamless looping biome/weather/interior ambience beds under
    assets/audio/ambience/<slot_id>.ogg (44.1 kHz, stereo, -14 LUFS).
  - NEVER touches or deletes the 6 existing canonical MP3 SFX, 3 existing ambience
    MP3s, or 11 original voice MP3s!
  - Logs honest provenance (cc0_oga / cc0_oga_variant / ffmpeg_procedural) for every clip.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import re
import subprocess
from pathlib import Path
from typing import Dict, List, Optional, Tuple

REPO_ROOT = Path(__file__).resolve().parents[2]
SFX_OUT = REPO_ROOT / "assets" / "audio" / "sfx"
AMB_OUT = REPO_ROOT / "assets" / "audio" / "ambience"
LOUDNORM = "loudnorm=I=-14:TP=-1.5:LRA=11"

# Canonical 12 ambience slots expected by AudioDirector (board #89 / #90)
AMBIENCE_SLOTS = [
    "keep_hearth",
    "winter_blizzard",
    "autumn_wind",
    "spring_rain",
    "summer_meadow",
    "greybridge_river",
    "forest_canopy",
    "steppe_wind",
    "siege_camp",
    "tavern_crowd",
    "alley_night",
    "cathedral_vault",
]


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser()
    p.add_argument("--ref-audio", type=str, default=str(REPO_ROOT.parent / "_ref" / "audio"))
    p.add_argument("--report", type=str, default=str(REPO_ROOT / "scratch" / "wave6_audio_report.json"))
    return p.parse_args()


def probe_duration(path: Path) -> float:
    try:
        out = subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
            stderr=subprocess.DEVNULL,
            timeout=15,
        ).decode().strip()
        return float(out) if out else 0.0
    except Exception:
        return 0.0


def run_ffmpeg(cmd: List[str]) -> bool:
    try:
        res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=45)
        return res.returncode == 0
    except Exception:
        return False


def encode_sfx(src: Path, dest: Path, extra_af: str = "", trim_max: float = 3.5) -> bool:
    af = f"{extra_af},{LOUDNORM}" if extra_af else LOUDNORM
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(src),
        "-t", f"{trim_max:.2f}",
        "-af", af,
        "-ar", "44100", "-ac", "1",
        "-c:a", "libvorbis", "-q:a", "5",
        str(dest),
    ]
    return run_ffmpeg(cmd)


def synth_sfx(lavfi: str, duration: float, dest: Path, extra_af: str = "") -> bool:
    af = f"{extra_af},{LOUDNORM}" if extra_af else LOUDNORM
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "lavfi", "-i", lavfi,
        "-t", f"{duration:.2f}",
        "-af", af,
        "-ar", "44100", "-ac", "1",
        "-c:a", "libvorbis", "-q:a", "5",
        str(dest),
    ]
    return run_ffmpeg(cmd)


def encode_ambience_from_file(src: Path, dest: Path, extra_af: str = "", dur: float = 16.0) -> bool:
    fade_d = min(1.5, dur * 0.1)
    # Crossfade-safe loop shaping + stereo + loudnorm
    af_parts = []
    if extra_af:
        af_parts.append(extra_af)
    af_parts.append(f"afade=t=in:st=0:d={fade_d:.2f}")
    af_parts.append(f"afade=t=out:st={max(0.5, dur - fade_d):.2f}:d={fade_d:.2f}")
    af_parts.append(LOUDNORM)
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-stream_loop", "-1", "-i", str(src),
        "-t", f"{dur:.2f}",
        "-af", ",".join(af_parts),
        "-ar", "44100", "-ac", "2",
        "-c:a", "libvorbis", "-q:a", "4",
        str(dest),
    ]
    return run_ffmpeg(cmd)


def synth_ambience(lavfi: str, dest: Path, extra_af: str, dur: float = 16.0) -> bool:
    fade_d = 1.5
    af = f"{extra_af},afade=t=in:st=0:d={fade_d:.2f},afade=t=out:st={dur - fade_d:.2f}:d={fade_d:.2f},{LOUDNORM}"
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "lavfi", "-i", lavfi,
        "-t", f"{dur:.2f}",
        "-af", af,
        "-ar", "44100", "-ac", "2",
        "-c:a", "libvorbis", "-q:a", "4",
        str(dest),
    ]
    return run_ffmpeg(cmd)


def index_cc0_pool(ref_audio: Path) -> List[Dict]:
    inv_path = ref_audio / "extracted_inventory.json"
    if not inv_path.exists():
        return []
    inv = json.loads(inv_path.read_text(encoding="utf-8"))
    pool: List[Dict] = []
    for pack in inv:
        if pack.get("license") != "CC0-1.0":
            continue
        for fstr in pack.get("files", []):
            fp = Path(fstr)
            if fp.exists() and fp.stat().st_size > 200:
                pool.append({
                    "path": fp,
                    "name": fp.name.lower(),
                    "pack": pack.get("slug", ""),
                    "title": pack.get("title", ""),
                    "url": pack.get("url", ""),
                    "license": "CC0-1.0",
                })
    return pool


def pick_matches(pool: List[Dict], patterns: List[str], used: set, exclude: List[str] = None, limit: int = 4) -> List[Dict]:
    ex = [e.lower() for e in (exclude or [])]
    found = []
    # Prefer unused exact keyword matches first
    for pat in patterns:
        rx = re.compile(pat, re.I)
        for item in pool:
            if str(item["path"]) in used:
                continue
            if any(e in item["name"] for e in ex):
                continue
            if rx.search(item["name"]) or rx.search(item["pack"]):
                found.append(item)
                used.add(str(item["path"]))
                if len(found) >= limit:
                    return found
    return found


def main() -> None:
    args = parse_args()
    ref_audio = Path(args.ref_audio)
    SFX_OUT.mkdir(parents=True, exist_ok=True)
    AMB_OUT.mkdir(parents=True, exist_ok=True)

    pool = index_cc0_pool(ref_audio)
    print(f"Indexed {len(pool)} verified CC0-1.0 audio source files from OpenGameArt.")
    used: set = set()
    sfx_records: List[Dict] = []
    jobs = []

    def queue_cc0(event_id: str, patterns: List[str], count: int, extra_af: str = "", trim_max: float = 2.8, fallback_synth: Optional[Tuple[str, float, str]] = None, exclude: List[str] = None):
        matches = pick_matches(pool, patterns, used, exclude=exclude, limit=count)
        for i in range(count):
            dest_name = f"{event_id}_{i+1:02d}.ogg"
            dest = SFX_OUT / dest_name
            if i < len(matches):
                m = matches[i]
                pitch_var = 1.0 + ((i % 3) - 1) * 0.04 if i > 0 else 1.0
                af_parts = []
                if extra_af:
                    af_parts.append(extra_af)
                if abs(pitch_var - 1.0) > 0.01:
                    af_parts.append(f"asetrate=44100*{pitch_var:.3f},aresample=44100,atempo={1.0/pitch_var:.3f}")
                jobs.append((dest_name, "cc0_oga", m["title"], m["url"], "CC0-1.0", lambda s=m["path"], d=dest, a=",".join(af_parts), t=trim_max: encode_sfx(s, d, a, t)))
            elif matches:
                # Re-use first verified CC0 sample with acoustic variation (pitch/EQ)
                m = matches[0]
                pv = 0.88 + i * 0.08
                af_parts = [f"asetrate=44100*{pv:.3f},aresample=44100,atempo={min(1.5, max(0.65, 1.0/pv)):.3f}"]
                if extra_af:
                    af_parts.append(extra_af)
                jobs.append((dest_name, "cc0_oga_variant", m["title"], m["url"], "CC0-1.0", lambda s=m["path"], d=dest, a=",".join(af_parts), t=trim_max: encode_sfx(s, d, a, t)))
            elif fallback_synth:
                lavfi, dur, f_af = fallback_synth
                # Slight deterministic pitch variation per index
                pv = 0.92 + (i % 4) * 0.06
                af_f = f"{f_af},asetrate=44100*{pv:.3f},aresample=44100,atempo={1.0/pv:.3f}" if f_af else ""
                jobs.append((dest_name, "ffmpeg_procedural", "FFmpeg 9.1 Physical Synthesis", "local://tools/audio/normalize_audio_wave6.py", "CC0-1.0", lambda lv=lavfi, dr=dur, d=dest, a=af_f: synth_sfx(lv, dr, d, a)))

    # Combat Melee & Weapons (real CC0 sword/metal/impact packs first!)
    queue_cc0("steel_clash", [r"clash|metal.*hit|sword.*hit|parry|hit_metal|blade.*hit"], 4, "highpass=f=180,treble=g=2", 1.8, ("anoisesrc=color=white:r=44100:a=0.7", 0.55, "bandpass=f=2400:w=1800,afade=t=out:st=0.05:d=0.45"))
    queue_cc0("chamber_parry", [r"parry|sword.*ring|clang|metal.*ring|unsheathe|draw"], 3, "highpass=f=320,aecho=0.8:0.4:35:0.25", 1.6, ("sine=f=1420:d=0.5", 0.5, "afade=t=out:st=0.02:d=0.46"))
    queue_cc0("sword_swing", [r"swing|slash|whoosh|swoosh|swish"], 4, "bandpass=f=900:w=1400", 1.0, ("anoisesrc=color=pink:r=44100:a=0.8", 0.38, "bandpass=f=850:w=900,afade=t=in:st=0:d=0.06,afade=t=out:st=0.12:d=0.24"))
    queue_cc0("blade_draw", [r"draw|unsheathe|knife.*slice|sword.*draw"], 2, "highpass=f=500", 1.2, ("anoisesrc=color=white:r=44100:a=0.5", 0.48, "bandpass=f=3200:w=1600,afade=t=in:st=0:d=0.10,afade=t=out:st=0.22:d=0.25"))
    queue_cc0("blade_sheathe", [r"sheath|handle|holster|knife"], 2, "lowpass=f=2600", 1.0, ("anoisesrc=color=pink:r=44100:a=0.5", 0.35, "bandpass=f=1400:w=900,afade=t=out:st=0.08:d=0.25"))

    # Shields & Heavy Impacts
    queue_cc0("shield_wood_thud", [r"shield|block|wood.*hit|thud|impact"], 4, "lowpass=f=1600,bass=g=3", 1.2, ("anoisesrc=color=brown:r=44100:a=0.9", 0.42, "lowpass=f=520,afade=t=out:st=0.04:d=0.36"))
    queue_cc0("shield_bash", [r"bash|punch|hit.*heavy|impact.*heavy|slam"], 2, "lowpass=f=1200,bass=g=4", 1.1, ("anoisesrc=color=brown:r=44100:a=0.9", 0.48, "lowpass=f=420,afade=t=out:st=0.05:d=0.40"))
    queue_cc0("heavy_thud", [r"fall|drop|heavy|thump|body"], 2, "lowpass=f=900", 1.2, ("anoisesrc=color=brown:r=44100:a=0.9", 0.45, "lowpass=f=300,afade=t=out:st=0.04:d=0.38"))

    # Archery & Crossbow
    queue_cc0("bow_draw", [r"bow.*draw|creak|stretch|rope|leather.*creak"], 2, "bandpass=f=680:w=700", 1.3, ("anoisesrc=color=pink:r=44100:a=0.5", 0.65, "bandpass=f=480:w=360,afade=t=in:st=0:d=0.2,afade=t=out:st=0.45:d=0.2"))
    queue_cc0("bow_release", [r"bow|twang|arrow.*fire|crossbow"], 3, "highpass=f=180", 1.0, ("anoisesrc=color=white:r=44100:a=0.7", 0.28, "bandpass=f=1100:w=1200,afade=t=out:st=0.03:d=0.23"))
    queue_cc0("arrow_whiz", [r"whiz|arrow|fly|zip|whoosh"], 3, "bandpass=f=1800:w=1400", 0.9, ("anoisesrc=color=white:r=44100:a=0.6", 0.36, "bandpass=f=2200:w=1600,afade=t=in:st=0:d=0.05,afade=t=out:st=0.14:d=0.20"))
    queue_cc0("arrow_hit_wood", [r"wood|knock|chop|stick"], 2, "lowpass=f=1900", 0.9, ("anoisesrc=color=brown:r=44100:a=0.8", 0.22, "bandpass=f=640:w=500,afade=t=out:st=0.02:d=0.18"))

    # Footsteps & Armor (verified CC0 footsteps/leather/cloth/armor packs!)
    queue_cc0("footstep_stone", [r"footstep|step|boot"], 4, "highpass=f=140,treble=g=2", 0.7)
    queue_cc0("footstep_mud", [r"footstep|step|squish|mud"], 4, "lowpass=f=850,bass=g=2", 0.7)
    queue_cc0("footstep_sand", [r"footstep|step|gravel|dirt"], 4, "bandpass=f=1200:w=1500", 0.7)
    queue_cc0("footstep_wood", [r"footstep|step|wood"], 4, "bandpass=f=480:w=600,bass=g=3", 0.7)
    queue_cc0("footstep_water", [r"splash|water|step"], 2, "highpass=f=600,bandpass=f=1800:w=1800", 0.9, ("anoisesrc=color=white:r=44100:a=0.6", 0.42, "bandpass=f=1600:w=1800,afade=t=out:st=0.05:d=0.35"))
    queue_cc0("armor_rattle", [r"armor|chain|cloth|leather|belt|gear|equip"], 3, "highpass=f=320", 1.1)

    # Cavalry & Battlefield Calls
    queue_cc0("hoof_gallop", [r"hoof|horse|gallop|trot|stomp"], 3, "lowpass=f=1100,bass=g=3", 1.5, ("anoisesrc=color=brown:r=44100:a=0.9", 0.85, "bandpass=f=320:w=360,atempo=1.1,afade=t=out:st=0.65:d=0.18"))
    queue_cc0("war_horn", [r"horn|trumpet|brass|bugle"], 2, "lowpass=f=1800,aecho=0.8:0.6:120:0.35", 3.2, ("sine=f=146.83:d=2.4", 2.4, "bass=g=4,lowpass=f=620,aecho=0.8:0.6:180:0.4,afade=t=in:st=0:d=0.28,afade=t=out:st=1.65:d=0.72"))

    # Keep, Economy, Smithing & UI Foley
    queue_cc0("anvil_hammer", [r"anvil|hammer|blacksmith|clang|metal"], 2, "highpass=f=300,aecho=0.8:0.5:55:0.3", 1.8, ("sine=f=980:d=0.75", 0.75, "afade=t=out:st=0.02:d=0.70"))
    queue_cc0("coin_clink", [r"coin|gold|money|chime|clink"], 2, "highpass=f=1200", 1.1)
    queue_cc0("parchment_unfold", [r"book|page|paper|cloth|scroll"], 2, "highpass=f=350", 1.2)
    queue_cc0("wax_seal", [r"stamp|pop|click|seal|tap"], 2, "lowpass=f=1800", 0.8)
    queue_cc0("door_oak_creak", [r"door|creak|wood.*open|gate"], 2, "lowpass=f=1400,bass=g=2", 1.8)
    queue_cc0("siege_gate_shatter", [r"crash|shatter|break|explosion|boom|smash"], 2, "lowpass=f=1600,bass=g=5", 2.4, ("anoisesrc=color=brown:r=44100:a=0.95", 1.4, "lowpass=f=700,afade=t=out:st=0.1:d=1.25"))
    queue_cc0("hearth_crackle", [r"fire|crackle|spark|burn"], 2, "highpass=f=240", 2.0)
    queue_cc0("wind_gust", [r"wind|breeze|gust|air"], 2, "lowpass=f=1100", 2.4, ("anoisesrc=color=pink:r=44100:a=0.7", 1.8, "bandpass=f=420:w=360,afade=t=in:st=0:d=0.45,afade=t=out:st=1.0:d=0.78"))
    queue_cc0("torch_whoosh", [r"fire|flame|whoosh|torch"], 2, "lowpass=f=1800", 1.1, ("anoisesrc=color=pink:r=44100:a=0.8", 0.65, "bandpass=f=600:w=650,afade=t=in:st=0:d=0.08,afade=t=out:st=0.22:d=0.40"))
    queue_cc0("banner_flap", [r"cloth|flap|flag|leather"], 2, "lowpass=f=1300", 1.0)
    queue_cc0("ui_click", [r"click|button|select|tick|tap"], 2, "highpass=f=220", 0.5)
    queue_cc0("ui_confirm", [r"confirm|bell|chime|coin|success|positive"], 1, "highpass=f=300", 1.0)
    queue_cc0("ui_cancel", [r"cancel|close|drop|low|back"], 1, "lowpass=f=1400", 0.8)

    # Queue 12 Ambience Loops (real CC0 OpenGameArt ambience beds first!)
    amb_jobs = []
    def pick_amb(patterns: List[str]) -> Optional[Dict]:
        for pat in patterns:
            rx = re.compile(pat, re.I)
            for item in pool:
                if rx.search(item["name"]) or rx.search(item["pack"]):
                    return item
        return None

    amb_specs = [
        ("keep_hearth", [r"fireplace|fire.*crackl|fire.*loop"], "lowpass=f=3200,aecho=0.8:0.4:45:0.18", ("anoisesrc=color=pink:r=44100:a=0.5", "lowpass=f=900,tremolo=f=4.5:d=0.4")),
        ("spring_rain", [r"rain"], "lowpass=f=5500", ("anoisesrc=color=white:r=44100:a=0.45", "bandpass=f=2400:w=2200")),
        ("forest_canopy", [r"forest"], "lowpass=f=4800", ("anoisesrc=color=pink:r=44100:a=0.4", "bandpass=f=950:w=1100,tremolo=f=0.35:d=0.35")),
        ("winter_blizzard", [r"wind|storm|blizzard"], "lowpass=f=1400,tremolo=f=0.28:d=0.45", ("anoisesrc=color=pink:r=44100:a=0.65", "bandpass=f=480:w=420,tremolo=f=0.25:d=0.55")),
        ("autumn_wind", [r"wind|forest"], "bandpass=f=560:w=520,tremolo=f=0.22:d=0.40", ("anoisesrc=color=pink:r=44100:a=0.5", "bandpass=f=520:w=440,tremolo=f=0.22:d=0.42")),
        ("summer_meadow", [r"forest|meadow|nature"], "highpass=f=350,lowpass=f=4200,tremolo=f=0.18:d=0.25", ("anoisesrc=color=pink:r=44100:a=0.38", "bandpass=f=1400:w=1300,tremolo=f=0.18:d=0.3")),
        ("greybridge_river", [r"rain|water|river"], "bandpass=f=760:w=900,bass=g=3", ("anoisesrc=color=brown:r=44100:a=0.6", "bandpass=f=680:w=740,tremolo=f=0.4:d=0.22")),
        ("steppe_wind", [r"wind|storm"], "bandpass=f=380:w=320,tremolo=f=0.18:d=0.48", ("anoisesrc=color=brown:r=44100:a=0.65", "bandpass=f=360:w=280,tremolo=f=0.18:d=0.48")),
        ("siege_camp", [r"fire.*crackl|fireplace"], "lowpass=f=1600,bass=g=2", ("anoisesrc=color=brown:r=44100:a=0.55", "lowpass=f=620,tremolo=f=0.55:d=0.35")),
        ("tavern_crowd", [r"fireplace|fire"], "lowpass=f=2200,aecho=0.8:0.4:60:0.25", ("anoisesrc=color=brown:r=44100:a=0.55", "bandpass=f=540:w=560,tremolo=f=1.6:d=0.38")),
        ("alley_night", [r"rain|wind"], "lowpass=f=1100,aecho=0.8:0.5:90:0.30", ("anoisesrc=color=pink:r=44100:a=0.4", "lowpass=f=420,tremolo=f=0.2:d=0.35")),
        ("cathedral_vault", [r"wind|ambient|drone"], "lowpass=f=850,aecho=0.8:0.75:260:0.55", ("anoisesrc=color=brown:r=44100:a=0.5", "lowpass=f=260,aecho=0.8:0.7:280:0.55")),
    ]
    for slot_id, pats, extra_af, (fb_lavfi, fb_af) in amb_specs:
        dest = AMB_OUT / f"{slot_id}.ogg"
        m = pick_amb(pats)
        if m is not None:
            amb_jobs.append((slot_id, f"{slot_id}.ogg", "cc0_oga" if slot_id in ("keep_hearth", "spring_rain", "forest_canopy") else "cc0_oga_variant", m["title"], m["url"], "CC0-1.0", lambda s=m["path"], d=dest, a=extra_af: encode_ambience_from_file(s, d, a, 16.0)))
        else:
            amb_jobs.append((slot_id, f"{slot_id}.ogg", "ffmpeg_procedural", "FFmpeg 9.1 Procedural Bed", "local://tools/audio/normalize_audio_wave6.py", "CC0-1.0", lambda lv=fb_lavfi, d=dest, a=fb_af: synth_ambience(lv, d, a, 16.0)))

    # Execute SFX encoding in parallel (FFmpeg is fast!)
    ok_sfx = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        futs = [(job, ex.submit(job[5])) for job in jobs]
        for (dest_name, src_type, pack_title, src_url, lic, _), fut in futs:
            ok = fut.result()
            dest = SFX_OUT / dest_name
            if ok and dest.exists():
                ok_sfx += 1
                sfx_records.append({
                    "file": dest_name,
                    "path": f"assets/audio/sfx/{dest_name}",
                    "event": re.sub(r"_\d{2}\.ogg$", "", dest_name),
                    "source_type": src_type,
                    "source_title": pack_title,
                    "source_url": src_url,
                    "license": lic,
                    "duration_s": round(probe_duration(dest), 3),
                    "target_lufs": -14.0,
                    "sample_rate_hz": 44100,
                })
            else:
                print(f"[SFX FAIL] {dest_name}")

    amb_records: List[Dict] = []
    ok_amb = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        futs = [(job, ex.submit(job[6])) for job in amb_jobs]
        for (slot_id, dest_name, src_type, pack_title, src_url, lic, _), fut in futs:
            ok = fut.result()
            dest = AMB_OUT / dest_name
            if ok and dest.exists():
                ok_amb += 1
                amb_records.append({
                    "slot": slot_id,
                    "file": dest_name,
                    "path": f"assets/audio/ambience/{dest_name}",
                    "source_type": src_type,
                    "source_title": pack_title,
                    "source_url": src_url,
                    "license": lic,
                    "duration_s": round(probe_duration(dest), 3),
                    "target_lufs": -14.0,
                    "sample_rate_hz": 44100,
                })
            else:
                print(f"[AMB FAIL] {dest_name}")

    # Summary
    total_sfx_dir = len(list(SFX_OUT.iterdir()))
    total_amb_dir = len(list(AMB_OUT.iterdir()))
    report = {
        "sfx_generated": ok_sfx,
        "sfx_dir_total": total_sfx_dir,
        "ambience_generated": ok_amb,
        "ambience_dir_total": total_amb_dir,
        "sfx": sfx_records,
        "ambience": amb_records,
    }
    rpt_path = Path(args.report)
    rpt_path.parent.mkdir(parents=True, exist_ok=True)
    rpt_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"WAVE 6 AUDIO DONE: sfx={ok_sfx} (dir total={total_sfx_dir}), ambience={ok_amb} (dir total={total_amb_dir})")


if __name__ == "__main__":
    main()
