import test from "node:test";
import assert from "node:assert/strict";
import { validateManuscriptBoundaries } from "../scripts/validate-manuscript-boundaries.mjs";

test("SRC-001–018 applied boundaries reconcile source prose and the legacy crosswalk", () => {
  const result = validateManuscriptBoundaries();
  assert.equal(result.source_count, 18);
  assert.equal(result.legacy_candidate_count, 192);
  assert.equal(result.current_scene_count, 207);
  assert.equal(result.inserted_scene_boundaries, 16);
  assert.equal(result.removed_false_boundaries, 1);
  assert.equal(result.split_segment_count, 31);
  assert.equal(result.merged_scene_count, 1);
  assert.equal(result.coda_montage_scene_count, 18);
  assert.equal(result.current_ids_unique, true);
  assert.equal(result.source_blob_fingerprints_valid, true);
});
