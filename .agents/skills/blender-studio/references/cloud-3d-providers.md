# Cloud AI 3D Provider Failover & Multi-View Guide

Strict security invariant: `ALLOW_LAN=0`, `ALLOW_LOCAL_LLM=0`. Never call localhost/LAN inference hosts or log/commit API keys.

## Failover Chain (`scripts/generate_cloud_3d.mjs`)
1. **Blender MCP `generate_3d` (Live Interactive Session)**: First choice when user is watching in Blender UI (`provider="auto"`, `quality="high"`).
2. **Primary CLI (`FAL_KEY`)**:
   - Multi-view or single-image Image-to-3D: `https://queue.fal.run/fal-ai/trellis` (supports single `image_url` or multi-view `image_urls` from Nano Banana 3 studio elevations!) and `https://queue.fal.run/fal-ai/hunyuan3d/v2` (`input_image_url`, textured mesh GLB).
   - Local images are uploaded as base64 data URIs or fal storage upload so zero third-party hosting is required.
3. **Secondary CLI (`REPLICATE_API_TOKEN`)**:
   - Replicate TRELLIS (`firtoz/trellis`) via `https://api.replicate.com/v1/models/firtoz/trellis/predictions` with polling until `succeeded` and GLB download.
4. **Tertiary CLI (`HF_TOKEN`)**:
   - Hugging Face Inference / Gradio Space endpoint fallback when fal/Replicate are rate-limited.

## Optimal Prompting & Reference Workflow (BATHYS + Black Warrant Standard)
- For hero architecture & landmarks: generate clean studio-isolated reference elevation(s) via Nano Banana 3 first (`assets/showcase/refs/`), then pass `--image` / `--images` to `generate_cloud_3d.mjs`.
- For organic props (black pine, frost heather brazier, mossy cairn, runic basalt pillar): pass clean studio reference plate or crisp single-object image so the AI mesh matches *The Black Warrant*'s gritty medieval dark-basalt northern aesthetic.
