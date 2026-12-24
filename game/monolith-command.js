/**
 * The Monolith's operational command and material ledger.
 * Pure serializable state and deterministic rules; no rendering or runtime dependencies.
 */
export const MONOLITH_COMMANDER_ID = 'leif_halvorsson';

export const LEIF_HALVORSSON_CHARACTER = Object.freeze({
  id: MONOLITH_COMMANDER_ID,
  name: 'Leif Halvorsson',
  title: 'Lord Commander of the Monolith · Keeper of the Great Northern Rampart',
  role: 'frontier_commander',
  polityId: 'garam',
  locationId: 'the_monolith',
  age: 54,
  gender: 'male',
  secondarySpecialism: 'frontier_logistics',
  biography: 'Leif Halvorsson is the sole operational commander of the 300-mile Monolith defence network. At Campaign Day 1 he is fifty-four and directly responsible for a 3,200-person garrison, its watch rotations, stores, repairs, sappers and signal procedures. His own command sector covers forty miles of stone and exposed approaches. Local agriculture produces zero surplus; the nearest river depot is an eighteen-day wagon journey. His authority is measured by the ledger he can sustain, roads that remain passable and men still at their posts.',
  publicStance: 'The Monolith is a standing duty, not a ceremonial posting. The watch is never empty, and no order is sound until its food, fuel, transport, time and manpower are accounted for.',
  hiddenThought: 'A garrison can be defeated by a missing boot, a late wagon or an order that arrives after the pass has closed. The capital must be made to count those things.',
  personality: Object.freeze({
    honour: 82, loyalty: 74, ambition: 28, cynicism: 72, paranoia: 58,
    mercy: 34, greed: 8, pragmatism: 96, courage: 78, discipline: 94,
    martial: 72, diplomacy: 24, patience: 84, empathy: 38
  }),
  initialRelation: Object.freeze({ trust: 78, standing: 84, deterrence: 62 })
});

export const MONOLITH_COMMAND_CONSTANTS = Object.freeze({
  networkMiles: 300,
  directCommandSectorMiles: 40,
  authorizedGarrison: 3200,
  nearestRiverDepotTransitDays: 18,
  fairDispatchDaysMin: 9,
  fairDispatchDaysMax: 14,
  blizzardDispatchDays: 26,
  payrollArrearsMinDays: 60,
  payrollArrearsMaxDays: 90,
  reducedRotationFrostbiteThresholdDays: 30,
  southernRecallStrength: 800,
  southernEscortStrength: 600
});

const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
const clone = value => JSON.parse(JSON.stringify(value));

export function createInitialMonolithCommandState() {
  return {
    version: 1,
    commanderId: MONOLITH_COMMANDER_ID,
    commandTitle: LEIF_HALVORSSON_CHARACTER.title,
    authority: {
      sovereignId: 'rovan_iii',
      imperialArmyCommanderId: 'hadran_keld',
      northernPoliticalWardenId: 'valric_thornwall',
      operationalCommanderId: MONOLITH_COMMANDER_ID,
      jurisdiction: 'the_monolith_only'
    },
    network: {
      networkMiles: 300,
      directCommandSectorMiles: 40,
      nearestRiverDepotTransitDays: 18,
      localAgricultureSurplusT: 0,
      heavyCavalryUsableOnSwitchbacks: false,
      approvedTerrainForces: ['dismounted_pike_blocks', 'crossbow_blocks', 'sapper_teams', 'signal_beacon_runners']
    },
    garrison: {
      authorized: 3200,
      onLine: 3200,
      detached: 0,
      rotationIntegrityPct: 100,
      watchCoveragePct: 100,
      keyPassesBlind: false,
      daysBelowFullStrength: 0,
      frostbiteCasualtyRiskMultiplier: 1
    },
    payroll: {
      arrearsDays: 60,
      arrearsMinDays: 60,
      arrearsMaxDays: 90,
      scripBatchesIssued: 0,
      silverReceivedSM: 0,
      redeemableAt: ['Imperial salt-houses', 'Imperial timber yards'],
      officialTender: false
    },
    resources: {
      receivedGrainT: 0,
      timberDemandIndex: 0,
      foresterTension: 0,
      charcoalOutputPct: 100,
      borderClanFeudLevel: 0,
      civilianTrustDelta: 0,
      outlyingHayBurned: false,
      informalWoolIronTradeVolume: 0
    },
    environment: {
      isWinter: false,
      horseLosses: 0,
      desertionPressure: 0,
      roadConditionPct: 100
    },
    risks: {
      chanceryInquiryRisk: 0,
      royalDisobedienceCount: 0,
      quietMutinyStatus: 'none'
    },
    pendingDispatches: [],
    pendingDecisions: [],
    deliveredReports: [],
    orderLog: [],
    lastUpdatedDay: 1
  };
}

export function ensureMonolithCommandState(raw) {
  const base = createInitialMonolithCommandState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  for (const [key, value] of Object.entries(base)) {
    if (raw[key] === undefined || raw[key] === null) raw[key] = clone(value);
  }
  for (const key of ['authority', 'network', 'garrison', 'payroll', 'resources', 'environment', 'risks']) {
    raw[key] = { ...base[key], ...(raw[key] || {}) };
  }
  for (const [key, cap] of Object.entries({
    pendingDispatches: 32, pendingDecisions: 16, deliveredReports: 32, orderLog: 100
  })) {
    raw[key] = Array.isArray(raw[key]) ? raw[key].slice(-cap).map(clone) : [];
  }
  return raw;
}

export function getMonolithDispatchTravelDays(day = 1, weather = {}) {
  const blizzard = weather?.isBlizzard === true || /blizzard|whiteout/i.test(String(weather?.activeAlert || ''));
  return blizzard ? 26 : 9 + ((Math.max(1, Math.floor(Number(day) || 1)) - 1) % 6);
}

function recordOrder(state, day, issuerId, order, message, effects = {}) {
  state.orderLog.unshift({ day, issuerId, order, message, effects: clone(effects) });
  if (state.orderLog.length > 100) state.orderLog.length = 100;
  state.lastUpdatedDay = day;
}

function queueDispatch(state, { day, fromId, toId, kind, travelDays, payload = {} }) {
  const id = `monolith_${kind}_d${day}_${state.pendingDispatches.length + 1}`;
  state.pendingDispatches.push({
    id, kind, fromId, toId, dispatchedDay: day,
    daysRemaining: travelDays, payload: clone(payload), status: 'in_transit'
  });
  if (state.pendingDispatches.length > 32) state.pendingDispatches.shift();
  return id;
}

function reconcileCoverage(state) {
  const garrison = state.garrison;
  garrison.onLine = clamp(garrison.onLine, 0, garrison.authorized);
  garrison.detached = Math.max(0, garrison.authorized - garrison.onLine);
  garrison.rotationIntegrityPct = Math.round((garrison.onLine / garrison.authorized) * 100);
  garrison.watchCoveragePct = garrison.rotationIntegrityPct;
  garrison.keyPassesBlind = garrison.onLine <= 2600 && garrison.detached > 0;
  if (garrison.onLine >= garrison.authorized) {
    garrison.daysBelowFullStrength = 0;
    garrison.frostbiteCasualtyRiskMultiplier = 1;
  }
}

/**
 * Resolve a command from its actual institutional issuer.
 * The caller must supply a trusted issuer; UI/player payloads must never be treated as proof
 * that Rovan, Hadran, Leif or Aliya has signed a dispatch.
 */
export function applyMonolithCommandOrder(rawState, order, context = {}) {
  const state = ensureMonolithCommandState(rawState);
  const issuerId = String(context.issuerId || '');
  const day = Math.max(1, Math.floor(Number(context.day) || 1));
  const weather = context.weather || {};
  const economy = context.economy || {};
  const tonnes = Number(context.tonnes ?? 0);
  const fail = message => ({ ok: false, message, state });
  const succeed = (message, effects = {}) => {
    recordOrder(state, day, issuerId, order, message, effects);
    return { ok: true, message, effects, state };
  };
  const isLeif = issuerId === MONOLITH_COMMANDER_ID;
  const isImperialCommand = issuerId === 'rovan_iii' || issuerId === 'hadran_keld';

  switch (order) {
    case 'report_to_hadran': {
      if (!isLeif) return fail('Only Leif Halvorsson may dispatch a Monolith operational report.');
      const travelDays = getMonolithDispatchTravelDays(day, weather);
      const dispatchId = queueDispatch(state, {
        day, fromId: MONOLITH_COMMANDER_ID, toId: 'hadran_keld',
        kind: 'frontier_report', travelDays,
        payload: { subject: String(context.subject || 'Watch strength, stores and pass conditions') }
      });
      return succeed(`Leif sealed a frontier report for Hadran Keld; relay arrival is scheduled in ${travelDays} days.`, { dispatchId, travelDays });
    }
    case 'request_southern_recall': {
      if (!isImperialCommand) return fail('Only King Rovan III or Grand Constable Hadran Keld may request a southern recall.');
      const travelDays = getMonolithDispatchTravelDays(day, weather);
      const dispatchId = queueDispatch(state, {
        day, fromId: issuerId, toId: MONOLITH_COMMANDER_ID,
        kind: 'royal_recall', travelDays,
        payload: { troops: 800, theatre: 'southern_succession_war' }
      });
      return succeed(`The request for 800 Monolith pikemen entered the relay chain; Leif will not receive it before ${travelDays} days.`, { dispatchId, travelDays, troops: 800 });
    }
    case 'comply_with_southern_recall': {
      if (!isLeif) return fail('The operational recall decision belongs to Lord Commander Leif Halvorsson.');
      const decision = state.pendingDecisions.find(item => item.kind === 'royal_recall' && item.status === 'awaiting_commander');
      if (!decision) return fail('No authenticated southern recall has reached the Monolith command desk.');
      if (state.garrison.onLine < 800) return fail('The requested 800 cannot be detached from the strength currently on the line.');
      state.garrison.onLine -= 800;
      decision.status = 'accepted';
      decision.decidedDay = day;
      reconcileCoverage(state);
      return succeed(`Leif released 800 veterans south. The Monolith line is now ${state.garrison.onLine.toLocaleString()} of 3,200; rotation strain begins.`, {
        released: 800, onLine: state.garrison.onLine, rotationIntegrityPct: state.garrison.rotationIntegrityPct
      });
    }
    case 'refuse_abandon_watch': {
      if (!isLeif) return fail('Only Leif Halvorsson may record his refusal to abandon the Watch.');
      const decision = state.pendingDecisions.find(item => item.kind === 'royal_recall' && item.status === 'awaiting_commander');
      if (!decision) return fail('No authenticated southern recall is awaiting a decision.');
      decision.status = 'refused';
      decision.decidedDay = day;
      state.risks.royalDisobedienceCount += 1;
      state.risks.quietMutinyStatus = 'active';
      return succeed('Leif refused the recall that would leave the Monolith watch untenable. Quiet mutiny and royal disobedience are recorded, not erased as an administrative misunderstanding.', {
        quietMutinyStatus: 'active', royalDisobedienceCount: state.risks.royalDisobedienceCount
      });
    }
    case 'escort_southern_supply': {
      if (!isLeif) return fail('Only Leif Halvorsson may detach the Monolith escort.');
      if (state.garrison.onLine < 2600) return fail('The garrison cannot spare another 600 without first restoring the rotation.');
      state.garrison.onLine -= 600;
      reconcileCoverage(state);
      return succeed('Leif detached 600 men to escort the southern supply convoy. Two key approaches are recorded as under-covered until the escort returns.', {
        detached: 600, onLine: state.garrison.onLine, keyPassesBlind: true
      });
    }
    case 'restore_detachments': {
      if (!isLeif) return fail('Only Leif Halvorsson may certify that detached troops have returned to their watch posts.');
      const returned = state.garrison.detached;
      state.garrison.onLine = state.garrison.authorized;
      reconcileCoverage(state);
      return succeed(`${returned.toLocaleString()} detached men returned to the Monolith rotation; full watch coverage is restored.`, { returned, onLine: state.garrison.onLine });
    }
    case 'reinforce_eastern_watch': {
      if (!isLeif) return fail('Only Leif Halvorsson may issue a local eastern-watch reinforcement order.');
      state.resources.timberDemandIndex += 1;
      state.resources.foresterTension = clamp(state.resources.foresterTension + 6, 0, 100);
      state.resources.charcoalOutputPct = clamp(state.resources.charcoalOutputPct - 3, 0, 100);
      return succeed('Eastern watch reinforcement began. Lower-valley cutting pressure rose, Valric Thornwall’s foresters recorded a dispute, and local charcoal output fell three points.', {
        timberDemandIndex: state.resources.timberDemandIndex,
        foresterTension: state.resources.foresterTension,
        charcoalOutputPct: state.resources.charcoalOutputPct
      });
    }
    case 'raid_border_clans_for_cattle': {
      if (!isLeif) return fail('Only Leif Halvorsson may authorize a cattle raid in the Monolith supply emergency.');
      state.resources.borderClanFeudLevel = clamp(state.resources.borderClanFeudLevel + 1, 0, 100);
      return succeed('A cattle raid supplied immediate stores at the cost of a new border-clan blood feud; retaliation is now a recorded risk.', {
        borderClanFeudLevel: state.resources.borderClanFeudLevel, retaliationRisk: true
      });
    }
    case 'burn_outlying_hay': {
      if (!isLeif) return fail('Only Leif Halvorsson may authorize denial of forage around an exposed approach.');
      state.resources.outlyingHayBurned = true;
      state.resources.civilianTrustDelta = clamp(state.resources.civilianTrustDelta - 12, -100, 0);
      return succeed('Outlying winter hay was burned to deny raiders forage. Villager trust fell; the loss remains visible in the local record.', {
        civilianTrustDelta: state.resources.civilianTrustDelta, civilianCost: true
      });
    }
    case 'issue_pay_scrip': {
      if (!isLeif) return fail('Only Leif Halvorsson may issue local scrip against the unpaid garrison account.');
      state.payroll.scripBatchesIssued += 1;
      state.resources.informalWoolIronTradeVolume += 1;
      return succeed('Leif issued a scrip batch redeemable at Imperial salt-houses and timber yards. It is not silver pay or lawful imperial tender, and the arrears remain on the ledger.', {
        scripBatchesIssued: state.payroll.scripBatchesIssued,
        arrearsDays: state.payroll.arrearsDays,
        officialTender: false
      });
    }
    case 'delay_royal_order_on_pass_condition': {
      if (!isLeif) return fail('Only Leif Halvorsson may delay a received march order on a pass-condition report.');
      state.risks.chanceryInquiryRisk = clamp(state.risks.chanceryInquiryRisk + 12, 0, 100);
      return succeed('Leif delayed the southern march by reporting the courier horse unfit and the passes unsafe. Watch readiness remained; a chancery audit risk was created rather than erased.', {
        chanceryInquiryRisk: state.risks.chanceryInquiryRisk,
        statedReason: 'courier horse unfit; pass not cleared',
        privateReason: 'preserve the Monolith rotation'
      });
    }
    case 'request_domain_grain': {
      if (issuerId !== 'eldar_garamov') return fail('Only Grand Duke Eldar may request a voluntary Domain grain dispatch.');
      if (!Number.isFinite(tonnes) || tonnes <= 0) return fail('A grain request requires positive declared tonnage.');
      if (!Number.isFinite(Number(economy.grainStoresT)) || Number(economy.grainStoresT) < tonnes) {
        return fail('The Domain ledger does not contain the requested grain tonnage.');
      }
      if (state.pendingDecisions.some(item => item.kind === 'domain_grain_request' && item.status === 'awaiting_civil_regent')) {
        return fail('A Domain grain request is already awaiting Aliya’s civil-store review.');
      }
      const requestId = `monolith_grain_request_d${day}_${state.pendingDecisions.length + 1}`;
      state.pendingDecisions.unshift({
        id: requestId, kind: 'domain_grain_request', tonnes, status: 'awaiting_civil_regent',
        requestedBy: 'eldar_garamov', requestedDay: day, decisionMakerId: 'aliya_jamiyeva'
      });
      return succeed(`Eldar requested ${tonnes.toLocaleString()} tonnes for the Monolith. Aliya will review the release against the Domain’s 150-tonne protected reserve; no grain has been deducted and no convoy has departed.`, {
        requestId, tonnes, currentDomainGrainT: Number(economy.grainStoresT), protectedReserveT: 150
      });
    }
    case 'withhold_domain_grain': {
      if (issuerId !== 'eldar_garamov') return fail('Only the Domain sovereign may record a decision to withhold a voluntary grain offer.');
      return succeed('The Domain withheld a voluntary winter-grain convoy. Leif must work from the existing Monolith stores and choose between exposed passes, local retaliation or an under-covered escort.', {
        grainWithheld: true
      });
    }
    default:
      return fail(`Unknown Monolith order: ${String(order || '(empty)')}.`);
  }
}

export function tickMonolithCommandDaily(rawState, { day = 1, isWinter = false, isBlizzard = false, economy = null } = {}) {
  const state = ensureMonolithCommandState(rawState);
  const events = [];
  state.lastUpdatedDay = Math.max(1, Math.floor(Number(day) || 1));
  state.payroll.arrearsDays = clamp(state.payroll.arrearsDays + 1, state.payroll.arrearsMinDays, state.payroll.arrearsMaxDays);

  if (isWinter && !state.environment.isWinter) {
    state.environment.desertionPressure = clamp(state.environment.desertionPressure + 4, 0, 100);
    events.push('The first hard freeze increased desertion pressure before the Watch had recovered its stores.');
  }
  if (!isWinter && state.environment.isWinter) {
    state.environment.horseLosses += 1;
    state.environment.roadConditionPct = clamp(state.environment.roadConditionPct - 5, 0, 100);
    events.push('The thaw cost the Monolith a pack horse and damaged the upper road; replacement transport is not assumed.');
  }
  state.environment.isWinter = Boolean(isWinter);
  if (isBlizzard) state.environment.roadConditionPct = clamp(state.environment.roadConditionPct - 1, 0, 100);

  if (state.garrison.onLine < state.garrison.authorized) {
    state.garrison.daysBelowFullStrength += 1;
    if (state.garrison.onLine <= 2400 && state.garrison.daysBelowFullStrength >= 30 && state.garrison.frostbiteCasualtyRiskMultiplier < 3) {
      state.garrison.frostbiteCasualtyRiskMultiplier = 3;
      events.push('Thirty days at 2,400 or fewer on-line defenders tripled recorded frostbite-casualty risk. No casualty total is assumed; exposure remains for a verified return.');
    }
  } else {
    state.garrison.daysBelowFullStrength = 0;
    state.garrison.frostbiteCasualtyRiskMultiplier = 1;
  }

  for (const dispatch of state.pendingDispatches) {
    if (dispatch.status !== 'in_transit') continue;
    dispatch.daysRemaining = Math.max(0, Number(dispatch.daysRemaining || 0) - 1);
    if (dispatch.daysRemaining > 0) continue;
    dispatch.status = 'delivered';
    dispatch.arrivalDay = state.lastUpdatedDay;
    if (dispatch.kind === 'frontier_report') {
      state.deliveredReports.unshift(clone(dispatch));
      events.push(`Leif’s report reached Hadran Keld after ${state.lastUpdatedDay - dispatch.dispatchedDay} days; information at the capital begins only now.`);
    } else if (dispatch.kind === 'royal_recall') {
      state.pendingDecisions.unshift({
        id: dispatch.id, kind: 'royal_recall', issuerId: dispatch.fromId, troops: 800,
        status: 'awaiting_commander', receivedDay: state.lastUpdatedDay
      });
      events.push('A royal request for 800 pikemen reached Leif. It did not detach troops automatically.');
    } else if (dispatch.kind === 'grain_convoy') {
      state.resources.receivedGrainT += Number(dispatch.payload?.tonnes || 0);
      events.push(`A Domain grain convoy arrived after eighteen days; ${Number(dispatch.payload?.tonnes || 0).toLocaleString()} tonnes entered the receiving ledger.`);
    }
  }
  // Aliya's independent civil-regency review occurs after the request is logged, not at the
  // moment Eldar asks. A convoy is dispatched only if the actual Domain ledger retains 150 t.
  for (const request of state.pendingDecisions) {
    if (request.kind !== 'domain_grain_request' || request.status !== 'awaiting_civil_regent') continue;
    const available = Number(economy?.grainStoresT);
    const tonnes = Number(request.tonnes);
    if (!Number.isFinite(available) || !Number.isFinite(tonnes) || tonnes <= 0 || available - tonnes < 150) {
      request.status = 'refused';
      request.decidedBy = 'aliya_jamiyeva';
      request.decidedDay = state.lastUpdatedDay;
      request.reason = 'The requested release would breach the Domain’s protected 150-tonne reserve or the current store ledger is unavailable.';
      events.push(`Aliya refused the ${Number.isFinite(tonnes) ? tonnes.toLocaleString() : 'proposed'}-tonne Monolith request: the Domain’s protected 150-tonne reserve would be breached. No grain was deducted.`);
      continue;
    }
    economy.grainStoresT = available - tonnes;
    const dispatchId = queueDispatch(state, {
      day: state.lastUpdatedDay, fromId: 'garamov_domain', toId: 'the_monolith',
      kind: 'grain_convoy', travelDays: 18, payload: { tonnes, requestId: request.id, countersignedBy: 'aliya_jamiyeva' }
    });
    request.status = 'countersigned_and_dispatched';
    request.decidedBy = 'aliya_jamiyeva';
    request.decidedDay = state.lastUpdatedDay;
    request.dispatchId = dispatchId;
    request.reason = 'Aliya authorized the voluntary release after the protected reserve check.';
    recordOrder(state, state.lastUpdatedDay, 'aliya_jamiyeva', 'countersign_domain_grain', `Aliya countersigned ${tonnes.toLocaleString()} tonnes for the Monolith; the eighteen-day convoy is now in transit.`, {
      requestId: request.id, dispatchId, tonnes, remainingDomainGrainT: economy.grainStoresT, protectedReserveT: 150
    });
    events.push(`Aliya countersigned ${tonnes.toLocaleString()} tonnes for the Monolith. The Domain store fell to ${economy.grainStoresT.toLocaleString()} tonnes; the convoy has begun its eighteen-day journey.`);
  }

  state.pendingDispatches = state.pendingDispatches.filter(item => item.status === 'in_transit').slice(-32);
  state.pendingDecisions = state.pendingDecisions.slice(0, 16);
  state.deliveredReports = state.deliveredReports.slice(0, 32);
  return events;
}

export function validateMonolithCommandState(state) {
  const errors = [];
  if (!state || typeof state !== 'object') return { ok: false, errors: ['Monolith command state is missing.'] };
  if (state.commanderId !== MONOLITH_COMMANDER_ID) errors.push('Leif must remain the sole operational commander.');
  if (state.garrison?.authorized !== 3200) errors.push('The Monolith authorized garrison must remain 3,200.');
  if (state.network?.networkMiles !== 300 || state.network?.directCommandSectorMiles !== 40) errors.push('Network and direct command sector lengths must remain distinct.');
  if (state.network?.localAgricultureSurplusT !== 0) errors.push('Local agricultural surplus must remain zero.');
  if (state.garrison?.onLine < 0 || state.garrison?.onLine > state.garrison?.authorized) errors.push('On-line garrison exceeds authorized strength.');
  if (state.payroll?.arrearsDays < 60 || state.payroll?.arrearsDays > 90) errors.push('Payroll arrears must remain within sixty to ninety days.');
  return { ok: errors.length === 0, errors };
}
