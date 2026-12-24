import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  MAX_FRONTMATTER_DESC_CHARS,
  listSkills,
  routeSkills,
  validateSkillRegistry
} from '../.agents/skills/black-warrant-router/skill-router.mjs';
import {
  buildRepoMap,
  findSymbols
} from '../.agents/skills/repo-map/repo-map.mjs';

test('Skill Registry: deduplicated 17 skills with lean <=140-char frontmatter and zero duplicate routers', () => {
  const report = validateSkillRegistry();
  assert.equal(report.ok, true, `Registry validation errors: ${report.errors.join('; ')}`);
  assert.equal(report.installedCount, 17, `Expected deduplicated 17 skills, got ${report.installedCount}`);

  const ids = new Set(listSkills().map(s => s.id));
  assert.equal(ids.has('router'), false, 'Duplicate generic router must be removed');
  assert.equal(ids.has('ai-behavior-trees-utility-ai'), false, 'Overlapping AI folder must be consolidated into game-ai');
  assert.equal(ids.has('github-autonomous-workflow'), false, 'Overlapping GitHub workflow must be consolidated into autonomous-execution-loop');
  assert.equal(ids.has('repo-map'), true, 'repo-map skill must be installed');
  assert.ok(fs.existsSync(path.resolve('.agents/skills/game-ai/references/utility-bt.md')), 'Consolidated Utility BT reference must exist under game-ai/references');

  const leanManaged = new Set([
    'black-warrant-router',
    'context-token-optimization',
    'repo-map',
    'systematic-debugging-tdd',
    'architecture-code-quality',
    'narrative-lore-consistency',
    'autonomous-execution-loop'
  ]);

  for (const skill of listSkills()) {
    assert.ok(skill.description.length >= 20 && skill.description.length <= MAX_FRONTMATTER_DESC_CHARS,
      `${skill.id} frontmatter description must be 20..${MAX_FRONTMATTER_DESC_CHARS} chars, got ${skill.description.length}`);
    assert.notEqual(skill.description, '>');
    if (leanManaged.has(skill.id)) {
      assert.ok(skill.lines <= 80, `${skill.id} should stay lean (<= 80 lines), got ${skill.lines}`);
    }
  }
});

test('Skill Router: routes domain tasks within 1-3 active cap with passive token-optimization + repo-map', () => {
  const cases = [
    {
      task: 'Fix zoom clamping and Canvas2D frame stutter on the world map',
      files: ['game/map-renderer.js'],
      expectAny: ['camera-systems', 'performance-optimization'],
      expectBuild: false
    },
    {
      task: 'Update Eldar Garamov chronicle chapter and verify Story Card lore consistency',
      files: ['ELDAR_GARAMOV_CANON.md', 'manuscript/README.md'],
      expectAny: ['narrative-lore-consistency'],
      expectBuild: true
    },
    {
      task: 'Debug failing IndexedDB save migration and add regression test',
      files: ['game/engine-core.js', 'tests/audit-hardening.test.mjs'],
      expectAny: ['save-systems', 'systematic-debugging-tdd'],
      expectBuild: false
    },
    {
      task: 'Fix utility curve blackboard flip-flop in polity AI',
      files: ['game/engine-core.js'],
      expectAny: ['game-ai'],
      expectBuild: false
    },
    {
      task: 'Run preflight secret scan and push release commit to GitHub main',
      files: ['scripts/release-preflight.mjs'],
      expectAny: ['autonomous-execution-loop'],
      expectBuild: false
    }
  ];

  for (const tc of cases) {
    const plan = routeSkills({ task: tc.task, files: tc.files, maxSkills: 3 });
    assert.ok(plan.selectedSkills.length >= 1 && plan.selectedSkills.length <= 3);
    assert.deepEqual(plan.passiveProtocol.map(p => p.id), ['context-token-optimization', 'repo-map']);
    assert.ok(
      plan.selectedSkills.some(s => tc.expectAny.includes(s.id)),
      `Expected one of [${tc.expectAny.join(', ')}] for "${tc.task}", got [${plan.selectedSkills.map(s => s.id).join(', ')}]`
    );
    assert.ok(
      plan.budget.tokenSavingsPct > 60,
      `Expected >60% token savings via progressive disclosure, got ${plan.budget.tokenSavingsPct}%`
    );
    assert.ok(plan.verificationGates.includes('npm run lint'));
    assert.equal(plan.verificationGates.includes('npm run build'), tc.expectBuild);
  }
});

test('Repo Map: builds zero-dependency symbol map with >90% compression and locates exact line numbers', () => {
  const map = buildRepoMap();
  assert.ok(map.fileCount >= 70, `Expected >= 70 JS/MJS source files mapped, got ${map.fileCount}`);
  assert.ok(map.totalSymbols >= 500, `Expected >= 500 symbols extracted, got ${map.totalSymbols}`);
  assert.ok(map.compressionRatioPct > 90, `Expected >90% compression vs raw source, got ${map.compressionRatioPct}%`);

  const titleHits = findSymbols('initTitleScreen');
  assert.ok(titleHits.some(h => h.file === 'game/main.js' && h.line > 300), 'initTitleScreen must resolve in game/main.js');

  const aiModalHits = findSymbols('renderAISettingsModalHTML');
  assert.ok(aiModalHits.some(h => h.file === 'game/ui-modals.js' && h.exported), 'renderAISettingsModalHTML must resolve as export in game/ui-modals.js');
});

test('CLI Tools: skill-router --validate/--json and repo-map --symbol/--json exit 0 cleanly', () => {
  const routerPath = path.resolve('.agents/skills/black-warrant-router/skill-router.mjs');
  const validateJson = JSON.parse(execFileSync(process.execPath, [routerPath, '--validate'], { encoding: 'utf8' }));
  assert.equal(validateJson.ok, true);

  const routeJson = JSON.parse(execFileSync(
    process.execPath,
    [routerPath, '--task', 'Fix parley NPC memory persistence', '--files', 'game/persistent-npc-memory.js', '--json'],
    { encoding: 'utf8' }
  ));
  assert.ok(routeJson.selectedSkills.some(s => s.id === 'dialogue-systems' || s.id === 'save-systems'));

  const repoMapPath = path.resolve('.agents/skills/repo-map/repo-map.mjs');
  const symJson = JSON.parse(execFileSync(process.execPath, [repoMapPath, '--symbol', 'initTitleScreen', '--json'], { encoding: 'utf8' }));
  assert.ok(Array.isArray(symJson) && symJson.some(s => s.file === 'game/main.js'));
});

test('Nano Banana 3 Design-First Gate: enforced on UI/Blender/Art routes and skills remain Black-Warrant native', () => {
  const uiPlan = routeSkills({ task: 'Redesign title screen HUD buttons', files: ['game.html', 'game/artisan-theme.css'] });
  assert.equal(uiPlan.mandatoryPreGate.id, 'nano-banana-3-design-first');
  assert.equal(uiPlan.mandatoryPreGate.required, true);
  assert.ok(uiPlan.contextFiles.includes('assets/design-refs/manifest.json'));

  const blenderPlan = routeSkills({ task: 'Bake 8K GLB mesh for Frostgate in Blender 5.3', files: ['scripts/universal_8k_pipeline.py'] });
  assert.equal(blenderPlan.mandatoryPreGate.required, true);
  assert.ok(blenderPlan.mandatoryPreGate.triggeredBySkills.includes('blender-studio'));

  const simPlan = routeSkills({ task: 'Fix polity utility AI flip-flop in economy loop', files: ['game/economy.js'] });
  assert.equal(simPlan.mandatoryPreGate.required, false);

  const savePlan = routeSkills({ task: 'Verify IndexedDB save migration', files: ['game/engine-core.js'] });
  const saveSkill = savePlan.selectedSkills.find(s => s.id === 'save-systems');
  assert.ok(saveSkill && /schema v5/i.test(saveSkill.reason), 'save-systems catalog reason must match schema v5');

  const uiSkillMd = fs.readFileSync(path.resolve('.agents/skills/game-ui-ux/SKILL.md'), 'utf8');
  const artSkillMd = fs.readFileSync(path.resolve('.agents/skills/create-game-assets/SKILL.md'), 'utf8');
  for (const [label, body] of [['game-ui-ux', uiSkillMd], ['create-game-assets', artSkillMd]]) {
    assert.doesNotMatch(body, /\b(godot|unity|roblox|pixijs|gdscript)\b/i, `${label} skill must not contain external engine boilerplate`);
    assert.match(body, /Nano Banana 3/i, `${label} skill must enforce Nano Banana 3 Design-First gate`);
  }
  assert.match(artSkillMd, /240/, 'create-game-assets skill must enforce 240 canonical artwork protection');
});
