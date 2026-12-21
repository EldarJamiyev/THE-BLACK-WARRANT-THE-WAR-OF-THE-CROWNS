import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { AUTHORED_EVENT_EXPANSION } from '../game/authored-event-expansion.js';
import { getGaramovDomainOperations } from '../game/garamov-domain-operations.js';
import { compactSnapshotObject, expandSnapshotObject } from '../game/save-compactor.js';
import { renderRoyalCourtDashboardHTML } from '../game/ui/court-dashboard.js';

const CASES = [
  { arc:'seven_hearths_petition_charter', stream:'civic', counter:'auditedContributionSchedules', characterId:'aveline_dorr' },
  { arc:'garamov_high_court_independence', stream:'court', counter:'customaryClaimsReviewed', characterId:'halric_sorne' },
  { arc:'ironvein_safe_production_compact', stream:'industry', counter:'galleryInspections', characterId:'dorrik_vask' },
  { arc:'rusk_returning_line', stream:'field', counter:'fieldRollVerifications', characterId:'tavian_rusk' },
  { arc:'whitebarrow_restitution_audit', stream:'court', counter:'whitebarrowRestitutionReviews', characterId:'halric_sorne' },
  { arc:'frost_ledger_survey_reconciliation', stream:'field', counter:'surveySheetReconciliations', characterId:'harlan_wycliffe' },
  { arc:'frontier_watch_signal_chain', stream:'field', counter:'watchSignalVerifications', characterId:'odran_voss' },
  { arc:'keep_courier_compartmentalization', stream:'civic', counter:'accessScheduleReviews', characterId:'odran_voss' },
  { arc:'dynastic_register_and_household_boundaries', stream:'civic', counter:'dynasticSourceChecks', characterId:'serella_garamov' },
  { arc:'standing_regency_and_command_continuity_drill', stream:'civic', counter:'regencyTriggerExercises', characterId:'aliya_jamiyeva' },
  { arc:'black_banner_readiness_and_returning_line', stream:'field', counter:'readiness24hReviews', characterId:'aldwin_crowe' },
  { arc:'blackthorne_academy_twelve_skill_qualification', stream:'field', counter:'academyStandardsReviews', characterId:'eldar_garamov' },
  { arc:'ironvein_armour_and_contract_chain', stream:'industry', counter:'forgeBatchReconciliations', characterId:'dorrik_vask' },
  { arc:'greybridge_winter_grain_corridor', stream:'civic', counter:'grainCorridorReconciliations', characterId:'harlan_wycliffe' },
  { arc:'mara_market_measure_and_relief', stream:'civic', counter:'marketMeasureReviews', characterId:'mara_venn' },
  { arc:'rellan_freight_bond_and_delivery', stream:'civic', counter:'carrierBondReviews', characterId:'rellan_quist' },
  { arc:'savin_testimony_provenance_and_public_record', stream:'court', counter:'testimonyProvenanceReviews', characterId:'savin_merrow' },
  { arc:'deren_grey_pennon_muster_and_contract', stream:'field', counter:'greyPennonMusterVerifications', characterId:'deren_kaust' },
  { arc:'garran_keep_access_and_household_routine', stream:'civic', counter:'householdAccessReviews', characterId:'garran_holt' },
  { arc:'elowen_clinical_recovery_and_supply', stream:'civic', counter:'medicalRecoveryReviews', characterId:'mistress_elowen' },
  { arc:'garamov_estate_road_and_crossing_maintenance', stream:'civic', counter:'estateMaintenancePlans', characterId:'harlan_wycliffe' },
  { arc:'deep_reach_five_measure_safe_work', stream:'industry', counter:'deepReachHazardInspections', characterId:'harlan_wycliffe' },
  { arc:'widows_wall_memorial_and_sealed_route_inspection', stream:'field', counter:'reliefWitnessVerifications', characterId:'torren_reed' }
];

test('institutional arc choices write bounded, attributed decision records to their correct Domain streams', () => {
  const sim = new GameSimulation({ seed: 20261218 });
  for (const item of CASES) {
    const event = AUTHORED_EVENT_EXPANSION.find(entry => entry.chainId === item.arc && entry.stage === 1);
    assert.ok(event, 'missing institutional stage one: ' + item.arc);
    const choice = event.choices[0];
    assert.equal(choice.effects.domainOperationDelta?.stream, item.stream);
    assert.equal(choice.effects.domainOperationDelta?.characterId, item.characterId);
    sim.state.politics.activeDilemma = event;
    sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== event.id);
    const result = sim.enqueueCommand({ type:'RESOLVE_DILEMMA', eventId:event.id, choiceId:choice.id });
    assert.equal(result.ok, true, 'decision must resolve: ' + item.arc);
  }

  const ledger = getGaramovDomainOperations(sim.state);
  for (const item of CASES) {
    assert.equal(ledger.streams[item.stream][item.counter], 1, item.counter + ' should be recorded once');
    const event = AUTHORED_EVENT_EXPANSION.find(entry => entry.chainId === item.arc && entry.stage === 1);
    const record = ledger.history.find(entry => entry.eventId === event.id);
    assert.ok(record, 'missing history record for ' + item.arc);
    assert.equal(record.characterId, item.characterId);
  }
  assert.equal(ledger.history.length, CASES.length);
  assert.ok(ledger.history.every(record => record.day >= 1 && record.title && record.choiceLabel && record.summary));
});

test('institutional decision ledger survives compacted save/load and is visible in Royal Court', () => {
  const sim = new GameSimulation({ seed: 20261219 });
  for (const item of CASES) {
    const event = AUTHORED_EVENT_EXPANSION.find(entry => entry.chainId === item.arc && entry.stage === 1);
    const choice = event.choices[0];
    sim.state.politics.activeDilemma = event;
    sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== event.id);
    assert.equal(sim.enqueueCommand({ type:'RESOLVE_DILEMMA', eventId:event.id, choiceId:choice.id }).ok, true,
      'the displayed institutional decision must resolve: ' + item.arc);
  }

  const before = getGaramovDomainOperations(sim.state);
  const restored = expandSnapshotObject(compactSnapshotObject(sim.state));
  assert.deepEqual(getGaramovDomainOperations(restored), before);

  const html = renderRoyalCourtDashboardHTML(sim, { courtTab:'realm_intel' });
  assert.match(html, /garamov-domain-operations/);
  assert.match(html, /Tavian Rusk/);
  assert.match(html, /Field-roll verifications: 1/);
  assert.match(html, /Whitebarrow reviews: 1/);
  assert.match(html, /Latest institutional consequences/);
  assert.match(html, /Survey-sheet reconciliations: 1/);
  assert.match(html, /Watch-signal verifications: 1/);
  assert.match(html, /Academy standards reviews: 1/);
  assert.match(html, /Grain corridor reconciliations: 1/);
  assert.match(html, /Market measure reviews: 1/);
  assert.match(html, /Carrier bond reviews: 1/);
  assert.match(html, /Testimony provenance reviews: 1/);
  assert.match(html, /Grey Pennon muster verifications: 1/);
  assert.match(html, /Household access reviews: 1/);
  assert.match(html, /Medical recovery reviews: 1/);
  assert.match(html, /Estate maintenance plans: 1/);
  assert.match(html, /Deep Reach hazard inspections: 1/);
  assert.match(html, /Relief-witness verifications: 1/);
});
