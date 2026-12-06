---
name: asset-audio-pipeline
description: Manages 2D texture/sprite baking (HF, Fal, Replicate, PixelLab) and offline audio/voice synthesis (ElevenLabs, Freesound, FFmpeg) for The Black Warrant 2D game.
---

# 2D Asset & Audio Pipeline

## Environment Keys (`.env` / `.env.local` — gitignored)
- **2D Images / Sprites**: `HF_TOKEN`, `FAL_KEY`, `REPLICATE_API_TOKEN`, `PIXELLAB_API_KEY`
- **Voices & SFX**: `ELEVENLABS_API_KEY` (fallback: `ELEVENLABS_BACKUP_KEY`), `FREESOUND_CLIENT_ID`, `FREESOUND_API_KEY`
- **LLM Dialogue Proxy**: `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`

## Rules
1. **Strictly Zero-3D**: Never generate or import 3D meshes/GLB/OBJ. Keep `TRIPO_API_KEY` and `SKETCHFAB_API_KEY` unused.
2. **Protect `assets/art/`**: Never overwrite or delete the 52 canonical JPG files listed in `assets/art/manifest.json`.
3. **Offline Guarantee**: Every baked asset (`assets/textures/`, `assets/sprites/`, `assets/audio/`) must have a valid manifest entry and deterministic fallback so the game runs with 0 HTTP 404s offline.
4. **Post-Processing**: When `ffmpeg` is installed, normalize/compress baked audio to web-ready MP3/OGG (`-ar 22050 -ac 1 -b:a 64k`) and check file sizes stay lightweight for GitHub Pages.
5. **Run Bakers**:
   - `node scripts/bake-2d-assets.mjs`
   - `node scripts/bake-audio.mjs`
