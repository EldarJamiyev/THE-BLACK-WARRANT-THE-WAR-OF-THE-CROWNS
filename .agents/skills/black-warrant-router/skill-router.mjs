#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..', '..', '..');

const PASSIVE_SKILLS = Object.freeze(['context-token-optimization', 'repo-map']);
export const DESIGN_FIRST_SKILLS = Object.freeze(['game-ui-ux', 'create-game-assets', 'blender-studio', 'blender-rig-auto']);
export const DESIGN_FIRST_INTENT_RE = /\b(nano\s*banana|design|redesign|ui|ux|hud|modal|drawer|theme|layout|screen|interface|blender|bpy|rig|armature|3d|glb|gltf|bake|diorama|sprite|portrait|icon|banner|art|artwork|visual|concept|mockup|great\s*hall|keep)\b/i;
export const MAX_FRONTMATTER_DESC_CHARS = 140;

/**
 * Deduplicated domain routing catalog mapping task intents and file paths
 * to the minimal 1-3 relevant skills, AI_CONTEXT_INDEX.md targets, and gates.
 */
export const SKILL_CATALOG = Object.freeze([
  {
    id: 'godot-4-strict',
    keywords: ['godot', 'gdscript', 'project.godot', 'layer', 'inputmap', 'autoload', 'resource', 'tres', 'shader', 'gdshader', 'audio bus', 'vulkan', 'orphan', 'draw call'],
    pathPatterns: [/^black_warrant_godot\//i, /\.gd$/i, /\.tscn$/i, /\.gdshader$/i],
    contextFiles: ['AGENTS.md', 'black_warrant_godot/ARCHITECTURE.md', 'black_warrant_godot/KNOWLEDGE_BASE.md', 'black_warrant_godot/project.godot'],
    gates: ['npm run lint', 'npm run release:check'],
    reason: 'Strict Godot 4.8 GDScript 2.0 static typing, layers/InputMap/audio buses, and performance budgets'
  },
  {
    id: 'blender-rig-auto',
    keywords: ['rig', 'armature', 'bone', 'weight', 'weapon_socket', 'skinning', 'nla', 'grip_pose', 'rest_pose', 'humanoid', 'bpy'],
    pathPatterns: [/^scripts\/blender_rig_auto\.py$/i, /^black_warrant_godot\/assets\/models\//i],
    contextFiles: ['scripts/blender_rig_auto.py', 'black_warrant_godot/KNOWLEDGE_BASE.md'],
    gates: ['npm run verify:3d'],
    reason: 'Headless Blender 5.3 metric auto-rigging, non-deforming weapon sockets, 4-weight cap, and +Y Up GLB export'
  },
  {
    id: 'godot-socket-grip',
    keywords: ['socket', 'grip', 'boneattachment', 'weaponmount', 'skeleton3d', 'animationtree', 'ragdoll', 'hitbox', 'retarget', 'lookatmodifier'],
    pathPatterns: [/^black_warrant_godot\/src\/components\/weapon_socket/i, /^black_warrant_godot\/tests\/test_socket_grip\.gd$/i],
    contextFiles: ['black_warrant_godot/src/components/weapon_socket_rig.gd', 'black_warrant_godot/tests/test_socket_grip.gd'],
    gates: ['npm run release:check'],
    reason: 'BoneAttachment3D -> GripOffset -> WeaponMount hierarchy, AnimationTree masking, ragdolls, and <0.05m QA'
  },
  {
    id: 'oss-github-miner',
    keywords: ['oss', 'github', 'mine', 'clone', '_ref', 'addon', 'license', 'mit', 'cc0', 'quaternius', 'kenney', 'gut', 'phantom'],
    pathPatterns: [/^scripts\/oss_mine_helper\.mjs$/i, /^black_warrant_godot\/THIRD_PARTY_LICENSES\.md$/i, /^black_warrant_godot\/ADDONS\.md$/i],
    contextFiles: ['scripts/oss_mine_helper.mjs', 'black_warrant_godot/THIRD_PARTY_LICENSES.md', 'black_warrant_godot/ADDONS.md'],
    gates: ['npm run release:check'],
    reason: 'Isolated ../_ref/ MIT/Apache-2.0/BSD/CC0 mining, minimal Godot 4.x extraction, attribution, and cleanup'
  },
  {
    id: 'godot-combat-controller',
    keywords: ['controller', 'characterbody3d', 'springarm', 'keep', 'great hall', 'coyote', 'stair', 'crouch', 'melee', 'crossbow', 'hitstop', 'attacktoken', 'vfxpool', 'hitflash'],
    pathPatterns: [/^black_warrant_godot\/src\/entities\//i, /^black_warrant_godot\/scripts\/battle_3d\.gd$/i],
    contextFiles: ['black_warrant_godot/src/entities/eldar_controller.gd', 'black_warrant_godot/scripts/battle_3d.gd'],
    gates: ['npm run release:check'],
    reason: 'Grounded 3rd-person CharacterBody3D controller, medieval melee/crossbow combat, flanking AI, and pooled VFX'
  },
  {
    id: 'godot-qa-memory',
    keywords: ['gut', 'smoke-test', 'capture-qa', 'knowledge_base', 'scene_map', 'signal_graph', 'export-release', 'benchmark'],
    pathPatterns: [/^black_warrant_godot\/tests\//i, /^black_warrant_godot\/KNOWLEDGE_BASE\.md$/i, /^scripts\/export-godot-release\.mjs$/i],
    contextFiles: ['black_warrant_godot/ARCHITECTURE.md', 'black_warrant_godot/KNOWLEDGE_BASE.md', 'black_warrant_godot/docs/MEGA_RULES_500.md'],
    gates: ['npm run lint', 'npm run release:check'],
    reason: 'GUT unit tests, live --smoke-test & --capture-qa verification, error-memory KB, and release CI'
  },
  {
    id: 'systematic-debugging-tdd',
    keywords: ['bug', 'fix', 'error', 'fail', 'failing', 'regression', 'broken', 'debug', 'test', 'tdd', 'lint', 'crash', 'nan', 'undefined'],
    pathPatterns: [/^tests\//i, /^scripts\/lint-game\.mjs$/i],
    contextFiles: ['AGENTS.md', 'package.json', 'tests/game-simulation.test.mjs'],
    gates: ['npm run lint', 'npm test'],
    reason: 'Root-cause tracing, Red-Green-Refactor tests, and evidence-gated checks'
  },
  {
    id: 'game-ui-ux',
    keywords: ['ui', 'ux', 'hud', 'menu', 'title', 'button', 'drawer', 'modal', 'css', 'layout', 'mobile', 'responsive', 'html', 'artisan', 'theme', 'tooltip', 'scrollbar', 'i18n'],
    pathPatterns: [/^game\.html$/i, /^index\.html$/i, /^game\/.*\.css$/i, /^game\/ui/i, /^game\/main\.js$/i, /^game\/i18n\.js$/i],
    contextFiles: ['game.html', 'game/artisan-theme.css', 'game/game.css', 'game/main.js'],
    gates: ['npm run lint', 'npm test', 'npm run build'],
    reason: 'Pure-2D DOM/HUD layout, responsive anchoring, and Artisan Oak-Brass-Vellum styling'
  },
  {
    id: 'camera-systems',
    keywords: ['camera', 'pan', 'zoom', 'viewport', 'fit-to-world', 'clamp', 'damping', 'scroll'],
    pathPatterns: [/^game\/map-renderer\.js$/i, /^world-map\.js$/i],
    contextFiles: ['game/map-renderer.js', 'world-map.js'],
    gates: ['npm run lint', 'npm test'],
    reason: 'Exponential damping, cursor-anchored zoom, and viewport bounds'
  },
  {
    id: 'performance-optimization',
    keywords: ['fps', 'perf', 'performance', 'stutter', 'lag', 'slow', 'frame', 'canvas', 'offscreen', 'chunk', 'cull', 'cache', 'memory'],
    pathPatterns: [/^game\/map-renderer\.js$/i, /^game\/terrain-baker\.js$/i, /^game\/tactical-battle\.js$/i],
    contextFiles: ['game/map-renderer.js', 'game/terrain-baker.js', 'game/world-scale-manifest.js'],
    gates: ['npm run lint', 'npm test'],
    reason: 'Canvas2D <4 ms frame budget, spatial chunk culling, and OffscreenCanvas caching'
  },
  {
    id: 'narrative-lore-consistency',
    keywords: ['lore', 'canon', 'eldar', 'garamov', 'manuscript', 'chapter', 'story card', 'story-card', 'narrative', 'biography', 'chronicle', 'valedorn', 'aurevannis', 'elector', 'voice', 'character arc'],
    pathPatterns: [/^ELDAR_GARAMOV_CANON\.md$/i, /^WORLD_ATLAS_SEVEN_EMPIRES\.md$/i, /^manuscript\//i, /^docs\/CHARACTER_/i, /^game\/canon-data\.js$/i, /^game\/eldar-sovereign-canon\.js$/i, /^game\/character-literary-canon\.js$/i],
    contextFiles: ['ELDAR_GARAMOV_CANON.md', 'game/canon-data.js', 'WORLD_ATLAS_SEVEN_EMPIRES.md', 'manuscript/README.md'],
    gates: ['npm run lint', 'npm run build'],
    reason: 'Enforces Eldar peak-human 100/100 canon, 1,025 Story Cards, and manuscript boundaries'
  },
  {
    id: 'dialogue-systems',
    keywords: ['dialogue', 'parley', 'npc', 'conversation', 'cognitive', 'vane', 'prompt', 'tts', 'voice', 'memory', 'provenance'],
    pathPatterns: [/^game\/persistent-npc-memory\.js$/i, /^game\/voice-narrator\.js$/i, /^server\.mjs$/i, /^docs\/VANE_/i],
    contextFiles: ['game/eldar-sovereign-canon.js', 'game/persistent-npc-memory.js', 'server.mjs'],
    gates: ['npm run lint', 'npm test'],
    reason: 'Cognitive NPC parley, epistemic privacy, and branching dialogue consistency'
  },
  {
    id: 'game-ai',
    keywords: ['ai', 'polity', 'faction', 'pathfinding', 'astar', 'a*', 'route', 'courier', 'simulation', 'sim', 'economy', 'logistics', 'grain', 'supply', 'behavior tree', 'utility curve', 'blackboard', 'flip-flop', 'decision score'],
    pathPatterns: [/^game\/engine-core\.js$/i, /^game\/economy\.js$/i, /^game\/logistics\.js$/i, /^game\/province-graph\.js$/i, /^game\/political-registry\.js$/i],
    contextFiles: ['game/engine-core.js', 'game/political-registry.js', 'game/province-graph.js'],
    gates: ['npm run lint', 'npm test'],
    reason: '13-polity Utility AI, Blackboard/response curves, A* pathfinding across 1,080 nodes'
  },
  {
    id: 'save-systems',
    keywords: ['save', 'load', 'indexeddb', 'localstorage', 'snapshot', 'migration', 'schema', 'export', 'import', 'annals', 'checksum'],
    pathPatterns: [/^game\/annals-exporter\.js$/i, /^game\/engine-core\.js$/i],
    contextFiles: ['game/engine-core.js', 'game/annals-exporter.js', 'tests/audit-hardening.test.mjs'],
    gates: ['npm run lint', 'npm test'],
    reason: 'Atomic saves, schema v5 migrations, tamper digests, and round-trip integrity'
  },
  {
    id: 'rpg',
    keywords: ['rpg', 'combat', 'battle', 'tactical', 'unit', 'sprite', 'stat', 'trait', 'mastery', 'war-table', 'treaty'],
    pathPatterns: [/^game\/tactical-battle\.js$/i, /^game\/treaty-engine\.js$/i, /^game\/war-council-engine\.js$/i],
    contextFiles: ['game/tactical-battle.js', 'game/treaty-engine.js', 'game/war-council-engine.js'],
    gates: ['npm run lint', 'npm test'],
    reason: 'Grounded tactical combat math, mastery modifiers, and treaty/council rules'
  },
  {
    id: 'create-game-assets',
    keywords: ['art', 'asset', 'portrait', 'webp', 'png', 'jpg', 'svg', 'banner', 'icon', 'sprite', 'manifest', 'texture', 'audio'],
    pathPatterns: [/^assets\//i, /^scripts\/bake-/i, /^scripts\/extract-artisan-sprites\.py$/i],
    contextFiles: ['assets/art/manifest.json', 'assets/sprites/units/manifest.json'],
    gates: ['npm run lint', 'npm run build'],
    reason: 'Hybrid 2D/3D asset manifests and protection of all 240 original artworks'
  },
  {
    id: 'blender-studio',
    keywords: ['blender', 'cycles', 'agx', 'pbr', 'bake', 'relief', '3d', 'glb', 'gltf', '8k', 'mesh', 'trellis', 'hunyuan', 'tripo', 'model', 'uv', 'retopo', 'diorama', 'three', 'webgl', 'showcase'],
    pathPatterns: [/^scripts\/bake-/i, /^scripts\/universal_8k_pipeline\.py$/i, /^scripts\/generate_cloud_3d\.mjs$/i, /^scripts\/blender-/i, /^assets\/models_3d\//i, /^game\/scene3d\//i, /^showcase\.html$/i],
    contextFiles: ['scripts/universal_8k_pipeline.py', 'scripts/generate-local-3d.mjs', 'assets/models_3d/manifest.json'],
    gates: ['npm run lint', 'npm run verify:3d', 'npm run release:check'],
    reason: 'Free-first Sketchfab/Poly Haven -> sequential 8K Blender 5.3 Cycles AgX sanitize/bake/QA & WebGL2 GLB pipeline'
  },
  {
    id: 'architecture-code-quality',
    keywords: ['architecture', 'refactor', 'security', 'server', 'route', 'api', 'module', 'dependency', 'cleanup', 'clean', 'sw.js', 'pwa'],
    pathPatterns: [/^server\.mjs$/i, /^sw\.js$/i, /^package\.json$/i],
    contextFiles: ['AGENTS.md', 'server.mjs', 'package.json'],
    gates: ['npm run lint', 'npm test'],
    reason: 'Zero-dependency ES6 boundaries, 127.0.0.1 server security, and clean modular code'
  },
  {
    id: 'game-docs',
    keywords: ['doc', 'docs', 'readme', 'spec', 'runbook', 'gdd', 'guide', 'index'],
    pathPatterns: [/^docs\//i, /^README\.md$/i, /^AI_CONTEXT_INDEX\.md$/i],
    contextFiles: ['AI_CONTEXT_INDEX.md', 'README.md'],
    gates: ['npm run lint'],
    reason: 'Synchronized design specs and documentation backed by actual code'
  },
  {
    id: 'autonomous-execution-loop',
    keywords: ['autonomous', 'auto', 'end-to-end', 'pipeline', 'orchestrate', 'skill router', 'router', 'workflow', 'git', 'github', 'commit', 'push', 'pull', 'branch', 'pr', 'release', 'ci', 'preflight', 'sync'],
    pathPatterns: [/^\.agents\//i, /^\.github\//i, /^AGENTS\.md$/i, /^GEMINI\.md$/i, /^scripts\/release-preflight\.mjs$/i],
    contextFiles: ['AGENTS.md', 'AI_CONTEXT_INDEX.md', '.agents/skills/black-warrant-router/SKILL.md'],
    gates: ['npm run lint', 'npm test'],
    reason: 'Autonomous skill selection, repo-map retrieval, self-healing verification, secret-scan, and origin main sync'
  },
  {
    id: 'context-token-optimization',
    keywords: ['token', 'context', 'budget', 'compress', 'compact', 'optimize', 'efficient', 'prompt', 'caveman', 'terse'],
    pathPatterns: [/^AI_CONTEXT_INDEX\.md$/i, /^\.agents\/skills\/context-token-optimization\//i],
    contextFiles: ['AI_CONTEXT_INDEX.md', '.agents/skills/context-token-optimization/SKILL.md'],
    gates: ['npm run lint'],
    reason: 'Progressive disclosure, line-range reads, observation masking, and Caveman Lite output brevity'
  },
  {
    id: 'repo-map',
    keywords: ['repo map', 'repomap', 'symbol', 'locate', 'find function', 'find class', 'codebase map', 'navigate'],
    pathPatterns: [/^\.agents\/skills\/repo-map\//i],
    contextFiles: ['AI_CONTEXT_INDEX.md', '.agents/skills/repo-map/SKILL.md'],
    gates: ['npm run lint'],
    reason: 'Zero-dependency JS/MJS symbol and line-number map (read map first, open matching ranges)'
  }
]);

function estimateTokens(text) {
  return Math.max(1, Math.ceil((text || '').length / 4));
}

function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { name: '', description: '' };
  const raw = match[1];
  const nameMatch = raw.match(/^name:\s*(.+)$/m);
  let description = '';
  const descBlock = raw.match(/^description:\s*[|>][-+]?\s*\r?\n((?:[ \t]+.+\r?\n?)+)/m);
  if (descBlock) {
    description = descBlock[1].replace(/^[ \t]+/gm, '').replace(/\r?\n/g, ' ').trim();
  } else {
    const descInline = raw.match(/^description:\s*(.+)$/m);
    if (descInline) {
      description = descInline[1].trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return {
    name: nameMatch ? nameMatch[1].trim() : '',
    description
  };
}

/**
 * Discovers all skills under `.agents/skills/` using progressive metadata (frontmatter + size metrics).
 */
export function listSkills(rootDir = DEFAULT_ROOT) {
  const skillsRoot = path.join(rootDir, '.agents', 'skills');
  if (!fs.existsSync(skillsRoot)) return [];
  const entries = fs.readdirSync(skillsRoot, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const skillFile = path.join(skillsRoot, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) continue;
    const raw = fs.readFileSync(skillFile, 'utf8');
    const fm = parseFrontmatter(raw);
    const lines = raw.split(/\r?\n/).length;
    results.push({
      id: entry.name,
      name: fm.name || entry.name,
      description: fm.description,
      path: `.agents/skills/${entry.name}/SKILL.md`,
      lines,
      bodyTokens: estimateTokens(raw),
      frontmatterTokens: estimateTokens(`${fm.name}\n${fm.description}`)
    });
  }
  return results.sort((a, b) => a.id.localeCompare(b.id));
}

function countKeywordHits(textLower, keywords) {
  let score = 0;
  const matched = [];
  for (const kw of keywords) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9_])${escaped}([^a-z0-9_]|$)`, 'i');
    if (regex.test(textLower)) {
      score += kw.includes(' ') ? 4 : 3;
      matched.push(kw);
    }
  }
  return { score, matched };
}

function countFileHits(files, patterns) {
  let score = 0;
  const matched = [];
  for (const file of files) {
    const norm = String(file).replace(/\\/g, '/').replace(/^\.\//, '');
    for (const pat of patterns) {
      if (pat.test(norm)) {
        score += 6;
        matched.push(norm);
        break;
      }
    }
  }
  return { score, matched };
}

/**
 * Intelligently selects 1..maxSkills relevant skills while keeping passive token-saving
 * protocols (`context-token-optimization`, `repo-map`) active without consuming primary slots.
 */
export function routeSkills({
  task = '',
  files = [],
  maxSkills = 3,
  rootDir = DEFAULT_ROOT
} = {}) {
  const installed = listSkills(rootDir);
  const installedById = new Map(installed.map(s => [s.id, s]));
  const textLower = String(task || '').toLowerCase();
  const normalizedFiles = Array.isArray(files) ? files : [];
  const cap = Math.max(1, Math.min(5, Number(maxSkills) || 3));

  const scored = [];
  for (const entry of SKILL_CATALOG) {
    const meta = installedById.get(entry.id);
    if (!meta) continue;
    const kw = countKeywordHits(textLower, entry.keywords);
    const fh = countFileHits(normalizedFiles, entry.pathPatterns);
    const total = kw.score + fh.score;
    if (total > 0) {
      scored.push({
        id: entry.id,
        score: total,
        path: meta.path,
        bodyTokens: meta.bodyTokens,
        frontmatterTokens: meta.frontmatterTokens,
        matchedKeywords: kw.matched,
        matchedFiles: fh.matched,
        contextFiles: entry.contextFiles,
        gates: entry.gates,
        reason: entry.reason
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.bodyTokens - b.bodyTokens || a.id.localeCompare(b.id));

  const activeCandidates = scored.filter(s => !PASSIVE_SKILLS.includes(s.id));
  let selectedSkills = activeCandidates.slice(0, cap);

  if (selectedSkills.length === 0) {
    const fallbackId = installedById.has('autonomous-execution-loop')
      ? 'autonomous-execution-loop'
      : (installedById.has('architecture-code-quality') ? 'architecture-code-quality' : installed[0]?.id);
    const fallbackCatalog = SKILL_CATALOG.find(c => c.id === fallbackId);
    const fallbackMeta = installedById.get(fallbackId);
    if (fallbackMeta) {
      selectedSkills = [{
        id: fallbackMeta.id,
        score: 1,
        path: fallbackMeta.path,
        bodyTokens: fallbackMeta.bodyTokens,
        frontmatterTokens: fallbackMeta.frontmatterTokens,
        matchedKeywords: [],
        matchedFiles: [],
        contextFiles: fallbackCatalog?.contextFiles || ['AGENTS.md', 'AI_CONTEXT_INDEX.md'],
        gates: fallbackCatalog?.gates || ['npm run lint', 'npm test'],
        reason: fallbackCatalog?.reason || 'Default autonomous execution baseline'
      }];
    }
  }

  const triggeredDesignSkills = selectedSkills
    .filter(s => DESIGN_FIRST_SKILLS.includes(s.id))
    .map(s => s.id);
  const designFileHit = normalizedFiles.some(f => {
    const norm = String(f).replace(/\\/g, '/').replace(/^\.\//, '');
    return /^(?:game\.html|index\.html|showcase\.html|game\/.*\.css|game\/ui|game\/scene3d\/|assets\/|scripts\/(?:bake-|universal_8k_pipeline|extract-artisan-sprites|generate-local-3d|generate_studio_hero_raws))/i.test(norm);
  });
  const designFirstRequired = triggeredDesignSkills.length > 0
    || designFileHit
    || DESIGN_FIRST_INTENT_RE.test(textLower);

  const mandatoryPreGate = designFirstRequired
    ? {
        id: 'nano-banana-3-design-first',
        required: true,
        rule: 'MANDATORY NANO BANANA 3 DESIGN-FIRST GATE: Generate and visually inspect a Nano Banana 3 design reference image under assets/design-refs/ (registered in assets/design-refs/manifest.json) BEFORE touching Blender, 2D/3D assets, or UI/HUD/CSS design. Never overwrite any of the 240 canonical original JPG artworks in assets/art/.',
        designRefDir: 'assets/design-refs/',
        manifestPath: 'assets/design-refs/manifest.json',
        triggeredBySkills: triggeredDesignSkills
      }
    : {
        id: 'nano-banana-3-design-first',
        required: false,
        rule: 'Not required for pure simulation, canon-text, or backend-only tasks.',
        designRefDir: 'assets/design-refs/',
        manifestPath: 'assets/design-refs/manifest.json',
        triggeredBySkills: []
      };

  const contextFiles = Array.from(new Set([
    'AGENTS.md',
    ...(designFirstRequired ? ['assets/design-refs/manifest.json'] : []),
    ...selectedSkills.flatMap(s => s.contextFiles)
  ]));

  const needsBuild = normalizedFiles.some(f => /\.(html|json|md)$/i.test(f))
    || /\b(canon|story card|atlas|html|manuscript|lore|eldar|sprite|artwork)\b/i.test(textLower);
  const needsReleaseCheck = /\b(release|preflight)\b/i.test(textLower);

  const gateSet = new Set(['npm run lint']);
  for (const s of selectedSkills) {
    for (const g of s.gates) gateSet.add(g);
  }
  if (needsBuild) gateSet.add('npm run build');
  if (needsReleaseCheck) gateSet.add('npm run release:check');

  const totalRegistryBodyTokens = installed.reduce((acc, s) => acc + s.bodyTokens, 0);
  const passiveTokens = PASSIVE_SKILLS.reduce((acc, id) => acc + (installedById.get(id)?.bodyTokens || 0), 0);
  const loadedSkillTokens = selectedSkills.reduce((acc, s) => acc + s.bodyTokens, 0) + passiveTokens;
  const discoveryOverheadTokens = installed.reduce((acc, s) => acc + s.frontmatterTokens, 0);
  const tokenSavingsPct = totalRegistryBodyTokens > 0
    ? Number((((totalRegistryBodyTokens - loadedSkillTokens) / totalRegistryBodyTokens) * 100).toFixed(1))
    : 0;

  return {
    task: String(task || ''),
    files: normalizedFiles,
    mandatoryPreGate,
    passiveProtocol: PASSIVE_SKILLS.map(id => ({
      id,
      path: installedById.get(id)?.path || `.agents/skills/${id}/SKILL.md`
    })),
    selectedSkills,
    contextFiles,
    verificationGates: Array.from(gateSet),
    budget: {
      maxSkills: cap,
      installedSkillCount: installed.length,
      totalRegistryBodyTokens,
      discoveryFrontmatterTokens: discoveryOverheadTokens,
      loadedSkillTokens,
      tokenSavingsPct
    }
  };
}

/**
 * Validates all installed skills and catalog mappings for valid, lean YAML frontmatter.
 */
export function validateSkillRegistry(rootDir = DEFAULT_ROOT) {
  const installed = listSkills(rootDir);
  const installedIds = new Set(installed.map(s => s.id));
  const errors = [];

  for (const skill of installed) {
    if (!skill.name) errors.push(`Missing YAML frontmatter name in ${skill.path}`);
    if (!skill.description || skill.description === '>' || skill.description === '|') {
      errors.push(`Invalid YAML frontmatter description in ${skill.path}`);
    } else if (skill.description.length > MAX_FRONTMATTER_DESC_CHARS) {
      errors.push(`Frontmatter description too long (${skill.description.length} > ${MAX_FRONTMATTER_DESC_CHARS} chars) in ${skill.path}`);
    }
  }
  for (const entry of SKILL_CATALOG) {
    if (!installedIds.has(entry.id)) {
      errors.push(`Catalog entry "${entry.id}" has no installed SKILL.md`);
    }
  }

  return {
    ok: errors.length === 0,
    installedCount: installed.length,
    catalogCount: SKILL_CATALOG.length,
    discoveryFrontmatterTokens: installed.reduce((acc, s) => acc + s.frontmatterTokens, 0),
    errors,
    skills: installed
  };
}

function parseCliArgs(argv) {
  const args = { task: '', files: [], maxSkills: 3, json: false, validate: false, list: false };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--task' && argv[i + 1] !== undefined) {
      args.task = argv[++i];
    } else if (token === '--files' && argv[i + 1] !== undefined) {
      args.files = argv[++i].split(',').map(s => s.trim()).filter(Boolean);
    } else if (token === '--max' && argv[i + 1] !== undefined) {
      args.maxSkills = Number(argv[++i]) || 3;
    } else if (token === '--json') {
      args.json = true;
    } else if (token === '--validate') {
      args.validate = true;
    } else if (token === '--list') {
      args.list = true;
    } else if (!token.startsWith('--') && !args.task) {
      args.task = token;
    }
  }
  return args;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.validate) {
    const res = validateSkillRegistry();
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.ok ? 0 : 1);
  }
  if (opts.list) {
    console.log(JSON.stringify(listSkills(), null, 2));
    process.exit(0);
  }
  const plan = routeSkills({ task: opts.task, files: opts.files, maxSkills: opts.maxSkills });
  if (opts.json) {
    console.log(JSON.stringify(plan, null, 2));
  } else {
    console.log(`Black Warrant Skill Router (${plan.budget.installedSkillCount} installed, ${plan.budget.discoveryFrontmatterTokens} startup frontmatter tok, ${plan.budget.tokenSavingsPct}% body token savings)`);
    if (plan.mandatoryPreGate?.required) {
      console.log(`MANDATORY PRE-GATE [${plan.mandatoryPreGate.id}]: ${plan.mandatoryPreGate.rule}`);
    }
    console.log(`Passive: ${plan.passiveProtocol.map(p => p.id).join(', ')}`);
    console.log('Selected Skills:');
    for (const s of plan.selectedSkills) {
      console.log(`  - ${s.id} (score ${s.score}, ~${s.bodyTokens} tok): ${s.path}`);
    }
    console.log(`Context Files: ${plan.contextFiles.join(', ')}`);
    console.log(`Gates: ${plan.verificationGates.join(' && ')}`);
  }
}
