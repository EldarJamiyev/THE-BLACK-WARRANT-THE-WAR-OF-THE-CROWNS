/**
 * Persistent decision ledger for existing Garamov Domain institutions.
 * Entries record accepted player choices; they do not create units, offices or resources.
 */
const STREAMS = Object.freeze({
  civic: ['auditedContributionSchedules','provisionalContributionPlans','coerciveRequisitions','seedSafeguards','compensationPlans','appealRoutes','unreviewedContributionOrders','accessScheduleReviews','courierHandoverAudits','counterWatchProceduralFindings','dynasticSourceChecks','familyCorrespondenceChecks','householdBoundaryReviews','regencyTriggerExercises','continuityDrillRecordAudits','grainCorridorReconciliations','winterGrainNeedReviews','householdDeliveryNotices','marketMeasureReviews','marketReceiptReconciliations','carrierBondReviews','freightHandoverAudits','dispatchReceiptReconciliations','householdAccessReviews','staffRotaReviews','clinicalSupplyReconciliations','medicalRecoveryReviews','estateMaintenancePlans','roadCrossingInspections','routeConditionReviews','estateDeliveryNotices'],
  court: ['customaryClaimsReviewed','temporaryAccessOrders','routeClosureOrders','independentSurveys','witnessHearings','proceduralFindings','reasonedPrecedents','compensationJudgements','emergencyRestrictions','whitebarrowRestitutionReviews','unreviewedRestitutionSchedules','indemnityTaxSeparations','treasuryReceiptReconciliations','commandResponsibilityFindings','testimonyProvenanceReviews','sourceCopyComparisons','witnessConsentChecks','publicRecordCorrections'],
  industry: ['galleryInspections','protectiveClosures','continuedExtractionOrders','repairPrograms','alternativeWorkPlans','productionPressureOrders','safetyCertifications','guildArbitrations','emergencyOutputOrders','forgeBatchReconciliations','mineSafetyStopWorkOrders','fuelReceiptVerifications','armourServiceabilityInspections','deepReachHazardInspections','deepReachSafetyClosures','airWaterSafetyReviews','reserveWorkLimitReviews'],
  field: ['fieldRollVerifications','limitedRecoveryPlans','alarmEscalations','ncoRotationReviews','returningLineProtocolsPublished','fieldRollAudits','prematureVictoryDispatches','surveySheetReconciliations','externalPassageVerifications','pillarLedgerAudits','watchSignalVerifications','watchRelayCrossChecks','frontierRegisterChecks','readiness24hReviews','readiness72hMusters','readiness7dMusters','mountPoolInspections','returningLineRollAudits','academyStandardsReviews','mountedAssessmentReviews','armouryServiceabilityReviews','greyPennonMusterVerifications','companyAuthorityChecks','musterContractAudits','widowWallMaintenanceInspections','sealedRouteBoundaryChecks','reliefWitnessVerifications']
});

export function createInitialGaramovDomainOperations() {
  return {
    version: 1,
    streams: Object.fromEntries(Object.entries(STREAMS).map(([stream, counters]) => [
      stream, Object.fromEntries(counters.map(key => [key, 0]))
    ])),
    history: []
  };
}

export function ensureGaramovDomainOperations(state) {
  if (!state || typeof state !== 'object') return null;
  if (!state.politics || typeof state.politics !== 'object') state.politics = {};
  let ledger = state.politics.garamovDomainOperations;
  if (!ledger || typeof ledger !== 'object' || ledger.version !== 1) {
    ledger = state.politics.garamovDomainOperations = createInitialGaramovDomainOperations();
  }
  if (!ledger.streams || typeof ledger.streams !== 'object') ledger.streams = {};
  for (const [stream, counters] of Object.entries(STREAMS)) {
    if (!ledger.streams[stream] || typeof ledger.streams[stream] !== 'object') ledger.streams[stream] = {};
    for (const key of counters) {
      if (!Number.isFinite(Number(ledger.streams[stream][key]))) ledger.streams[stream][key] = 0;
    }
  }
  if (!Array.isArray(ledger.history)) ledger.history = [];
  return ledger;
}

export function applyGaramovDomainOperationDelta(state, delta, context = {}) {
  const ledger = ensureGaramovDomainOperations(state);
  if (!ledger || !delta || !Object.hasOwn(STREAMS, delta.stream)) return { applied:false, reason:'invalid_stream' };
  const allowed = new Set(STREAMS[delta.stream]);
  const appliedCounters = {};
  for (const [key, rawValue] of Object.entries(delta.counters || {})) {
    if (!allowed.has(key)) continue;
    const amount = Math.max(0, Math.min(1000, Math.trunc(Number(rawValue) || 0)));
    if (!amount) continue;
    ledger.streams[delta.stream][key] = Math.min(1000000, ledger.streams[delta.stream][key] + amount);
    appliedCounters[key] = amount;
  }
  if (!Object.keys(appliedCounters).length) return { applied:false, reason:'no_valid_counters' };
  const record = {
    id: 'domain_ops_' + String(context.eventId || 'event') + '_' + (ledger.history.length + 1),
    day: Math.max(1, Math.floor(Number(context.day) || 1)),
    stream: delta.stream,
    characterId: String(delta.characterId || '').slice(0,64) || null,
    location: String(context.location || '').slice(0,100) || null,
    eventId: String(context.eventId || '').slice(0,100),
    title: String(context.title || '').slice(0,180),
    choiceLabel: String(context.choiceLabel || '').slice(0,180),
    summary: String(delta.summary || '').slice(0,260),
    counters: appliedCounters
  };
  ledger.history.unshift(record);
  if (ledger.history.length > 60) ledger.history.length = 60;
  return { applied:true, record };
}

export function getGaramovDomainOperations(state) {
  return ensureGaramovDomainOperations(state) || createInitialGaramovDomainOperations();
}
