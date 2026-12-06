/**
 * Offline Tripo3D Hero Landmark Fetcher (scripts/fetch-tripo-landmarks.mjs)
 * Reads TRIPO_API_KEY from .env (never logs keys) and caches 3 sculpted .glb hero models
 * into session scratch/blender-cache/ for offline Blender 5.3 2D sprite baking.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');
const CACHE_DIR = process.env.BW_TRIPO_CACHE
  || 'C:/Users/eldar/.gemini/antigravity/brain/96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3/scratch/blender-cache';

fs.mkdirSync(CACHE_DIR, { recursive: true });

function readEnvKey(keyName) {
  if (process.env[keyName]) return process.env[keyName].trim();
  if (!fs.existsSync(ENV_PATH)) return '';
  const raw = fs.readFileSync(ENV_PATH, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    if (k === keyName) {
      return trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    }
  }
  return '';
}

const LANDMARKS = [
  {
    id: 'blackthorne-keep',
    prompt: 'High medieval alpine basalt mountain fortress citadel miniature, Blackthorne Keep, tall central stone keep with four corner crenellated turrets, dark slate hipped roofs, fortified portcullis gatehouse, stone plinth base, strategy game map piece, crisp architectural detail, realistic PBR stone and iron'
  },
  {
    id: 'imperial-capital',
    prompt: 'Monumental medieval walled capital city Valedorn strategy map miniature, grand gilded domed cathedral citadel surrounded by stone curtain walls, crenellated bastion towers, terracotta roofs, sculpted stone plinth base, Crusader Kings style tabletop map asset, crisp architecture'
  },
  {
    id: 'ancient-ruin',
    prompt: 'Ancient shattered dark obsidian fortress ruin on craggy rock plinth, Hollow Crown Citadel miniature, jagged broken gothic basalt arches, crooked obsidian spires, cracked stone crown monolith ring, dark fantasy strategy map miniature, weathered basalt PBR texture'
  }
];

async function generateOne(apiKey, spec) {
  const outPath = path.join(CACHE_DIR, `${spec.id}.glb`);
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 15000) {
    console.log(`[Tripo] Cached ${spec.id}.glb (${fs.statSync(outPath).size} B) — skipping API call.`);
    return { id: spec.id, ok: true, cached: true, path: outPath };
  }

  const createResp = await fetch('https://api.tripo3d.ai/v2/openapi/task', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      type: 'text_to_model',
      prompt: spec.prompt
    })
  });

  const createJson = await createResp.json().catch(() => ({}));
  const taskId = createJson?.data?.task_id;
  if (!createResp.ok || !taskId) {
    return {
      id: spec.id,
      ok: false,
      error: `Create failed (HTTP ${createResp.status}): ${createJson?.message || JSON.stringify(createJson)}`
    };
  }
  console.log(`[Tripo] Submitted ${spec.id} -> task ${taskId}`);

  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 4000));
    const pollResp = await fetch(`https://api.tripo3d.ai/v2/openapi/task/${taskId}`, {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    const pollJson = await pollResp.json().catch(() => ({}));
    const status = pollJson?.data?.status;
    if (status === 'success') {
      const url = pollJson?.data?.output?.pbr_model || pollJson?.data?.output?.model;
      if (!url) {
        return { id: spec.id, ok: false, error: 'Succeeded without model URL in output.' };
      }
      const dlResp = await fetch(url);
      if (!dlResp.ok) {
        return { id: spec.id, ok: false, error: `GLB download HTTP ${dlResp.status}` };
      }
      const buf = Buffer.from(await dlResp.arrayBuffer());
      fs.writeFileSync(outPath, buf);
      console.log(`[Tripo] Saved ${spec.id}.glb (${buf.byteLength} B)`);
      return { id: spec.id, ok: true, path: outPath };
    }
    if (status === 'failed' || status === 'cancelled' || status === 'unknown') {
      return { id: spec.id, ok: false, error: `Task ended with status=${status}` };
    }
  }
  return { id: spec.id, ok: false, error: 'Polling timed out after 180s' };
}

async function main() {
  const apiKey = readEnvKey('TRIPO_API_KEY');
  if (!apiKey) {
    console.log('[Tripo] No TRIPO_API_KEY found in .env; Blender will use 30+ sub-mesh procedural fallback.');
    process.exit(0);
  }
  const results = await Promise.all(LANDMARKS.map(spec => generateOne(apiKey, spec)));
  for (const r of results) {
    if (!r.ok) {
      console.warn(`[Tripo] Fallback enabled for ${r.id}: ${r.error}`);
    }
  }
}

main().catch((err) => {
  console.warn('[Tripo] Unexpected error (procedural fallback active):', err?.message || err);
});
