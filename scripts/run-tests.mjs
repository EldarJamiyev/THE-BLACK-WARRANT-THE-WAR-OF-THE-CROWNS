/**
 * Zero-Orphan Auto-Discovery Test Runner (scripts/run-tests.mjs)
 *
 * Automatically discovers and runs every `tests/*.test.mjs` file except explicitly
 * documented multi-year / long-running harnesses (executed via `npm run test:multiyear`).
 * Prevents newly added integration tests from ever being silently orphaned out of CI.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const TESTS_DIR = path.join(ROOT, 'tests');

// Explicitly excluded long-running / multi-year harnesses (run via `npm run test:multiyear`)
const MULTIYEAR_EXCLUDED = new Set([
  'five-year-causal-ledger.test.mjs',
  'full-campaign-harness.test.mjs',
  'phase-2-2b-multiyear-audit.test.mjs',
  'phase-2-2b-continuations.test.mjs'
]);

const discovered = fs.readdirSync(TESTS_DIR)
  .filter(name => name.endsWith('.test.mjs') && !MULTIYEAR_EXCLUDED.has(name))
  .sort()
  .map(name => path.join('tests', name));

if (discovered.length === 0) {
  console.error('No test files discovered in tests/.');
  process.exit(1);
}

const extraArgs = process.argv.slice(2);
const res = spawnSync(process.execPath, ['--test', ...extraArgs, ...discovered], {
  cwd: ROOT,
  stdio: 'inherit'
});

process.exit(res.status ?? 1);
