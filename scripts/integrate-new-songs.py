"""
Offline Blender 5.3 VSE Audio Transcoder & Song Integrator
- Fixes the 3 broken ambience loops in assets/audio/ambience/*.mp3
- Transcodes 24 curated tracks from C:\\Users\\eldar\\Downloads\\black banner new songs
  into lean, clean 112 kbps MPEG Layer III MP3s in assets/songs/
- Updates assets/audio/manifest.json metadata while preserving exact 20-entry schema

Usage:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/integrate-new-songs.py
"""

import os
import json
import shutil
import bpy

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SRC_DIR = r'C:\Users\eldar\Downloads\black banner new songs'
AMBIENCE_DIR = os.path.join(ROOT_DIR, 'assets', 'audio', 'ambience')
SONGS_DIR = os.path.join(ROOT_DIR, 'assets', 'songs')
MANIFEST_PATH = os.path.join(ROOT_DIR, 'assets', 'audio', 'manifest.json')

os.makedirs(AMBIENCE_DIR, exist_ok=True)
os.makedirs(SONGS_DIR, exist_ok=True)

AMBIENCE_JOBS = [
    (
        'Jeremy Soule, The Elder Scrolls - Secunda.mp3',
        os.path.join(AMBIENCE_DIR, 'mountain-blizzard.mp3'),
        125.0,
        0.88,
    ),
    (
        'The Witcher 3 OST - Ladies of the Woods (Extended Version).mp3',
        os.path.join(AMBIENCE_DIR, 'blackfen-marsh.mp3'),
        155.0,
        0.85,
    ),
    (
        'The European Court(MP3_320K).mp3',
        os.path.join(AMBIENCE_DIR, 'great-hall-hearth.mp3'),
        150.0,
        0.85,
    ),
]

SONG_JOBS = [
    ('Crusader Kings III_ Royal Court - Main Theme orchestral session(MP3_320K).mp3', 'ck3-royal-court.mp3', 240.0, 0.92),
    ('Mount _ Blade II_ Bannerlord - Main Theme(MP3_320K).mp3', 'bannerlord-main-theme.mp3', 240.0, 0.92),
    ('Jeremy Soule, The Elder Scrolls - Far Horizons.mp3', 'skyrim-far-horizons.mp3', 240.0, 0.92),
    ('Wardruna - Lyfjaberg (Healing-mountain) Official music video.mp3', 'wardruna-lyfjaberg.mp3', 240.0, 0.90),
    ('Wardruna - Helvegen (Official Live Video).mp3', 'wardruna-helvegen.mp3', 240.0, 0.90),
    ('The Witcher 3： Wild Hunt OST - The Fields of Ard Skellig (Extended).mp3', 'witcher3-ard-skellig.mp3', 240.0, 0.92),
    ('The Witcher 3 - Silver For Monsters (Clarx _ Zhi Ma Remix)(MP3_320K).mp3', 'witcher3-silver-for-monsters.mp3', 240.0, 0.92),
    ('The Witcher 3_ Wild Hunt OST - Eredin_ King of the Hunt (Edit_Extended)(MP3_320K).mp3', 'witcher3-eredin-wild-hunt.mp3', 240.0, 0.92),
    ('The Witcher 3_ Wild Hunt - Yes_ I Do_.(full version)(MP3_320K).mp3', 'witcher3-yes-i-do.mp3', 240.0, 0.92),
    ('Ramin Djawadi - Light of the Seven _ Game of Thrones (Music from the HBO® Series - Season 6)(MP3_320K).mp3', 'got-light-of-the-seven.mp3', 240.0, 0.92),
    ('Game of Thrones S8 Official Soundtrack _ The Rains of Castamere - Ramin Djawadi _ WaterTower(MP3_320K).mp3', 'got-rains-of-castamere.mp3', 240.0, 0.92),
    ('Game of Thrones S8 Official Soundtrack _ The Night King - Ramin Djawadi _ WaterTower(MP3_320K).mp3', 'got-the-night-king.mp3', 240.0, 0.92),
    ('Dark Souls III OST 1 - Main Theme(MP3_320K).mp3', 'ds3-main-theme.mp3', 240.0, 0.92),
    ('Firelink Shrine(MP3_320K).mp3', 'ds3-firelink-shrine.mp3', 240.0, 0.92),
    ('Gwyn_ Lord of Cinder - Dark Souls Soundtrack 28(MP3_320K).mp3', 'ds3-gwyn-lord-of-cinder.mp3', 240.0, 0.92),
    ('A Wise Ruler(MP3_320K).mp3', 'kcd-a-wise-ruler.mp3', 240.0, 0.92),
    ('Royal Counsel(MP3_320K).mp3', 'kcd-royal-counsel.mp3', 240.0, 0.92),
    ('Sigismund_s Army at the Gates(MP3_320K).mp3', 'kcd-sigismund-army-at-gates.mp3', 240.0, 0.92),
    ('Skalitz Is Dying(MP3_320K).mp3', 'kcd-skalitz-is-dying.mp3', 240.0, 0.92),
    ('People of the Land(MP3_320K).mp3', 'kcd-people-of-the-land.mp3', 240.0, 0.92),
    ('Two Steps From Hell - Victory(MP3_320K).mp3', 'tsfh-victory.mp3', 240.0, 0.92),
    ('Two Steps From Hell - Blackheart (SkyWorld)(MP3_320K).mp3', 'tsfh-blackheart.mp3', 240.0, 0.92),
    ('Audiomachine - Guardians at the Gate(MP3_320K).mp3', 'audiomachine-guardians-at-the-gate.mp3', 240.0, 0.92),
    ('Max Richter - On The Nature Of Daylight (Official Video)(MP3_320K).mp3', 'max-richter-nature-of-daylight.mp3', 240.0, 0.92),
]


def verify_valid_mp3(path):
    if not os.path.exists(path):
        return False, 0
    size = os.path.getsize(path)
    if size < 200_000:
        return False, size
    with open(path, 'rb') as f:
        head = f.read(16)
    if head[:4] == b'RIFF':
        return False, size
    is_id3 = head[:3] == b'ID3'
    is_mpeg = len(head) >= 2 and head[0] == 0xFF and (head[1] & 0xE0) == 0xE0
    return (is_id3 or is_mpeg), size


def transcode_with_blender_vse(src_path, dst_path, max_sec=240.0, vol=0.90):
    scene = bpy.context.scene
    scene.sequence_editor_clear()
    seq = scene.sequence_editor_create()
    fps = 24
    scene.render.fps = fps
    scene.render.fps_base = 1.0

    strips = seq.strips if hasattr(seq, 'strips') else seq.sequences
    strip = strips.new_sound(name='trk', filepath=src_path, channel=1, frame_start=1)
    total_frames = max(int(fps * 15), int(getattr(strip, 'frame_duration', fps * 180)))
    cap_frames = min(total_frames, int(fps * max_sec))
    strip.frame_final_end = 1 + cap_frames
    strip.volume = vol

    # Gentle fade-in (1.2s) and fade-out (3.5s) keyframes on volume for clean looping/endings
    try:
        strip.volume = 0.05
        strip.keyframe_insert('volume', frame=1)
        strip.volume = vol
        strip.keyframe_insert('volume', frame=min(cap_frames, 1 + int(fps * 1.2)))
        fade_start = max(2, cap_frames - int(fps * 3.5))
        strip.volume = vol
        strip.keyframe_insert('volume', frame=fade_start)
        strip.volume = 0.02
        strip.keyframe_insert('volume', frame=1 + cap_frames)
    except Exception:
        strip.volume = vol

    scene.frame_start = 1
    scene.frame_end = 1 + cap_frames

    tmp_dst = dst_path + '.tmp.mp3'
    if os.path.exists(tmp_dst):
        os.remove(tmp_dst)

    bpy.ops.sound.mixdown(
        filepath=tmp_dst,
        check_existing=False,
        container='MP3',
        codec='MP3',
        bitrate=112,
        accuracy=1024,
        format='F32',
    )
    ok, sz = verify_valid_mp3(tmp_dst)
    if ok:
        shutil.move(tmp_dst, dst_path)
        return True, sz, 'blender_vse_112k'
    if os.path.exists(tmp_dst):
        os.remove(tmp_dst)
    return False, sz, 'mixdown_failed'


def resolve_src_file(name):
    direct = os.path.join(SRC_DIR, name)
    if os.path.exists(direct):
        return direct
    # Fallback Unicode colon / punctuation tolerant lookup
    norm_target = name.lower().replace('：', ':').replace('_', ' ')
    for entry in os.listdir(SRC_DIR):
        if entry.lower().replace('：', ':').replace('_', ' ') == norm_target:
            return os.path.join(SRC_DIR, entry)
    raise FileNotFoundError(f'Source audio file not found: {name}')


def process_batch():
    print('=== 1. Fixing 3 Ambience Files in assets/audio/ambience/ ===')
    for src_name, dst_path, cap_sec, vol in AMBIENCE_JOBS:
        src_path = resolve_src_file(src_name)
        ok, sz, mode = transcode_with_blender_vse(src_path, dst_path, cap_sec, vol)
        if not ok:
            shutil.copy2(src_path, dst_path)
            ok, sz = verify_valid_mp3(dst_path)
            mode = 'direct_copy_fallback'
        print(f'  AMBIENCE {os.path.basename(dst_path)}: ok={ok} size={sz:,} B ({mode})')
        if not ok:
            raise RuntimeError(f'Failed valid MP3 generation for {dst_path}')

    print('=== 2. Integrating 24 Curated Soundtrack Tracks into assets/songs/ ===')
    for src_name, dst_slug, cap_sec, vol in SONG_JOBS:
        src_path = resolve_src_file(src_name)
        dst_path = os.path.join(SONGS_DIR, dst_slug)
        if verify_valid_mp3(dst_path)[0] and os.path.getsize(dst_path) < 10_000_000:
            ok, sz = verify_valid_mp3(dst_path)
            print(f'  SONG {dst_slug}: cached size={sz:,} B')
            continue
        ok, sz, mode = transcode_with_blender_vse(src_path, dst_path, cap_sec, vol)
        if not ok:
            if os.path.getsize(src_path) <= 16_000_000:
                shutil.copy2(src_path, dst_path)
                ok, sz = verify_valid_mp3(dst_path)
                mode = 'direct_copy_fallback'
            else:
                raise RuntimeError(f'Failed compact transcode for oversized track: {src_name}')
        print(f'  SONG {dst_slug}: ok={ok} size={sz:,} B ({mode})')

    with open(MANIFEST_PATH, 'r', encoding='utf-8') as f:
        manifest = json.load(f)
    amb_notes = {
        'mountain-blizzard': ('Jeremy Soule - Secunda (Winter Night Watch & Mountain Domain Ambience)', 'curated_new_songs_mp3'),
        'blackfen-marsh': ('The Witcher 3 - Ladies of the Woods (Blackfen Marsh & Moorland Ambience)', 'curated_new_songs_mp3'),
        'great-hall-hearth': ('The European Court (Great Hall Council & Hearth Ambience)', 'curated_new_songs_mp3'),
    }
    for key, (label, src_tag) in amb_notes.items():
        if key in manifest.get('ambience', {}):
            manifest['ambience'][key]['line'] = label
            manifest['ambience'][key]['source'] = src_tag
    manifest['version'] = '3.3.0'
    with open(MANIFEST_PATH, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)
        f.write('\n')
    print('=== AUDIO INTEGRATION COMPLETE ===')


if __name__ == '__main__':
    process_batch()
