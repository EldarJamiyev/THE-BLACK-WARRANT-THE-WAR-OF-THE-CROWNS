import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relativePath) => readFileSync(path.join(root, relativePath), "utf8");

const ledger = JSON.parse(read("docs/ELDAR_GARAMOV_HISTORICAL_TESTIMONY_EVIDENCE_ADJUDICATION.json"));
const archive = read("docs/ELDAR_GARAMOV_TWENTY_TESTIMONIES_LEGACY_ARCHIVE.md");
const speakerRegister = read("docs/ELDAR_GARAMOV_HISTORICAL_TESTIMONY_SPEAKER_REGISTER.md");
const cardsText = read("adventure-USN2mtkSgpdm-story-cards-548.json");
const cards = JSON.parse(cardsText);
const runtimeCanon = read("game/canon-data.js");
const politicalRegistry = read("game/political-registry.js");

const expectedNames = [
  "Ser Arcturus Blackthorne",
  "General Valerius Draven",
  "Master Odran of the Seven Blades",
  "Emperor Theron IV",
  "Lady Ysandra Veyne",
  "Archhistorian Magnus Edevane",
  "Kharzug the Iron Wolf",
  "Captain Edric Thornwall",
];

test("Phase 2.3C adjudicates exactly the eight proposed speakers", () => {
  assert.equal(ledger.phase, "2.3C");
  assert.equal(ledger.repositorySnapshot.storyCardCount, 1000);
  assert.equal(ledger.subjects.length, 8);
  assert.deepEqual(ledger.subjects.map((subject) => subject.name), expectedNames);
  assert.equal(ledger.outcome.subjectsReviewed, 8);
  assert.equal(ledger.outcome.characterSubmissionsApproved, 0);
  assert.equal(ledger.outcome.characterSubmissionsRejected, 8);
  assert.equal(ledger.outcome.quotationSubmissionsApproved, 0);
  assert.equal(ledger.outcome.quotationSubmissionsRejected, 8);
});

test("each character and each quotation has an independent, evidence-backed disposition", () => {
  for (const subject of ledger.subjects) {
    assert.equal(subject.characterDecision, "rejected_current_submission", subject.name);
    assert.equal(subject.quotationDecision, "rejected_current_submission", subject.name);
    assert.equal(subject.identityAssessment.evidenceGrade, "E0", subject.name);
    assert.equal(subject.quotationAssessment.evidenceGrade, "E0", subject.name);
    assert.equal(subject.identityAssessment.actualRecordArtifact, null, subject.name);
    assert.equal(subject.quotationAssessment.actualSourceArtifact, null, subject.name);
    assert.equal(
      subject.quotationAssessment.textStatus,
      "exact_editorial_copy_matches_legacy_archive",
      subject.name,
    );
    assert.equal(subject.quotationAssessment.historicalAttributionStatus, "not_authenticated", subject.name);
    assert.ok(subject.characterReopeningRequirements.length > 0, subject.name);
    assert.ok(subject.quotationReopeningRequirements.length > 0, subject.name);
  }
});

test("proposed identities and exact quotation text are traceable to proposal records only", () => {
  for (const subject of ledger.subjects) {
    assert.ok(speakerRegister.includes(subject.name), `Missing proposal identity: ${subject.name}`);
    assert.ok(archive.includes(subject.quotationAssessment.text), `Quote no longer matches archive: ${subject.name}`);
  }
  assert.equal(ledger.decisionPolicy.proposalMaterialsAreIndependentEvidence, false);
  assert.equal(ledger.decisionPolicy.exactEditorialTextCanAuthenticateHistoricalAttribution, false);
});

test("rejected submissions have not leaked into Story Cards or structured runtime canon", () => {
  assert.ok(Array.isArray(cards));
  assert.equal(cards.length, 1009, "The extended Story Card export must remain at its current 1,009-entry export.");

  const canonicalRecords = `${cardsText}\n${runtimeCanon}\n${politicalRegistry}`;
  for (const name of expectedNames) {
    assert.ok(!canonicalRecords.includes(name), `Rejected speaker was promoted without a new canon decision: ${name}`);
  }
});

test("the evidence inventory points only to existing repository records", () => {
  for (const source of ledger.sourceInventory) {
    assert.ok(source.id.startsWith("P23C-SRC-"), source.id);
    assert.ok(source.path && !source.path.startsWith("/"), source.id);
    assert.ok(source.finding.length > 0, source.id);
    assert.equal(source.primaryArtifactLocated, false, source.id);
    assert.doesNotThrow(() => read(source.path), `Missing audited source: ${source.path}`);
  }
});
