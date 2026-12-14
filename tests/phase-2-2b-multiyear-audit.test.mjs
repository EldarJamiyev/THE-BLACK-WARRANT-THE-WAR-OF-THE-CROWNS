import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';

import {
  CAMPAIGN_DAYS,
  CAMPAIGN_YEARS,
  DAYS_PER_CAMPAIGN_YEAR,
  CHECKPOINT_DAYS,
  DECISION_DOMAINS,
  SEEDS,
  POLICIES,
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

function decisionSignature(decisions) {
  return decisions.map(d => `${d.day}:${d.eventId}:${d.choiceId}`).join('|');
}

function detectGitCommitSha() {
  try {
    const headPath = path.resolve('.git/HEAD');
    if (!fs.existsSync(headPath)) return null;
    const head = fs.readFileSync(headPath, 'utf8').trim();
    if (head.startsWith('ref:')) {
      const refPath = path.resolve('.git', head.slice(4).trim());
      if (fs.existsSync(refPath)) return fs.readFileSync(refPath, 'utf8').trim();
    }
    return head || null;
  } catch {
    return null;
  }
}

test('Phase 2.2B: Parallel 5-year (1,800-day) causal balance, 5-domain ledger, checkpoint persistence & JSON evidence artifact', async () => {
  const suiteStartMs = Date.now();
  const policyIds = Object.keys(POLICIES);
  const runSpecs = [];
  for (const seed of SEEDS) {
    for (const policyId of policyIds) {
      runSpecs.push({ seed, policyId });
    }
  }

  // Wave 1: Run all 4 x 1,800-day (5 complete 360-day years) audited campaigns concurrently across 4 CPU cores
  const rawCampaigns = await Promise.all(
    runSpecs.map(({ seed, policyId }) => runWorkerTask('runCampaign', {
      seed,
      policyId,
      days: CAMPAIGN_DAYS,
      captureSnapshotsAtDays: CHECKPOINT_DAYS,
      captureMidSeasonDay: 150,
      captureFirstConsequentialEventSnapshot: true
    }))
  );

  // Verify Wave 1 five-year (1,800-day) assertions
  for (const camp of rawCampaigns) {
    assert.equal(camp.totalDaysElapsed, CAMPAIGN_DAYS, `Campaign ${camp.seed}/${camp.policy} must complete ${CAMPAIGN_DAYS} days (5 full years)`);
    assert.equal(camp.totalHoursElapsed, CAMPAIGN_DAYS * 24);
    assert.equal(camp.campaignYearsCompleted, CAMPAIGN_YEARS);
    assert.equal(camp.checkpoints.length, CHECKPOINT_DAYS.length);
    assert.deepEqual(camp.checkpoints.map(c => c.day), CHECKPOINT_DAYS);
    assert.equal(camp.driftAnalysis.firstInvariantFailure, null,
      `Invariant failure in ${camp.seed}/${camp.policy}: ${JSON.stringify(camp.driftAnalysis.firstInvariantFailure)}`);
    assert.ok(camp.resolvedDilemmas > 0, `Campaign ${camp.seed}/${camp.policy} must resolve real dilemmas`);
    assert.ok(camp.finalObservability.npcs.autonomousActionsRecorded > 0,
      `Campaign ${camp.seed}/${camp.policy} must record real autonomous NPC actions`);

    // Every complete 360-day campaign year (Years 1–5) must observe all 4 actual seasons
    for (let y = 1; y <= CAMPAIGN_YEARS; y++) {
      assert.equal(
        camp.seasonsPerCompleteYear[`year${y}`].allFourSeasonsObserved,
        true,
        `Campaign ${camp.seed}/${camp.policy} year ${y} missing season(s): ${JSON.stringify(camp.seasonsPerCompleteYear[`year${y}`].observed)}`
      );
    }

    // All 4 decision domains must be exercised
    for (const domain of DECISION_DOMAINS) {
      assert.ok(camp.domainCounts[domain] > 0, `Campaign ${camp.seed}/${camp.policy} must exercise ${domain} domain`);
    }

    // No confirmed invariant violation or accounting/causal inconsistency may remain
    const hardViolations = camp.driftAnalysis.classifications.filter(c =>
      c.category === 'confirmed_invariant_violation' || c.category === 'confirmed_accounting_or_causal_inconsistency'
    );
    assert.equal(hardViolations.length, 0, `Hard causal/accounting violations in ${camp.seed}/${camp.policy}: ${JSON.stringify(hardViolations)}`);
  }

  // Verify cross-policy causal divergence on each seed across all 5 years
  const pairedPolicyComparisons = [];
  for (const seed of SEEDS) {
    const cCompact = rawCampaigns.find(c => c.seed === seed && c.policy === 'compact_stewardship');
    const cIron = rawCampaigns.find(c => c.seed === seed && c.policy === 'iron_sovereignty');
    assert.ok(cCompact && cIron);
    assert.notEqual(
      decisionSignature(cCompact.decisions),
      decisionSignature(cIron.decisions),
      `Contrasting policies must diverge decision transcripts on seed ${seed}`
    );
    assert.notEqual(
      cCompact.finalFingerprint.fullHash,
      cIron.finalFingerprint.fullHash,
      `Contrasting policies must diverge final authoritative state on seed ${seed}`
    );
    const divergedDomains = Object.keys(cCompact.finalFingerprint.domains).filter(
      k => cCompact.finalFingerprint.domains[k] !== cIron.finalFingerprint.domains[k]
    );
    pairedPolicyComparisons.push({
      seed,
      divergedDomains,
      treasuryDeltaSM: Number((cCompact.finalObservability.economy.treasurySM - cIron.finalObservability.economy.treasurySM).toFixed(2)),
      grainDeltaT: Number((cCompact.finalObservability.economy.grainStoresT - cIron.finalObservability.economy.grainStoresT).toFixed(2)),
      domainLegitimacyDelta: Number((cCompact.finalObservability.politics.domainLegitimacy - cIron.finalObservability.politics.domainLegitimacy).toFixed(2)),
      electorSupportDelta: cCompact.finalObservability.politics.electorSupportCount - cIron.finalObservability.politics.electorSupportCount,
      bannerMoraleDelta: Number((cCompact.finalObservability.military.blackBannerMorale - cIron.finalObservability.military.blackBannerMorale).toFixed(2)),
      institutionHealthAvgDelta: Number((cCompact.finalObservability.institutions.institutionHealthAvg - cIron.finalObservability.institutions.institutionHealthAvg).toFixed(2)),
      regionalStabilityAvgDelta: Number((cCompact.finalObservability.regionalSystems.regionalStabilityAvg - cIron.finalObservability.regionalSystems.regionalStabilityAvg).toFixed(2)),
      unrestAvgDelta: Number((cCompact.finalObservability.settlementsAndRoutes.unrestAvg - cIron.finalObservability.settlementsAndRoutes.unrestAvg).toFixed(2))
    });
  }

  const c0 = rawCampaigns[0]; // 424242 compact_stewardship
  const c1 = rawCampaigns[1]; // 424242 iron_sovereignty
  const c2 = rawCampaigns[2]; // 919191 compact_stewardship
  const c3 = rawCampaigns[3]; // 919191 iron_sovereignty

  const buildContTask = (camp, cpDay, targetDay = CAMPAIGN_DAYS) => {
    const saved = camp.savedSnapshots[cpDay];
    assert.ok(saved, `Missing saved snapshot at day ${cpDay} for ${camp.seed}/${camp.policy}`);
    const targetCp = camp.checkpoints.find(cp => cp.day === targetDay);
    const expectedFinalFp = targetDay === CAMPAIGN_DAYS
      ? camp.finalFingerprint
      : { fullHash: targetCp.fullHash, checksum8: targetCp.checksum8, domains: targetCp.domains };
    const endDecisionIdx = targetDay === CAMPAIGN_DAYS ? camp.decisions.length : targetCp.decisionsIndex;
    return {
      seed: camp.seed,
      policyId: camp.policy,
      checkpointDay: cpDay,
      snapshot: saved.snapshot,
      targetDay,
      expectedRestoreFingerprint: saved.fingerprint,
      expectedDecisionsAfterCheckpoint: camp.decisions.slice(saved.decisionsIndex, endDecisionIdx),
      expectedRemainingCheckpoints: camp.checkpoints.filter(cp => cp.day > cpDay && cp.day <= targetDay),
      expectedFinalFingerprint: expectedFinalFp,
      expectedFinalSnapshotSha256: targetDay === CAMPAIGN_DAYS ? camp.finalSnapshotSha256 : null,
      expectedFinalSnapshot: targetDay === CAMPAIGN_DAYS ? camp.finalSnapshot : null,
      isMidHourPostEvent: false
    };
  };

  // Persist the 3 long-horizon continuation tasks (90->1800, 360->1800, 720->1800) to tmp for phase-2-2b-continuations.test.mjs
  // so every test file completes cleanly within bounded worker wall-clock while covering all 6 required checkpoints [90, 360, 720, 1080, 1440, 1800]!
  const longContinuationBundle = {
    generatedAtUtc: new Date().toISOString(),
    campaignDays: CAMPAIGN_DAYS,
    tasks: [
      buildContTask(c0, 90, CAMPAIGN_DAYS),
      buildContTask(c1, 360, CAMPAIGN_DAYS),
      buildContTask(c2, 720, CAMPAIGN_DAYS)
    ]
  };
  // Store the continuation inputs in the canonical report itself. GitHub Actions runs each
  // test file in an isolated Node test worker; a sidecar in a temp directory is not a reliable
  // cross-file handoff. The report path is shared explicitly through PHASE_2_2B_REPORT_PATH.


  // Wave 2 (fast/medium continuations inside this suite): 1080->1800, 1440->1800, 1800->1800 terminal exact restore,
  // mid-season 150->360, and post-consequential-event mid-hour ->360!
  const wave2Tasks = [
    runWorkerTask('verifyContinuation', buildContTask(c3, 1080, CAMPAIGN_DAYS)),
    runWorkerTask('verifyContinuation', buildContTask(c0, 1440, CAMPAIGN_DAYS)),
    runWorkerTask('verifyContinuation', buildContTask(c1, 1800, CAMPAIGN_DAYS)),
    runWorkerTask('verifyContinuation', buildContTask(c2, 150, 360))
  ];
  if (c1.postConsequentialSnapshot) {
    const pe = c1.postConsequentialSnapshot;
    const cp360 = c1.checkpoints.find(cp => cp.day === 360);
    wave2Tasks.push(runWorkerTask('verifyContinuation', {
      seed: c1.seed,
      policyId: c1.policy,
      checkpointDay: pe.day,
      snapshot: pe.snapshot,
      targetDay: 360,
      expectedRestoreFingerprint: pe.fingerprint,
      expectedDecisionsAfterCheckpoint: c1.decisions.slice(pe.decisionsIndex, cp360.decisionsIndex),
      expectedRemainingCheckpoints: c1.checkpoints.filter(cp => cp.day > pe.day && cp.day <= 360),
      expectedFinalFingerprint: { fullHash: cp360.fullHash, checksum8: cp360.checksum8, domains: cp360.domains },
      expectedFinalSnapshotSha256: null,
      isMidHourPostEvent: true
    }));
  }

  const continuationResults = await Promise.all(wave2Tasks);
  for (const cont of continuationResults) {
    assert.equal(cont.restoreParity.fullHashMatch, true);
    assert.equal(cont.decisionTranscriptExactMatch, true);
    assert.equal(cont.finalFullHashMatch, true);
    assert.equal(cont.finalSnapshotSha256Match, true);
    assert.equal(cont.firstDivergence, null);
  }

  // Merge experiments sub-report if already generated
  let experimentsEvidence = null;
  const expPath = getPhase22bReportPath('phase-2-2b-experiments-results.json');
  if (fs.existsSync(expPath)) {
    try {
      experimentsEvidence = JSON.parse(fs.readFileSync(expPath, 'utf8'));
    } catch {}
  }

  // Strip raw multi-MB snapshot strings before serializing JSON evidence artifact
  const compactCampaigns = rawCampaigns.map(({ savedSnapshots, postConsequentialSnapshot, decisions, finalSnapshot, ...rest }) => ({
    ...rest,
    postConsequentialCheckpointDay: postConsequentialSnapshot?.day ?? null,
    postConsequentialEventId: postConsequentialSnapshot?.eventId ?? null,
    decisionsCount: decisions.length,
    causalAttributionSample: decisions.slice(0, 12),
    decisionsWithDirectMutations: decisions.filter(d => d.directMutationCount > 0).length
  }));

  const aggregateClassifications = compactCampaigns.flatMap(c =>
    c.driftAnalysis.classifications.map(cl => ({
      seed: c.seed,
      policy: c.policy,
      ...cl
    }))
  );

  const report = {
    harness: 'Phase 2.2B Full 5-Year (1,800-Day) Causal Balance, State Drift & Campaign Integrity Audit',
    version: 2,
    generatedAtUtc: new Date().toISOString(),
    gitCommitSha: detectGitCommitSha() || 'unavailable (workspace snapshot without .git metadata)',
    totalWallClockMs: Date.now() - suiteStartMs,
    campaignDays: CAMPAIGN_DAYS,
    campaignYears: CAMPAIGN_YEARS,
    engineCampaignYearDays: DAYS_PER_CAMPAIGN_YEAR,
    checkpoints: CHECKPOINT_DAYS,
    seeds: SEEDS,
    policies: policyIds,
    pairedPolicyComparisons,
    campaigns: compactCampaigns,
    remainingCampaignContinuations: continuationResults,
    longHorizonContinuationBundle: longContinuationBundle,
    aggregateClassifications,
    experimentsAndIntegrityAudit: experimentsEvidence
  };

  const reportPath = writeJsonArtifact(getPhase22bReportPath(), report);
  const persistedReport = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  assert.equal(persistedReport.longHorizonContinuationBundle?.tasks?.length, 3,
    'The three long-horizon continuation inputs must be persisted in the shared report.');

  console.log('PHASE_2_2B_FIVE_YEAR_SUMMARY=' + JSON.stringify({
    reportPath,
    campaignDays: CAMPAIGN_DAYS,
    campaignYears: CAMPAIGN_YEARS,
    wallClockSec: Number(((Date.now() - suiteStartMs) / 1000).toFixed(1)),
    campaigns: compactCampaigns.map(c => ({
      seed: c.seed,
      policy: c.policy,
      days: c.totalDaysElapsed,
      resolvedDilemmas: c.resolvedDilemmas,
      autonomousNpcActions: c.finalObservability.npcs.autonomousActionsRecorded,
      sourceCounts: c.sourceCounts,
      domainCounts: c.domainCounts,
      finalTreasurySM: c.finalObservability.economy.treasurySM,
      finalGrainT: c.finalObservability.economy.grainStoresT,
      finalLegitimacy: c.finalObservability.politics.domainLegitimacy,
      finalElectors: c.finalObservability.politics.electorSupportCount,
      finalMorale: c.finalObservability.military.blackBannerMorale,
      finalInstHealth: c.finalObservability.institutions.institutionHealthAvg,
      finalRegStability: c.finalObservability.regionalSystems.regionalStabilityAvg,
      finalUnrestAvg: c.finalObservability.settlementsAndRoutes.unrestAvg,
      classifications: c.driftAnalysis.classifications.map(x => `${x.category}:${x.metric}`)
    })),
    continuationsVerified: continuationResults.map(r => `${r.seed}/${r.policy}:d${r.checkpointDay}->d${r.targetDay}(ok)`)
  }));
});
