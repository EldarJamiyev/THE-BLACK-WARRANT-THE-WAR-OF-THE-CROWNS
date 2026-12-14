import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import {
  listSkills,
  routeSkills,
  validateSkillRegistry
} from '../.agents/skills/black-warrant-router/skill-router.mjs';

test('Skill Registry: all installed skills have valid frontmatter and lean token footprint', () => {
  const report = validateSkillRegistry();
  assert.equal(report.ok, true, `Registry validation errors: ${report.errors.join('; ')}`);
  assert.ok(report.installedCount >= 18, `Expected >= 18 installed skills, got ${report.installedCount}`);

  const leanManaged = new Set([
    'black-warrant-router',
    'context-token-optimization',
    'systematic-debugging-tdd',
    'architecture-code-quality',
    'narrative-lore-consistency',
    'github-autonomous-workflow',
    'autonomous-execution-loop'
  ]);

  for (const skill of listSkills()) {
    if (leanManaged.has(skill.id)) {
      assert.ok(skill.lines <= 80, `${skill.id} should stay lean (<= 80 lines), got ${skill.lines}`);
    }
  }
});

test('Skill Router: routes domain tasks within 1-3 active skill cap and saves >60% tokens', () => {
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
      task: 'Update title screen layout in game.html and artisan-theme.css',
      files: ['game.html', 'game/artisan-theme.css'],
      expectAny: ['game-ui-ux'],
      expectBuild: true
    },
    {
      task: 'Run preflight secret scan and push release commit to GitHub main',
      files: ['scripts/release-preflight.mjs'],
      expectAny: ['github-autonomous-workflow'],
      expectBuild: false
    }
  ];

  for (const tc of cases) {
    const plan = routeSkills({ task: tc.task, files: tc.files, maxSkills: 3 });
    assert.ok(plan.selectedSkills.length >= 1 && plan.selectedSkills.length <= 3);
    assert.deepEqual(plan.passiveProtocol.map(p => p.id), ['context-token-optimization']);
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

test('Skill Router CLI: --validate and --json output valid structured plans', () => {
  const routerPath = path.resolve('.agents/skills/black-warrant-router/skill-router.mjs');
  const validateOut = execFileSync(process.execPath, [routerPath, '--validate'], { encoding: 'utf8' });
  const validateJson = JSON.parse(validateOut);
  assert.equal(validateJson.ok, true);

  const routeOut = execFileSync(
    process.execPath,
    [routerPath, '--task', 'Fix parley NPC memory persistence', '--files', 'game/persistent-npc-memory.js', '--json'],
    { encoding: 'utf8' }
  );
  const routeJson = JSON.parse(routeOut);
  assert.ok(routeJson.selectedSkills.some(s => s.id === 'dialogue-systems' || s.id === 'save-systems'));
});
