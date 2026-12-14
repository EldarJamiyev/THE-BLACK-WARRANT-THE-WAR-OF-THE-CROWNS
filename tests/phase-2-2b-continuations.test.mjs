import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Worker } from 'node:worker_threads';

import {
  CAMPAIGN_DAYS,
  CHECKPOINT_DAYS,
  getPhase22bReportPath,
  writeJsonArtifact
} from './phase-2-2b-audit-lib.mjs';

const WORKER_URL = new URL('./phase-2-2b-worker.mjs', import.meta.url);

function runWorkerTask(task, params) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(WORKER_URL, { workerData: { task, params } });
    worker.once('message', msg => {
      if (msg && msg.ok) resolve(msg.result);
      else reject(new Error(msg?.error || `Worker failed for task ${task}`));
    });
    worker.once('error', reject);
    worker.once('exit', code => {
      if (code !== 0) reject(new Error(`Worker exited with code ${code} for task ${task}`));
    });
  });
}

test('Phase 2.2B Section 1.5: Long-horizon 5-year remaining-campaign save/load continuations (Days 90, 360, 720 -> 1,800)', async () => {
  const t0 = Date.now();
  const reportPath = getPhase22bReportPath();
  assert.ok(
    fs.existsSync(reportPath),
    `Expected shared Phase 2.2B report at ${reportPath}; run tests/phase-2-2b-multiyear-audit.test.mjs first.`
  );
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const bundle = report.longHorizonContinuationBundle;
  assert.ok(bundle, 'The multiyear audit must persist its long-horizon continuation inputs.');
  assert.equal(bundle.campaignDays, CAMPAIGN_DAYS);
  assert.equal(bundle.tasks.length, 3);

  // Execute all 3 long-horizon remaining-campaign continuations (90->1800, 360->1800, 720->1800) in parallel across 3 cores
  const longResults = await Promise.all(
    bundle.tasks.map(task => runWorkerTask('verifyContinuation', task))
  );

  for (const cont of longResults) {
    assert.equal(cont.restoreParity.fullHashMatch, true, `Restore hash mismatch at day ${cont.checkpointDay}`);
    assert.equal(cont.restoreParity.invariantOk, true, `Restore invariants failed at day ${cont.checkpointDay}`);
    assert.equal(cont.decisionTranscriptExactMatch, true, `Decision transcript diverged after day ${cont.checkpointDay}`);
    assert.equal(cont.finalFullHashMatch, true, `Final fullHash diverged from day ${cont.checkpointDay}`);
    assert.equal(cont.finalSnapshotSha256Match, true, `Final serialized snapshot SHA-256 diverged from day ${cont.checkpointDay}`);
    assert.equal(cont.firstDivergence, null);
  }

  // Merge verified long-horizon continuations directly into the unified Phase 2.2B JSON audit report
  delete report.longHorizonContinuationBundle;
  {
    const existing = Array.isArray(report.remainingCampaignContinuations) ? report.remainingCampaignContinuations : [];
    const byKey = new Map();
    for (const r of [...longResults, ...existing]) {
      byKey.set(`${r.seed}:${r.policy}:${r.checkpointDay}:${r.targetDay}`, r);
    }
    const merged = [...byKey.values()].sort((a, b) => a.checkpointDay - b.checkpointDay);
    report.remainingCampaignContinuations = merged;
    report.allSixCheckpointsVerified = CHECKPOINT_DAYS.every(day => merged.some(m => m.checkpointDay === day && m.firstDivergence === null));
    report.longContinuationsWallClockMs = Date.now() - t0;
    writeJsonArtifact(reportPath, report);
    assert.equal(report.allSixCheckpointsVerified, true, `All 6 checkpoints ${JSON.stringify(CHECKPOINT_DAYS)} must be verified`);
  }

  console.log('PHASE_2_2B_LONG_CONTINUATIONS=' + JSON.stringify({
    wallClockSec: Number(((Date.now() - t0) / 1000).toFixed(1)),
    verified: longResults.map(r => ({
      key: `${r.seed}/${r.policy}:d${r.checkpointDay}->d${r.targetDay}`,
      daysContinued: r.daysContinued,
      decisionsMatched: r.decisionsAfterCheckpointCount,
      finalFullHash: r.finalFullHash,
      finalSnapshotSha256: r.finalSnapshotSha256.slice(0, 16) + '...',
      alertsRestored: r.restoreParity.alertsCount,
      autonomousActionsRestored: r.restoreParity.autonomousActionsRecorded,
      ok: r.firstDivergence === null
    }))
  }));
});
