import { parentPort, workerData } from 'node:worker_threads';
import {
  runAuditedMultiYearCampaign,
  verifyRemainingCampaignContinuation
} from './phase-2-2b-audit-lib.mjs';

try {
  if (workerData.task === 'runCampaign') {
    const result = runAuditedMultiYearCampaign(workerData.params);
    parentPort.postMessage({ ok: true, result });
  } else if (workerData.task === 'verifyContinuation') {
    const result = verifyRemainingCampaignContinuation(workerData.params);
    parentPort.postMessage({ ok: true, result });
  } else {
    throw new Error(`Unsupported worker task: ${workerData.task}`);
  }
} catch (error) {
  parentPort.postMessage({
    ok: false,
    error: error?.stack || error?.message || String(error)
  });
}
