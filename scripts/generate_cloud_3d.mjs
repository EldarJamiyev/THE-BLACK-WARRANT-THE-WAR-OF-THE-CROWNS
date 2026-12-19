#!/usr/bin/env node
/**
 * Zero-Dependency Cloud AI 3D Base-Mesh Generator (scripts/generate_cloud_3d.mjs)
 *
 * Strictly obeys ALLOW_LAN=0 and ALLOW_LOCAL_LLM=0 (cloud HTTPS allowlist only).
 * Failover chain using existing .env keys (never logs or commits secrets):
 *   1. FAL_KEY -> fal-ai/trellis (single or multi-view) / fal-ai/hunyuan3d/v2
 *   2. REPLICATE_API_TOKEN -> firtoz/trellis
 *   3. HF_TOKEN -> Hugging Face Inference fallback
 *
 * Usage:
 *   node scripts/generate_cloud_3d.mjs --image assets/showcase/refs/blackthorne-ref-front.jpg --out scratch/raw_3d/blackthorne.glb
 *   node scripts/generate_cloud_3d.mjs --images ref1.jpg,ref2.jpg,ref3.jpg,ref4.jpg --out scratch/raw_3d/blackthorne.glb
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

if (process.env.BW_ENABLE_LEGACY_PAID_3D !== '1') {
  console.error('Legacy paid cloud generation is disabled. Set BW_ENABLE_LEGACY_PAID_3D=1 for this process to opt in explicitly.');
  process.exit(2);
}

const ALLOWED_CLOUD_3D_HOSTS = new Set([
  'queue.fal.run',
  'fal.run',
  'v3.fal.media',
  'v3b.fal.media',
  'fal.media',
  'storage.googleapis.com',
  'api.replicate.com',
  'replicate.delivery',
  'pbxt.replicate.delivery',
  'router.huggingface.co',
  'api-inference.huggingface.co',
  'huggingface.co',
]);

function assertSafeCloudUrl(rawUrl) {
  const u = new URL(rawUrl);
  if (u.protocol !== 'https:') throw new Error(`Blocked non-HTTPS URL: ${u.protocol}`);
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.') || host.startsWith('10.')) {
    throw new Error(`Blocked local/LAN host under ALLOW_LAN=0: ${host}`);
  }
  const allowed = ALLOWED_CLOUD_3D_HOSTS.has(host)
    || host.endsWith('.fal.media')
    || host.endsWith('.fal.run')
    || host.endsWith('.replicate.delivery')
    || host.endsWith('.huggingface.co')
    || host.endsWith('.hf.co')
    || host.endsWith('.hf.space')
    || host.endsWith('.r2.cloudflarestorage.com');
  if (!allowed) {
    throw new Error(`Host not in cloud 3D allowlist: ${host}`);
  }
  return u.toString();
}

function loadEnv() {
  const env = { ...process.env };
  for (const name of ['.env.local', '.env']) {
    const full = path.join(ROOT, name);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
      const idx = trimmed.indexOf('=');
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (key && val && !env[key]) env[key] = val;
    }
  }
  return env;
}

function parseArgs(argv) {
  const out = { images: [], out: '', provider: 'auto', model: 'trellis', timeoutSec: 360 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--image' && argv[i + 1]) out.images.push(argv[++i]);
    else if (a === '--images' && argv[i + 1]) out.images.push(...argv[++i].split(',').map(s => s.trim()).filter(Boolean));
    else if (a === '--out' && argv[i + 1]) out.out = argv[++i];
    else if (a === '--provider' && argv[i + 1]) out.provider = argv[++i];
    else if (a === '--model' && argv[i + 1]) out.model = argv[++i];
    else if (a === '--timeout' && argv[i + 1]) out.timeoutSec = Number(argv[++i]) || 360;
  }
  if (!out.out) throw new Error('Missing --out <path.glb>');
  if (out.images.length === 0) throw new Error('Provide --image <path> or --images <p1,p2,...>');
  return out;
}

function fileToDataUri(filePath) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(ROOT, filePath);
  if (!fs.existsSync(abs)) throw new Error(`Reference image not found: ${abs}`);
  const ext = path.extname(abs).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  const b64 = fs.readFileSync(abs).toString('base64');
  return `data:${mime};base64,${b64}`;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function verifyGlbBuffer(buf, sourceLabel) {
  if (!buf || buf.length < 64) {
    throw new Error(`${sourceLabel}: downloaded GLB too small (${buf?.length || 0} bytes)`);
  }
  const magic = buf.subarray(0, 4).toString('ascii');
  if (magic !== 'glTF') {
    throw new Error(`${sourceLabel}: invalid GLB magic header "${magic}" (expected "glTF")`);
  }
}

async function downloadGlb(url, outPath, label) {
  const safeUrl = assertSafeCloudUrl(url);
  const res = await fetch(safeUrl);
  if (!res.ok) throw new Error(`${label}: download failed HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  verifyGlbBuffer(buf, label);
  const absOut = path.isAbsolute(outPath) ? outPath : path.resolve(ROOT, outPath);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  fs.writeFileSync(absOut, buf);
  return { outPath: absOut, bytes: buf.length };
}

async function runFal3D({ images, model, apiKey, timeoutSec }) {
  const dataUris = images.map(fileToDataUri);
  const isMulti = dataUris.length > 1 && model === 'trellis';
  const endpoint = model === 'hunyuan3d'
    ? 'https://queue.fal.run/fal-ai/hunyuan3d/v2'
    : (isMulti ? 'https://queue.fal.run/fal-ai/trellis/multi' : 'https://queue.fal.run/fal-ai/trellis');

  const payload = model === 'hunyuan3d'
    ? { input_image_url: dataUris[0], textured_mesh: true }
    : (isMulti
      ? { image_urls: dataUris, texture_size: 2048, mesh_simplify: 0.95, ss_sampling_steps: 24, slat_sampling_steps: 24 }
      : { image_url: dataUris[0], texture_size: 2048, mesh_simplify: 0.95, ss_sampling_steps: 24, slat_sampling_steps: 24 });

  console.log(`[cloud-3d] Submitting to ${endpoint} (${dataUris.length} view${dataUris.length > 1 ? 's' : ''})...`);
  const submitRes = await fetch(assertSafeCloudUrl(endpoint), {
    method: 'POST',
    headers: {
      Authorization: `Key ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!submitRes.ok) {
    const errTxt = (await submitRes.text()).slice(0, 300);
    throw new Error(`fal.ai submit failed HTTP ${submitRes.status}: ${errTxt}`);
  }
  const job = await submitRes.json();
  if (job?.model_mesh?.url) return job.model_mesh.url;

  const statusUrl = job.status_url;
  const responseUrl = job.response_url;
  if (!statusUrl || !responseUrl) {
    throw new Error(`fal.ai unexpected queue response: ${JSON.stringify(job).slice(0, 240)}`);
  }

  const deadline = Date.now() + timeoutSec * 1000;
  while (Date.now() < deadline) {
    await sleep(4000);
    const stRes = await fetch(assertSafeCloudUrl(statusUrl), {
      headers: { Authorization: `Key ${apiKey}` },
    });
    if (!stRes.ok) continue;
    const st = await stRes.json();
    if (st.status === 'COMPLETED') {
      const finRes = await fetch(assertSafeCloudUrl(responseUrl), {
        headers: { Authorization: `Key ${apiKey}` },
      });
      if (!finRes.ok) throw new Error(`fal.ai result fetch HTTP ${finRes.status}`);
      const fin = await finRes.json();
      const glbUrl = fin?.model_mesh?.url || fin?.glb_file?.url || fin?.mesh?.url;
      if (!glbUrl) throw new Error(`fal.ai completed without model_mesh.url: ${JSON.stringify(fin).slice(0, 240)}`);
      return glbUrl;
    }
    if (st.status === 'FAILED') {
      throw new Error(`fal.ai job FAILED: ${JSON.stringify(st).slice(0, 240)}`);
    }
  }
  throw new Error(`fal.ai timed out after ${timeoutSec}s`);
}

async function runReplicateTrellis({ images, apiToken, timeoutSec }) {
  const dataUris = images.map(fileToDataUri);
  // Fetch latest version hash for firtoz/trellis dynamically
  const metaRes = await fetch(assertSafeCloudUrl('https://api.replicate.com/v1/models/firtoz/trellis'), {
    headers: { Authorization: `Bearer ${apiToken}` },
  });
  if (!metaRes.ok) throw new Error(`Replicate model lookup failed HTTP ${metaRes.status}`);
  const meta = await metaRes.json();
  const versionId = meta?.latest_version?.id;
  if (!versionId) throw new Error('Replicate firtoz/trellis missing latest_version.id');

  const endpoint = 'https://api.replicate.com/v1/predictions';
  console.log(`[cloud-3d] Submitting failover job to Replicate TRELLIS (${dataUris.length} view${dataUris.length > 1 ? 's' : ''})...`);
  const res = await fetch(assertSafeCloudUrl(endpoint), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      version: versionId,
      input: {
        images: dataUris,
        texture_size: 2048,
        mesh_simplify: 0.95,
        generate_model: true,
        save_gaussian_ply: false,
      },
    }),
  });
  if (!res.ok) {
    const errTxt = (await res.text()).slice(0, 300);
    throw new Error(`Replicate submit failed HTTP ${res.status}: ${errTxt}`);
  }
  const pred = await res.json();
  const pollUrl = pred?.urls?.get;
  if (!pollUrl) throw new Error('Replicate missing poll URL');

  const deadline = Date.now() + timeoutSec * 1000;
  while (Date.now() < deadline) {
    await sleep(4500);
    const pRes = await fetch(assertSafeCloudUrl(pollUrl), {
      headers: { Authorization: `Bearer ${apiToken}` },
    });
    if (!pRes.ok) continue;
    const st = await pRes.json();
    if (st.status === 'succeeded') {
      const glbUrl = st?.output?.model_file || (Array.isArray(st?.output) ? st.output.find(u => String(u).endsWith('.glb')) : null);
      if (!glbUrl) throw new Error(`Replicate succeeded without GLB URL: ${JSON.stringify(st.output).slice(0, 240)}`);
      return glbUrl;
    }
    if (st.status === 'failed' || st.status === 'canceled') {
      throw new Error(`Replicate job ${st.status}: ${st.error || 'unknown'}`);
    }
  }
  throw new Error(`Replicate timed out after ${timeoutSec}s`);
}

async function uploadToHfGradio(spaceBase, filePath, hfToken) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(ROOT, filePath);
  const bytes = fs.readFileSync(abs);
  const ext = path.extname(abs).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  const form = new FormData();
  form.append('files', new Blob([bytes], { type: mime }), path.basename(abs));
  const upRes = await fetch(assertSafeCloudUrl(`${spaceBase}/gradio_api/upload`), {
    method: 'POST',
    headers: { Authorization: `Bearer ${hfToken}` },
    body: form,
  });
  if (!upRes.ok) throw new Error(`HF upload failed HTTP ${upRes.status}: ${(await upRes.text()).slice(0, 200)}`);
  const uploaded = await upRes.json();
  if (!Array.isArray(uploaded) || !uploaded[0]) throw new Error('HF upload returned empty list');
  return {
    path: uploaded[0],
    url: `${spaceBase}/gradio_api/file=${uploaded[0]}`,
    orig_name: path.basename(abs),
    mime_type: mime,
    meta: { _type: 'gradio.FileData' },
  };
}

async function callGradioEndpoint(spaceBase, endpoint, dataArray, hfToken, timeoutSec) {
  const callRes = await fetch(assertSafeCloudUrl(`${spaceBase}/gradio_api/call/${endpoint}`), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${hfToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ data: dataArray }),
  });
  if (!callRes.ok) {
    throw new Error(`Gradio /${endpoint} submit failed HTTP ${callRes.status}: ${(await callRes.text()).slice(0, 240)}`);
  }
  const { event_id: eventId } = await callRes.json();
  if (!eventId) throw new Error(`Gradio /${endpoint} missing event_id`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutSec * 1000);
  try {
    const sseRes = await fetch(assertSafeCloudUrl(`${spaceBase}/gradio_api/call/${endpoint}/${eventId}`), {
      headers: { Authorization: `Bearer ${hfToken}` },
      signal: controller.signal,
    });
    if (!sseRes.ok) throw new Error(`Gradio /${endpoint} SSE HTTP ${sseRes.status}`);
    const sseText = await sseRes.text();
    let eventName = '';
    for (const line of sseText.split(/\r?\n/)) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      if (line.startsWith('data:')) {
        const raw = line.slice(5).trim();
        if (eventName === 'error') throw new Error(`Gradio /${endpoint} error: ${raw.slice(0, 300)}`);
        if (eventName === 'complete') return JSON.parse(raw);
      }
    }
    throw new Error(`Gradio /${endpoint} stream ended without complete: ${sseText.slice(0, 260)}`);
  } finally {
    clearTimeout(timer);
  }
}

function findGlbInGradioOutput(node, spaceBase) {
  if (!node) return null;
  if (typeof node === 'string' && node.toLowerCase().includes('.glb')) {
    return node.startsWith('http') ? node : `${spaceBase}/gradio_api/file=${node}`;
  }
  if (typeof node === 'object') {
    if (typeof node.url === 'string' && node.url.toLowerCase().includes('.glb')) return node.url;
    if (typeof node.path === 'string' && node.path.toLowerCase().includes('.glb')) {
      return `${spaceBase}/gradio_api/file=${node.path}`;
    }
    for (const v of Object.values(node)) {
      const hit = findGlbInGradioOutput(v, spaceBase);
      if (hit) return hit;
    }
  }
  return null;
}

async function runHfTrellisSpace({ images, hfToken, timeoutSec }) {
  // Primary HF backend: Microsoft TRELLIS.2 (native high-detail PBR GLB)
  const trellis2Base = 'https://microsoft-trellis-2.hf.space';
  try {
    console.log('[cloud-3d] Uploading hero reference to Hugging Face Microsoft TRELLIS.2...');
    const rawFd = await uploadToHfGradio(trellis2Base, images[0], hfToken);
    console.log('[cloud-3d] Preprocessing silhouette on TRELLIS.2...');
    const preOut = await callGradioEndpoint(trellis2Base, 'preprocess_image', [rawFd], hfToken, 90);
    const preImg = Array.isArray(preOut) ? preOut[0] : preOut;
    console.log('[cloud-3d] Generating high-detail PBR GLB on TRELLIS.2 (resolution=1024, texture=2048)...');
    const genOut = await callGradioEndpoint(
      trellis2Base,
      'generate_glb',
      [preImg, 42, '1024', 7.5, 0.7, 12, 5, 7.5, 0.5, 12, 3, 1, 0, 12, 3, 150000, 2048],
      hfToken,
      timeoutSec
    );
    const glbUrl = findGlbInGradioOutput(genOut, trellis2Base);
    if (glbUrl) return glbUrl;
    throw new Error(`TRELLIS.2 returned no GLB link: ${JSON.stringify(genOut).slice(0, 220)}`);
  } catch (err) {
    console.warn(`[cloud-3d] Microsoft TRELLIS.2 failed (${err.message}); failing over to trellis-community/TRELLIS...`);
  }

  // Secondary HF backend: trellis-community/TRELLIS
  const spaceBase = 'https://trellis-community-trellis.hf.space';
  console.log(`[cloud-3d] Uploading view to ${spaceBase}...`);
  const rawFd = await uploadToHfGradio(spaceBase, images[0], hfToken);
  const preOut = await callGradioEndpoint(spaceBase, 'preprocess_image', [rawFd], hfToken, 90);
  const preImg = Array.isArray(preOut) ? preOut[0] : preOut;
  console.log('[cloud-3d] Generating GLB on trellis-community/TRELLIS...');
  const genOut = await callGradioEndpoint(
    spaceBase,
    'generate_and_extract_glb',
    [preImg, [], 42, 7.5, 12, 3.0, 12, 'stochastic', 0.95, 1024],
    hfToken,
    timeoutSec
  );
  const glbUrl = findGlbInGradioOutput(genOut, spaceBase);
  if (!glbUrl) throw new Error(`HF TRELLIS completed without GLB link: ${JSON.stringify(genOut).slice(0, 260)}`);
  return glbUrl;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const env = loadEnv();
  const providers = args.provider === 'auto'
    ? ['fal', 'replicate', 'hf']
    : [args.provider];

  const errors = [];
  for (const prov of providers) {
    try {
      if (prov === 'fal') {
        if (!env.FAL_KEY) throw new Error('FAL_KEY missing in .env');
        const glbUrl = await runFal3D({
          images: args.images,
          model: args.model,
          apiKey: env.FAL_KEY,
          timeoutSec: args.timeoutSec,
        });
        const saved = await downloadGlb(glbUrl, args.out, 'fal.ai');
        console.log(`SUCCESS [fal.ai/${args.model}]: Saved ${(saved.bytes / (1024 * 1024)).toFixed(2)} MB GLB -> ${saved.outPath}`);
        return;
      }
      if (prov === 'replicate') {
        if (!env.REPLICATE_API_TOKEN) throw new Error('REPLICATE_API_TOKEN missing in .env');
        const glbUrl = await runReplicateTrellis({
          images: args.images,
          apiToken: env.REPLICATE_API_TOKEN,
          timeoutSec: args.timeoutSec,
        });
        const saved = await downloadGlb(glbUrl, args.out, 'replicate');
        console.log(`SUCCESS [replicate/trellis]: Saved ${(saved.bytes / (1024 * 1024)).toFixed(2)} MB GLB -> ${saved.outPath}`);
        return;
      }
      if (prov === 'hf') {
        if (!env.HF_TOKEN) throw new Error('HF_TOKEN missing in .env');
        const glbUrl = await runHfTrellisSpace({
          images: args.images,
          hfToken: env.HF_TOKEN,
          timeoutSec: args.timeoutSec,
        });
        const saved = await downloadGlb(glbUrl, args.out, 'hf-trellis');
        console.log(`SUCCESS [hf/trellis]: Saved ${(saved.bytes / (1024 * 1024)).toFixed(2)} MB GLB -> ${saved.outPath}`);
        return;
      }
    } catch (err) {
      console.error(`[cloud-3d] Provider "${prov}" failed: ${err.message}`);
      errors.push(`${prov}: ${err.message}`);
    }
  }
  throw new Error(`All cloud 3D providers failed:\n  - ${errors.join('\n  - ')}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
