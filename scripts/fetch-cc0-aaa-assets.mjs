#!/usr/bin/env node
/**
 * Fetches verified CC0 1K/2K PBR texture maps (Albedo, OpenGL Normal, Roughness),
 * Nordic Dawn HDRI skybox, and CC0 3D props (boulders, barrels, crates, medieval props)
 * from Poly Haven's official public CC0 API into black_warrant_godot/assets/.
 * Zero external npm dependencies (Node 20+ built-in fetch).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PBR_DIR = path.join(ROOT, 'black_warrant_godot', 'assets', 'pbr');
const HDRI_DIR = path.join(ROOT, 'black_warrant_godot', 'assets', 'hdri');
const PROPS_DIR = path.join(ROOT, 'black_warrant_godot', 'assets', 'models', 'props');

fs.mkdirSync(PBR_DIR, { recursive: true });
fs.mkdirSync(HDRI_DIR, { recursive: true });
fs.mkdirSync(PROPS_DIR, { recursive: true });

const HEADERS = { 'User-Agent': 'TheBlackWarrant-Godot48-CC0-AssetPipeline/1.0' };

async function fetchJson(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function downloadFile(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 2048) {
    return 'cached';
  }
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  return `${(buf.length / 1024).toFixed(0)} KB`;
}

// Curated Poly Haven CC0 PBR texture sets (1K JPG = fast, crisp, VRAM-friendly)
const PBR_SETS = [
  { slug: 'granite_cliff', candidates: ['rock_wall_10', 'cliff_side', 'rock_06', 'rocks_ground_01'] },
  { slug: 'alpine_snow', candidates: ['snow_02', 'snow_03', 'snow_01'] },
  { slug: 'meadow_grass', candidates: ['aerial_grass_rock', 'coast_sand_rocks_02', 'forest_leaves_02'] },
  { slug: 'wet_mud', candidates: ['mud_forest', 'brown_mud_02', 'aerial_mud_1'] },
  { slug: 'castle_stone', candidates: ['stone_wall', 'castle_brick_02_red', 'medieval_blocks_05', 'medieval_wall_01'] },
  { slug: 'slate_floor', candidates: ['cobblestone_floor_08', 'stone_tiles_02', 'slate_floor'] },
  { slug: 'dark_oak', candidates: ['dark_wood', 'wood_planks_dirt', 'bark_brown_02'] },
  { slug: 'wool_fabric', candidates: ['fabric_pattern_07', 'denim_fabric', 'velour_velvet', 'red_fabric'] },
  { slug: 'forged_steel', candidates: ['metal_plate', 'rusty_metal_02', 'scratched_metal_01', 'iron_plate'] },
];

async function fetchPbrSet(set) {
  for (const id of set.candidates) {
    try {
      const files = await fetchJson(`https://api.polyhaven.com/files/${id}`);
      const outDir = path.join(PBR_DIR, set.slug);
      fs.mkdirSync(outDir, { recursive: true });
      const maps = [
        { key: 'Diffuse', out: 'albedo.jpg' },
        { key: 'nor_gl', out: 'normal.jpg' },
        { key: 'Rough', out: 'roughness.jpg' },
      ];
      let got = 0;
      for (const m of maps) {
        const entry = files[m.key]?.['1k']?.jpg || files[m.key]?.['2k']?.jpg;
        if (entry?.url) {
          const st = await downloadFile(entry.url, path.join(outDir, m.out));
          got++;
          console.log(`  [PBR] ${set.slug}/${m.out} <- ${id} (${st})`);
        }
      }
      if (got >= 2) return id;
    } catch {
      // try next candidate
    }
  }
  console.warn(`  [WARN] Could not fetch PBR set ${set.slug}`);
  return null;
}

async function fetchHdri() {
  const candidates = ['kloofendal_48d_partly_cloudy_puresky', 'overcast_soil_puresky', 'drakensberg_solitary_mountain_puresky', 'snowy_hillside'];
  for (const id of candidates) {
    try {
      const files = await fetchJson(`https://api.polyhaven.com/files/${id}`);
      const hdr = files.hdri?.['2k']?.hdr || files.hdri?.['1k']?.hdr || files.hdri?.['2k']?.exr;
      if (hdr?.url) {
        const ext = hdr.url.endsWith('.exr') ? 'exr' : 'hdr';
        const dest = path.join(HDRI_DIR, `nordic_dawn.${ext}`);
        const st = await downloadFile(hdr.url, dest);
        console.log(`  [HDRI] nordic_dawn.${ext} <- ${id} (${st})`);
        return id;
      }
    } catch {
      // next
    }
  }
  return null;
}

async function fetchPolyHavenProps() {
  // Download clean lightweight CC0 GLB props (boulders, barrels, crates, pine/rock) with embedded textures via gltf/glb
  const propSpecs = [
    { slug: 'prop_boulder', candidates: ['boulder_01', 'namaqualand_boulder_02', 'rock_boulder_dry_01'] },
    { slug: 'prop_barrel', candidates: ['wine_barrel_01', 'wooden_barrel_01', 'barrel_01'] },
    { slug: 'prop_crate', candidates: ['wooden_crate_01', 'wooden_crate_02', 'crate_01'] },
    { slug: 'prop_candle', candidates: ['brass_candleholders', 'vintage_oil_lamp', 'lantern_01'] },
  ];
  const downloaded = [];
  for (const spec of propSpecs) {
    for (const id of spec.candidates) {
      try {
        const files = await fetchJson(`https://api.polyhaven.com/files/${id}`);
        const gltf = files.gltf?.['1k']?.gltf;
        if (!gltf?.url) continue;
        const propDir = path.join(PROPS_DIR, spec.slug);
        fs.mkdirSync(propDir, { recursive: true });
        await downloadFile(gltf.url, path.join(propDir, `${spec.slug}.gltf`));
        if (gltf.include) {
          for (const [relPath, info] of Object.entries(gltf.include)) {
            if (info?.url) {
              await downloadFile(info.url, path.join(propDir, relPath));
            }
          }
        }
        console.log(`  [PROP] ${spec.slug} <- ${id} (CC0 Poly Haven)`);
        downloaded.push({ slug: spec.slug, id });
        break;
      } catch {
        // try next
      }
    }
  }
  return downloaded;
}

async function main() {
  console.log('=== Fetching CC0 Poly Haven PBR Maps, Nordic HDRI & 3D Props ===');
  const results = { pbr: {}, hdri: null, props: [] };
  for (const s of PBR_SETS) {
    results.pbr[s.slug] = await fetchPbrSet(s);
  }
  results.hdri = await fetchHdri();
  results.props = await fetchPolyHavenProps();
  fs.writeFileSync(path.join(PBR_DIR, 'cc0_manifest.json'), JSON.stringify(results, null, 2));
  console.log('=== CC0 Asset Fetch Complete ===');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
