import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const registerPath = path.join(projectRoot, "manuscript/part-i/scene-matrix/SRC-001-018-APPLIED-BOUNDARY-REGISTER.json");

export function validateManuscriptBoundaries() {
  const register = JSON.parse(fs.readFileSync(registerPath, "utf8"));
  assert.equal(register.phase, "2.1B", "Unexpected register phase");
  assert.equal(register.sources.length, 18, "Expected 18 source files");

  const allCurrentIds = new Set();
  let legacyCount = 0;
  let currentCount = 0;
  let splitSegments = 0;
  let mergeScenes = 0;
  let codaMontageCount = 0;

  for (const source of register.sources) {
    const sourcePath = path.join(projectRoot, source.path);
    assert.ok(fs.existsSync(sourcePath), `Missing manuscript source: ${source.path}`);
    const prose = fs.readFileSync(sourcePath, "utf8");
    const separatorCount = prose.split(/\r?\n/).filter((line) => line.trim() === "---").length;
    assert.equal(separatorCount, source.post_edit_scene_count, `${source.source_id}: separator count does not match register`);

    const gitBlobSha = createHash("sha1")
      .update(`blob ${Buffer.byteLength(prose, "utf8")}\0`)
      .update(Buffer.from(prose, "utf8"))
      .digest("hex");
    assert.equal(gitBlobSha, source.post_edit_blob_sha, `${source.source_id}: source blob SHA does not match register`);

    assert.equal(source.scenes.length, source.post_edit_scene_count, `${source.source_id}: crosswalk count mismatch`);
    const expectedLegacyIds = Array.from({ length: source.pre_edit_candidate_count }, (_, index) =>
      `${source.source_id}-S${String(index + 1).padStart(2, "0")}`,
    );
    const mappedLegacyIds = new Set(source.scenes.flatMap((scene) => scene.legacy_ids));
    for (const legacyId of expectedLegacyIds) {
      assert.ok(mappedLegacyIds.has(legacyId), `${source.source_id}: missing legacy scene ${legacyId}`);
    }

    for (const scene of source.scenes) {
      assert.match(scene.current_id, /^SRC-\d{3}-SC\d{3}$/);
      assert.ok(!allCurrentIds.has(scene.current_id), `Duplicate current scene ID: ${scene.current_id}`);
      allCurrentIds.add(scene.current_id);
      assert.ok(["retained", "split", "merge"].includes(scene.operation), `Invalid operation for ${scene.current_id}`);
      assert.ok(["limited-pov", "external-unnanchored", "coda-montage"].includes(scene.classification), `Invalid classification for ${scene.current_id}`);
      if (scene.operation === "split") splitSegments += 1;
      if (scene.operation === "merge") {
        mergeScenes += 1;
        assert.ok(scene.legacy_ids.length > 1, `${scene.current_id}: merge must map multiple legacy IDs`);
      }
      if (scene.classification === "coda-montage") codaMontageCount += 1;
    }
    legacyCount += source.pre_edit_candidate_count;
    currentCount += source.post_edit_scene_count;
  }

  const expectedCodaIds = register.sources.flatMap((source) =>
    source.scenes.filter((scene) => scene.classification === "coda-montage")
      .map((scene) => scene.current_id),
  ).sort();
  const recordedCodaIds = register.coda_montage_scenes.map((scene) => scene.current_id).sort();
  assert.deepEqual(recordedCodaIds, expectedCodaIds, "Coda/montage register does not match source-scene classifications");

  assert.equal(legacyCount, register.legacy_candidate_count, "Legacy candidate total mismatch");
  assert.equal(currentCount, register.post_edit_scene_count, "Post-edit scene total mismatch");
  assert.equal(currentCount, 207, "Expected 207 current source-scene IDs");
  assert.equal(splitSegments, register.split_legacy_candidates + register.inserted_scene_boundaries, "Split-segment count is inconsistent");
  assert.equal(mergeScenes, 1, "Expected exactly one merged false boundary");
  assert.equal(register.removed_false_boundaries, 1, "Expected one false separator removal");
  assert.equal(register.inserted_scene_boundaries, 16, "Expected 16 inserted scene boundaries");
  assert.equal(register.post_edit_matrix_total, 3555, "Post-edit matrix total mismatch");

  return {
    source_count: register.sources.length,
    legacy_candidate_count: legacyCount,
    current_scene_count: currentCount,
    inserted_scene_boundaries: register.inserted_scene_boundaries,
    removed_false_boundaries: register.removed_false_boundaries,
    split_segment_count: splitSegments,
    merged_scene_count: mergeScenes,
    coda_montage_scene_count: codaMontageCount,
    current_ids_unique: allCurrentIds.size === currentCount,
    source_blob_fingerprints_valid: true,
  };
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(validateManuscriptBoundaries(), null, 2));
}
