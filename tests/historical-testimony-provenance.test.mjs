import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ELDAR_PEAK_HUMAN_ATTRIBUTES, ELDAR_CANON_PERSONALITY } from '../game/eldar-sovereign-canon.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const JSON_LEDGER_PATH = path.join(ROOT, 'docs', 'ELDAR_GARAMOV_HISTORICAL_TESTIMONY_DOCUMENTARY_SOURCES.json');
const MD_REPORT_PATH = path.join(ROOT, 'docs', 'ELDAR_GARAMOV_HISTORICAL_TESTIMONY_DOCUMENTARY_SOURCES.md');
const EXTENDED_CARDS_PATH = path.join(ROOT, 'adventure-USN2mtkSgpdm-story-cards-548.json');
const CANON_DATA_PATH = path.join(ROOT, 'game', 'canon-data.js');
const POLITICAL_REGISTRY_PATH = path.join(ROOT, 'game', 'political-registry.js');
const ELDAR_CANON_JS_PATH = path.join(ROOT, 'game', 'eldar-sovereign-canon.js');

const EXPECTED_PROPOSED_NAMES = [
  'Ser Arcturus Blackthorne',
  'General Valerius Draven',
  'Master Odran of the Seven Blades',
  'Emperor Theron IV',
  'Lady Ysandra Veyne',
  'Archhistorian Magnus Edevane',
  'Kharzug the Iron Wolf',
  'Captain Edric Thornwall',
];

const UNAPPROVED_SHORT_TOKENS = [
  'Arcturus Blackthorne',
  'Valerius Draven',
  'Odran of the Seven Blades',
  'Theron IV',
  'Ysandra Veyne',
  'Magnus Edevane',
  'Kharzug',
  'Edric Thornwall',
];

test('Phase 2.3C/2.3D machine-readable documentary ledger preserves all 8 character and quotation rejections with zero auto-E3/E4 grading', () => {
  assert.equal(fs.existsSync(JSON_LEDGER_PATH), true, 'Missing Phase 2.3D JSON ledger');
  assert.equal(fs.existsSync(MD_REPORT_PATH), true, 'Missing Phase 2.3D Markdown report');

  const ledger = JSON.parse(fs.readFileSync(JSON_LEDGER_PATH, 'utf8'));
  assert.equal(ledger.schemaVersion, '2.3D.1');
  assert.equal(ledger.authority.nonSupernaturalConstraint, true);
  assert.equal(ledger.authority.eldarPeakHumanCanonPreserved, true);
  assert.equal(ledger.authority.storyCardExportCap, 1000);
  assert.equal(ledger.authority.coreStoryCardCount, 10);
  assert.equal(ledger.authority.runtimePromotionAuthorizedCount, 0);

  assert.equal(ledger.summary.totalSubjects, 8);
  assert.equal(ledger.summary.phase23cCharacterRejectionsPreserved, 8);
  assert.equal(ledger.summary.phase23cQuotationRejectionsPreserved, 8);
  assert.equal(ledger.summary.subjectsPromotedToRuntimeCanon, 0);
  assert.equal(ledger.summary.subjectsAuthorizedForStoryCardExport, 0);
  assert.equal(ledger.summary.subjectsReopenedForPromotion, 0);
  assert.equal(ledger.summary.subjectsRemainingRejectedDeferred, 8);
  assert.equal(ledger.summary.autoAssignedE3OrE4Count, 0);

  assert.equal(ledger.subjects.length, 8);
  assert.deepEqual(
    ledger.subjects.map((s) => s.proposedName),
    EXPECTED_PROPOSED_NAMES,
    'Expected exact 8 proposed historical testimony speakers in canonical order'
  );

  for (const subject of ledger.subjects) {
    assert.equal(subject.phase23cAdjudication.characterDecision, 'rejected', `${subject.proposalId} must preserve Phase 2.3C character rejection`);
    assert.equal(subject.phase23cAdjudication.quotationDecision, 'rejected', `${subject.proposalId} must preserve Phase 2.3C quotation rejection`);
    assert.equal(subject.reopenDecision.reopenStatus, 'remains_rejected_deferred');
    assert.equal(subject.reopenDecision.canonPromotionAuthorized, false);
    assert.ok(Array.isArray(subject.reopenDecision.requiredPrerequisitesToReopen) && subject.reopenDecision.requiredPrerequisitesToReopen.length >= 3);

    // Chronology must never fabricate birth/death dates, places, or causes
    assert.equal(subject.chronology.birthDate, 'unassigned_unresolved');
    assert.equal(subject.chronology.deathDate, 'unassigned_unresolved');
    assert.equal(subject.chronology.deathPlace, 'unassigned_unresolved');
    assert.equal(subject.chronology.deathCause, 'unassigned_unresolved');

    // Candidate documentary artifact must explicitly separate project-authored candidate fiction from authenticated primary history
    const artifact = subject.candidateDocumentaryArtifact;
    assert.equal(artifact.artifactOrigin, 'project_authored_candidate_fiction');
    assert.equal(artifact.isAuthenticatedPrimarySource, false);
    assert.equal(artifact.documentaryAuthorship.status, 'unlocated_in_world_author');
    assert.equal(artifact.documentaryIntegrity.textualStatus, 'unverified_editorial_proposal');
    assert.equal(artifact.narrativeApplicability.usableInRuntime, false);
    assert.equal(artifact.narrativeApplicability.usableInManuscript, false);

    // Claim-level grading must NEVER auto-assign E3 or E4 to uncorroborated candidate material
    assert.ok(Array.isArray(subject.claims) && subject.claims.length >= 4);
    for (const claim of subject.claims) {
      assert.ok(['E0', 'E1', 'E2'].includes(claim.evidenceGrade), `Unexpected grade ${claim.evidenceGrade} on ${claim.claimId}`);
      assert.notEqual(claim.evidenceGrade, 'E3', `Forbidden auto-E3 on ${claim.claimId}`);
      assert.notEqual(claim.evidenceGrade, 'E4', `Forbidden auto-E4 on ${claim.claimId}`);
    }

    // Individual dossier file must exist and reference candidate origin & proposal ID
    const dossierFullPath = path.join(ROOT, subject.dossierPath);
    assert.equal(fs.existsSync(dossierFullPath), true, `Missing dossier file: ${subject.dossierPath}`);
    const dossierText = fs.readFileSync(dossierFullPath, 'utf8');
    assert.ok(dossierText.includes(subject.proposalId), `Dossier missing proposalId: ${subject.proposalId}`);
    assert.ok(dossierText.includes('project_authored_candidate_fiction'), `Dossier must explicitly mark candidate fiction: ${subject.dossierPath}`);
    assert.ok(dossierText.includes('remains_rejected_deferred'), `Dossier must record remains_rejected_deferred: ${subject.dossierPath}`);
  }
});

test('Hard canon isolation: none of the 8 unapproved speakers leak into Story Cards or runtime registries, and Master Odran Voss & Eldar peak-human canon remain intact', () => {
  const extendedCards = JSON.parse(fs.readFileSync(EXTENDED_CARDS_PATH, 'utf8'));
  assert.equal(extendedCards.length, 1015, 'Extended Story Card export must remain strictly 1,015 entries');

  const extendedText = JSON.stringify(extendedCards);
  const canonDataText = fs.readFileSync(CANON_DATA_PATH, 'utf8');
  const politicalRegistryText = fs.readFileSync(POLITICAL_REGISTRY_PATH, 'utf8');
  const eldarCanonText = fs.readFileSync(ELDAR_CANON_JS_PATH, 'utf8');

  for (const token of UNAPPROVED_SHORT_TOKENS) {
    assert.equal(extendedText.includes(token), false, `Unapproved proposed speaker leaked into extended Story Cards: ${token}`);
    assert.equal(canonDataText.includes(token), false, `Unapproved proposed speaker leaked into game/canon-data.js: ${token}`);
    assert.equal(politicalRegistryText.includes(token), false, `Unapproved proposed speaker leaked into game/political-registry.js: ${token}`);
  }

  // Master Odran Voss must remain living and distinct in runtime canon
  assert.ok(canonDataText.includes('Odran Voss'), 'Living spymaster Odran Voss must remain in game/canon-data.js');
  // Eldar Garamov peak-human canon preserved via live runtime exports
  assert.equal(ELDAR_PEAK_HUMAN_ATTRIBUTES.honour, 100, 'Eldar peak-human attributes.honour must equal 100');
  assert.equal(ELDAR_CANON_PERSONALITY.honour, 100, 'Eldar canonical personality.honour must equal 100');
});

test('Archive chronology view exposes structured Imperial House and Region filters with reset state and zero unapproved speaker leakage', () => {
  const archiveHtml = fs.readFileSync(path.join(ROOT, 'black_warrant_fandom_ultimate.html'), 'utf8');
  assert.ok(archiveHtml.includes('id="archiveTimelineHouseFilter"'), 'Missing #archiveTimelineHouseFilter in black_warrant_fandom_ultimate.html');
  assert.ok(archiveHtml.includes('id="archiveTimelineRegionFilter"'), 'Missing #archiveTimelineRegionFilter in black_warrant_fandom_ultimate.html');
  assert.ok(archiveHtml.includes('id="resetArchiveTimelineFilters"'), 'Missing #resetArchiveTimelineFilters in black_warrant_fandom_ultimate.html');
  assert.ok(archiveHtml.includes('id="archiveTimelineSummary"'), 'Missing #archiveTimelineSummary in black_warrant_fandom_ultimate.html');
  assert.ok(archiveHtml.includes('ARCHIVE_TIMELINE_EVENTS'), 'Missing canonical ARCHIVE_TIMELINE_EVENTS in black_warrant_fandom_ultimate.html');
  assert.equal(archiveHtml.includes('const timelineIds=[81,82'), false, 'Stale empty timelineIds array must be removed');

  for (const token of UNAPPROVED_SHORT_TOKENS) {
    assert.equal(archiveHtml.includes(token), false, `Unapproved proposed speaker leaked into archive HTML: ${token}`);
  }
});

