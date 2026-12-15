/**
 * Priority 1 — Royal Court Intelligence Dashboard (Sprint 5)
 *
 * Scannable, calm, information-dense political command hub grounded strictly in
 * Sprint 4 Living Realm selectors and canonical Story Cards.
 *
 * Sections (collapsible detail panels for calm scannability):
 *  - Daily Briefing (high-priority shifts, threats, opportunities, last tick deltas)
 *  - Royal Dispatches (origin, dispatch/arrival timing, delay status, Confirmed/Reported/Unverified Rumor)
 *  - Political Situation (Seven Empires, Valedorn succession, Electors, pacts, rivalries)
 *  - Economic Situation (active vs disrupted trade corridors, grain/steel pressure, fiscal state)
 *  - Military Situation (Black Banner & Garamov Domain strictly separated from Garam Imperial Army)
 *  - Chronicle Preview (latest entries with direct deep-links into characters, locations, full Chronicle)
 *  - Sovereign Council & Parley Roster (preserving War Council, Writ Seal, Courier Intercepts, Delegations)
 */

import { ART_ASSETS, CANON_CHARACTERS, formatArtUrl, getCharacterPortraitMarkup } from '../canon-data.js';
import { getGeminiBridgeStatus } from '../gemini-bridge.js';
import { storyCardBridge } from '../story-card-bridge.js';
import { esc } from '../ui-chrome.js';
import {
  selectDailyBriefing,
  selectRoyalDispatches,
  selectPoliticalSituation,
  selectEconomicSituation,
  selectMilitarySituation,
  selectFilteredChronicle,
  selectContinentalHousesAndInstitutions,
  selectGovernedContinentSummary,
  selectCourierAndIntelligenceLedger,
  selectContextualActionBar,
  getCharacterById,
  getSettlementById
} from '../selectors/world-intelligence.js';
import { getGuidedFirstWeekBriefing } from '../onboarding.js';
import { AUTHORED_EVENT_EXPANSION } from '../authored-event-expansion.js';
import { evaluateGreatGatheringBargains } from '../war-council-engine.js';

function entityLinkButton(ref, label) {
  if (!ref || !ref.id) return esc(label);
  if (ref.type === 'character') {
    return `<button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(ref.id)}">${esc(label)}</button>`;
  }
  if (ref.type === 'location') {
    return `<button type="button" class="intel-link" data-action="focus-location" data-id="${esc(ref.id)}">${esc(label)}</button>`;
  }
  if (ref.type === 'polity') {
    return `<button type="button" class="intel-link" data-action="focus-polity" data-id="${esc(ref.id)}">${esc(label)}</button>`;
  }
  if (ref.type === 'event') {
    return `<button type="button" class="intel-link" data-action="open-chronicle-event" data-id="${esc(ref.id)}">${esc(label)}</button>`;
  }
  return esc(label);
}

function reliabilityToneClass(tag) {
  if (tag === 'Confirmed') return 'intel-rel-confirmed';
  if (tag === 'Unverified Rumor') return 'intel-rel-rumor';
  return 'intel-rel-reported';
}

export function buildSovereignBriefingCards(sim) {
  const s = sim?.state || {};
  const economics = selectEconomicSituation(sim);
  const politics = selectPoliticalSituation(sim);
  const dispatches = selectRoyalDispatches(sim);
  const anomalies = (s.intelligence?.anomalies || []).filter(a => a && a.status !== 'resolved' && !a.resolved);
  const pendingPacts = (s.livingRealm?.diplomaticPacts || []).filter(p => p && (p.status === 'pending_response' || p.status === 'proposed'));
  const cards = [];

  if (economics.available && (economics.shortageRisk === 'critical' || economics.shortageRisk === 'rationing' || economics.grainStoresT < 1300)) {
    cards.push({
      category: 'Urgent',
      title: `Winter Granary Margin (${economics.grainStoresT.toLocaleString()} t · ${economics.grainWeeks} wks)`,
      summary: `30-day projection is ${economics.projectedGrain30d.toLocaleString()} t (${economics.shortageRisk} risk; primary factor: ${String(economics.primaryShortageCause || 'winter_draw').replace(/_/g, ' ')}).`,
      recommendation: 'Consult Grand Duchess Aliya in the War Council or contract a Goldmere grain convoy via Frostgate Exchange Yard.',
      actionLabel: 'Open Trade & Granary →',
      actionType: 'open-drawer',
      actionTarget: 'trade'
    });
  }

  if (pendingPacts.length > 0) {
    const p = pendingPacts[0];
    cards.push({
      category: 'Decision',
      title: `Awaiting Your Seal: ${p.label || 'Diplomatic Charter'}`,
      summary: `${p.terms || 'Foreign envoys await House Garamov ratification before the response deadline.'}`,
      recommendation: 'Review the treaty terms in the Diplomacy & Electors drawer to accept or decline before the courier departs.',
      actionLabel: 'Review Pending Pacts →',
      actionType: 'open-drawer',
      actionTarget: 'diplomacy'
    });
  } else if (anomalies.length > 0) {
    const a = anomalies[0];
    cards.push({
      category: 'Urgent',
      title: `Chancery Cipher Anomaly: ${a.title || a.id}`,
      summary: `Counter-intelligence flagged an unresolved trace (${a.suspectId || 'Upper Keep channel'}).`,
      recommendation: 'Confront the suspect privately or place the cipher channel under surveillance in the Espionage drawer.',
      actionLabel: 'Inspect Cipher Desk →',
      actionType: 'open-drawer',
      actionTarget: 'intrigue'
    });
  }

  const pendingAudiences = Array.isArray(s.livingRealm?.pendingAudiences) ? s.livingRealm.pendingAudiences : [];
  if (pendingAudiences.length > 0) {
    const aud = pendingAudiences[0];
    cards.push({
      category: aud.epistemicTag === 'HEARSAY' ? 'Hearsay Audience' : 'Proactive Audience',
      title: aud.headline || `${aud.characterName} requests an audience`,
      summary: `[${aud.epistemicTag || 'WITNESSED'}] ${aud.summary}`,
      recommendation: `Meet ${aud.characterName} directly in Parley before resentment or rumor distorts their political alignment.`,
      actionLabel: `Grant Audience (${aud.characterName}) →`,
      actionType: 'open-parley',
      actionTarget: aud.characterId
    });
  }

  const electorsForEldar = politics.available ? politics.electorsForEldar : 1;
  if (electorsForEldar < 4) {
    cards.push({
      category: 'Opportunity',
      title: `Electoral Recognition (${electorsForEldar} / 4 Required of 7 Electors)`,
      summary: `High Throne recognition requires 4 authenticated Elector seals. ${7 - electorsForEldar} Electors remain uncommitted or aligned elsewhere.`,
      recommendation: 'Open Parley with Countess Elsbeth of Goldmere or King Rovan III, or convene the Inner Circle War Council.',
      actionLabel: 'Convene War Council →',
      actionType: 'open-war-council',
      actionTarget: ''
    });
  }

  const bb = s.logistics?.blackBanner || {};
  cards.push({
    category: 'Observation',
    title: `Black Banner Readiness (${bb.mobilizedStrength || 200} / ${bb.totalSworn || 1000} Sworn · ${bb.musterStage || 'cadre'})`,
    summary: `Domain frontier is sealed across 565.0 km (121 pillars). ${dispatches.available && dispatches.pendingCount ? `${dispatches.pendingCount} royal dispatch(es) in transit.` : 'Frostgate Outer Hall holds steady.'}`,
    recommendation: 'Maintain 200 central cadre for low grain burn, or stage Cedric Ravenshield’s 24h muster (420 arms) before marching.',
    actionLabel: 'Inspect Black Banner →',
    actionType: 'open-drawer',
    actionTarget: 'military'
  });

  return cards.slice(0, 4);
}


/**
 * Seven-act campaign spine derived from the authoritative live simulation.
 * This is a player-facing projection over existing state, not a second quest system:
 * it creates no synthetic objectives, story flags, outcomes, or persistent records.
 */
export function buildCrownCrisisLedgerModel(sim) {
  const s = sim?.state || {};
  const politicsState = s.politics || {};
  const political = selectPoliticalSituation(sim);
  const dispatches = selectRoyalDispatches(sim);
  const governed = selectGovernedContinentSummary(sim);

  const inquiry = politicsState.sealsInquiry || {};
  const inquiryEvidence = Array.isArray(inquiry.evidenceTags) ? inquiry.evidenceTags.length : 0;
  const anomalies = (s.intelligence?.anomalies || [])
    .filter(item => item && item.status !== "resolved" && !item.resolved).length;
  const kingResolution = inquiry.resolution || null;

  const dispatchItems = dispatches.available && Array.isArray(dispatches.items) ? dispatches.items : [];
  const pendingDispatches = dispatchItems.filter(item => !item.response).length;
  const inTransitDispatches = dispatchItems.filter(item =>
    /en route|delayed|arrives/i.test(String(item.status || ""))
  ).length;

  const electorSupport = political.available ? Number(political.electorsForEldar || 0) : null;
  const electorTotal = political.available ? Number(political.electorsTotal || 7) : 7;
  const cassianInquiry = politicsState.cassianInquiry || {};
  const veiledCourtExposed = politicsState.veiledCourtExposed === true;
  const cassianStage = String(cassianInquiry.stage || "").trim();

  const highUnrestPolities = political.available
    ? political.polities.filter(polity => Number.isFinite(polity.avgUnrest) && polity.avgUnrest >= 35)
    : [];
  const activeCivicCrises = governed.available ? Number(governed.activeCrisisCount || 0) : null;
  const siegeSource = s.logistics?.activeSieges;
  const activeSieges = (Array.isArray(siegeSource) ? siegeSource : Object.values(siegeSource || {}))
    .filter(siege => siege && !["lifted", "resolved"].includes(String(siege.status || "").toLowerCase()));
  const highWarExhaustion = political.available
    ? political.polities.filter(polity => Number(polity.warExhaustion || 0) >= 55)
    : [];

  const autonomousHousehold = [
    { id: "aliya_jamiyeva", name: "Aliya Jamiyeva", office: "Civil regency" },
    { id: "serella_garamov", name: "Serella Garamov", office: "Dynastic counsel and register" },
    { id: "cedric_ravenshield", name: "Cedric Ravenshield", office: "Black Banner command" }
  ].map(person => {
    const agent = s.livingRealm?.npcAgents?.[person.id] || null;
    const history = Array.isArray(agent?.actionHistory) ? agent.actionHistory.slice(-3) : [];
    return {
      ...person,
      hasAgent: Boolean(agent),
      lastAction: agent?.lastAction ? String(agent.lastAction) : null,
      lastActionType: agent?.lastActionType ? String(agent.lastActionType) : null,
      lastActionDay: Number.isFinite(Number(agent?.lastActionDay)) && Number(agent.lastActionDay) > 0 ? Number(agent.lastActionDay) : null,
      actionHistory: history.map(item => ({ actionType: String(item.actionType || ""), day: Number(item.day || 0) }))
    };
  });
  const campaignDay = Math.max(1, Number(s.meta?.totalDaysElapsed || 0) + 1);
  const diplomaticChainId = "aurevannis_customs_passage";
  const diplomaticChainOutcomes = politicsState.authoredEventOutcomes?.[diplomaticChainId] || {};
  const activeDilemma = politicsState.activeDilemma || null;
  const diplomaticSequence = AUTHORED_EVENT_EXPANSION
    .filter(event => event.chainId === diplomaticChainId)
    .sort((a, b) => a.stage - b.stage)
    .map(event => {
      const outcome = diplomaticChainOutcomes[String(event.stage)] || null;
      const previousOutcome = event.stage > 1
        ? diplomaticChainOutcomes[String(event.stage - 1)] || null
        : null;
      const active = activeDilemma?.id === event.id;
      const prerequisitesSatisfied = !Array.isArray(event.requiresFlag)
        || event.requiresFlag.some(flag => Boolean(politicsState.storyFlags?.[flag]));
      let status;
      let tone;
      if (outcome) {
        status = "Resolved · Day " + (Number(outcome.day) || "recorded");
        tone = "low";
      } else if (active) {
        status = "Decision awaiting";
        tone = "high";
      } else if (event.stage > 1 && !previousOutcome) {
        status = "Locked · stage " + (event.stage - 1) + " required";
        tone = "med";
      } else if (campaignDay < event.minDay) {
        status = "Opens on Day " + event.minDay;
        tone = "med";
      } else if (!prerequisitesSatisfied) {
        status = "Awaiting recorded prerequisite";
        tone = "med";
      } else {
        status = "Eligible in authored dilemma queue";
        tone = "low";
      }
      return {
        id: event.id,
        stage: event.stage,
        title: event.title,
        summary: active ? String(activeDilemma.summary || event.summary) : event.summary,
        minDay: event.minDay,
        status,
        tone,
        active,
        resolved: Boolean(outcome),
        previousChoiceLabel: previousOutcome?.choiceLabel ? String(previousOutcome.choiceLabel) : null,
        resolvedChoiceLabel: outcome?.choiceLabel ? String(outcome.choiceLabel) : null,
        resolvedDay: Number(outcome?.day) || null,
        choices: event.choices.map(choice => ({ id: String(choice.id), label: String(choice.label) })),
        activeChoices: active && Array.isArray(activeDilemma.choices)
          ? activeDilemma.choices.map(choice => ({ id: String(choice.id), label: String(choice.label) }))
          : []
      };
    });
  const regionalPressure = governed.available ? {
    canonicalSeats: Number(governed.totalCanonicalSeats || 0),
    activeCrises: (governed.activeCrises || []).slice(0, 8).map(crisis => ({
      id: String(crisis.id || ""),
      locationId: String(crisis.locationId || ""),
      locationName: String(crisis.locationName || crisis.locationId || ""),
      title: String(crisis.title || crisis.type || "Recorded local crisis"),
      severity: Number(crisis.severity || 0),
      source: String(crisis.source || ""),
      status: String(crisis.status || "active")
    })),
    strainedSettlements: (governed.strainedSettlements || []).slice(0, 8).map(settlement => ({
      id: String(settlement.id || ""),
      name: String(settlement.name || settlement.id || ""),
      polityName: String(settlement.polityName || settlement.polityId || ""),
      strainedInstitutions: Number(settlement.strainedInstitutions || 0),
      avgInstitutionHealthPct: Number(settlement.avgInstitutionHealthPct || 0),
      roadRepairPct: Number(settlement.roadRepairPct || 0),
      outputEfficiencyPct: Number(settlement.outputEfficiencyPct || 0),
      crisisCount: Number(settlement.crisisCount || 0)
    }))
  } : {
    canonicalSeats: 0,
    activeCrises: [],
    strainedSettlements: []
  };
  const ending = s.meta?.ending || null;
  const resolvedDecisions = (Array.isArray(s.eventEcosystem?.history) ? s.eventEcosystem.history : [])
    .filter(entry => entry && entry.status === "resolved" && entry.choiceId)
    .slice(0, 5)
    .map(entry => ({
      id: String(entry.id || entry.key || ""),
      day: Number(entry.resolvedOnDay || entry.day || 0),
      domain: String(entry.domain || "campaign"),
      choiceId: String(entry.choiceId),
      subjectId: entry.subjectId ? String(entry.subjectId) : null
    }));

  const action = (label, type, target = "") => ({ label, type, target });
  const tracks = [
    {
      id: "fallen_king",
      title: "The Fallen King",
      status: kingResolution ? "Resolution recorded" : (inquiryEvidence || anomalies ? "Evidence under review" : "Unresolved"),
      tone: kingResolution ? "low" : (inquiryEvidence || anomalies ? "med" : "high"),
      happening: kingResolution
        ? "The inquiry ledger contains a recorded resolution. Review its evidence trail before treating any account as authoritative."
        : "The death of Aldric III remains an open campaign question. " + inquiryEvidence + " inquiry evidence item(s) and " + anomalies + " unresolved intelligence anomaly/anomalies are currently recorded; neither rumours nor anomalies establish a cause on their own.",
      stake: "The legitimacy of the succession, the credibility of witnesses, and the reliability of the information reaching the court.",
      ignored: "Unexamined evidence remains unresolved; characters must not gain knowledge or certainty that the record does not support.",
      actions: [action("Cipher & Evidence Desk", "drawer", "intrigue"), action("Courier Dispatches", "court-tab", "dispatches"), action("Open Chronicle", "chronicle", "")]
    },
    {
      id: "sealed_letter",
      title: "The Sealed Letter",
      status: !dispatches.available ? "No dispatch record surfaced" : (pendingDispatches ? "Dispatches awaiting response" : "No unanswered dispatches"),
      tone: pendingDispatches ? "med" : "low",
      happening: !dispatches.available
        ? dispatches.reason
        : pendingDispatches + " dispatch(es) have no recorded response; " + inTransitDispatches + " courier dispatch(es) are marked in transit or awaiting arrival, among " + dispatchItems.length + " tracked records.",
      stake: "Who knows what, when they know it, and whether a report is confirmed, merely reported, or still an unverified rumour.",
      ignored: "Couriers continue to move according to the existing route and time simulation; an unanswered message can outlive the moment when a reply would have mattered.",
      actions: [action("Courier Dispatches", "court-tab", "dispatches"), action("Inspect Intercepts", "drawer", "intrigue"), action("Open Chronicle", "chronicle", "")]
    },
    {
      id: "seven_electors",
      title: "The Seven Electors",
      status: electorSupport == null ? "Political data unavailable" : (electorSupport >= 4 ? "Support threshold reached" : "Recognition contested"),
      tone: electorSupport == null ? "med" : (electorSupport >= 4 ? "low" : "high"),
      happening: electorSupport == null
        ? "The current political selector has not returned an Elector alignment count."
        : "Current simulated alignment is " + electorSupport + " / " + electorTotal + "; four authenticated Elector recognitions are required. Alignment is not, by itself, proof that the required seals have been authenticated.",
      stake: "The lawful basis of the High Throne and the independence of the seven Elector offices.",
      ignored: "Other claimants and political institutions continue to pursue their interests while House Garamov leaves recognition unanswered.",
      actions: [action("Diplomacy & Electors", "drawer", "diplomacy"), action("Convene War Council", "war-council", ""), action("Black Banner & Logistics", "drawer", "military")]
    },
    {
      id: "veiled_court",
      title: "The Veiled Court",
      status: veiledCourtExposed ? "Exposure recorded" : (cassianStage ? "Inquiry: " + cassianStage.replace(/_/g, " ") : "Exposure not established"),
      tone: veiledCourtExposed ? "low" : "high",
      happening: veiledCourtExposed
        ? "The campaign state records the Veiled Court as exposed. Review the underlying evidence and the people who have actually received it."
        : "The current state does not record a confirmed exposure. Cassian inquiry stage: " + (cassianStage || "none recorded") + ". Suspicion, private knowledge, and corroborated evidence remain separate.",
      stake: "Household trust, the security of communications, lawful accountability, and the danger of condemning a person without sufficient proof.",
      ignored: "Unresolved contacts and evidentiary gaps remain unresolved; no character should be treated as knowing concealed facts without a credible information path.",
      actions: [action("Cipher & Espionage", "drawer", "intrigue"), action("Cassian’s Dossier", "dossier", "cassian_garamov"), action("Open Chronicle", "chronicle", "")]
    },
    {
      id: "peoples_rising",
      title: "The People’s Rising",
      status: activeCivicCrises == null
        ? "Civic ledger unavailable"
        : (activeCivicCrises > 0 || highUnrestPolities.length ? "Civic pressure recorded" : "No qualifying crisis surfaced"),
      tone: activeCivicCrises > 0 || highUnrestPolities.length ? "high" : "low",
      happening: activeCivicCrises == null
        ? "The governed-continent civic selector has not returned an active-crisis count."
        : activeCivicCrises + " active civic crisis record(s) and " + highUnrestPolities.length + " polity/ies with average canonical-settlement unrest of at least 35/100 are currently surfaced.",
      stake: "Public confidence, local livelihoods, lawful authority, food security, and whether grievances are heard before they become harder to settle.",
      ignored: "Existing unrest, scarcity, and institutional pressure continue to affect the living realm; no automatic uprising outcome is assumed.",
      actions: [action("Governed Settlements", "drawer", "realm"), action("Trade & Relief", "drawer", "trade"), action("Diplomacy & Electors", "drawer", "diplomacy")]
    },
    {
      id: "war_of_crowns",
      title: "The War of the Crowns",
      status: activeSieges.length || highWarExhaustion.length ? "Military pressure recorded" : "Strategic contest developing",
      tone: activeSieges.length || highWarExhaustion.length ? "high" : "med",
      happening: activeSieges.length + " active siege record(s) and " + highWarExhaustion.length + " polity/ies at war-exhaustion 55/100 or higher are currently visible in the campaign state. This is a pressure reading, not a claim that every realm is at war.",
      stake: "Supply, readiness, territorial security, civilian losses, military credibility, and the political terms on which a conflict can end.",
      ignored: "Active sieges, supply pressures, and recorded war exhaustion continue through the existing simulation; tactical victory alone does not settle the continental conflict.",
      actions: [action("Black Banner & Logistics", "drawer", "military"), action("Diplomatic Terms", "drawer", "diplomacy"), action("Cipher & Intelligence", "drawer", "intrigue")]
    },
    {
      id: "final_settlement",
      title: "The Final Settlement",
      status: ending ? "Campaign ending recorded" : "Not yet settled",
      tone: ending ? "low" : "med",
      happening: ending
        ? "The campaign state records an ending" + (ending.title ? ": " + String(ending.title) : "") + ". Review the chronicle and outcome conditions before treating it as a complete account of the realm."
        : "No campaign ending is recorded. The political settlement remains a player-directed outcome; the game does not presume that Eldar must claim the High Throne.",
      stake: "The legitimacy of the next order, the terms of peace, the future of the Domain, and the obligations created by the player’s decisions.",
      ignored: "No final settlement is imposed by this ledger. The existing campaign continues until its actual ending conditions are met.",
      actions: [action("Final Political Situation", "drawer", "diplomacy"), action("Open Full Chronicle", "chronicle", ""), action("Convene War Council", "war-council", "")]
    }
  ];

  // Interactive Investigation Case Board (7-Step Loop: Surfaced -> Investigated -> Corroborated -> Warrant Ready -> Adjudicated)
  const sealsTags = Array.isArray(inquiry.evidenceTags) ? inquiry.evidenceTags : [];
  const cassianEv = Array.isArray(cassianInquiry.evidenceIds)
    ? cassianInquiry.evidenceIds
    : (Array.isArray(cassianInquiry.collectedEvidence) ? cassianInquiry.collectedEvidence : []);
  const activeAnomalies = (s.intelligence?.anomalies || []).filter(item => item && item.status !== "resolved" && !item.resolved);
  const caseBoard = [
    {
      id: "case_aldric_death",
      title: "King Aldric III's Death & Succession Writ",
      evidenceCount: sealsTags.length,
      requiredEvidence: 2,
      warrantReady: sealsTags.length >= 2,
      adjudicated: Boolean(kingResolution),
      stageLabel: kingResolution ? "Adjudicated" : (sealsTags.length >= 2 ? "Warrant Ready" : (sealsTags.length > 0 ? "Evidence Under Review" : "Surfaced · Awaiting Investigation")),
      nextStep: sealsTags.length >= 2
        ? "Present corroborated records at the Great Gathering or War Council."
        : "Dispatch scouts or consult Valedorn dispatches & chancery clerks to collect 2+ Seals tokens."
    },
    {
      id: "case_crimson_letter",
      title: "The Crimson-Sealed Letter & Courier Delay",
      evidenceCount: dispatchItems.filter(d => Boolean(d.response)).length,
      requiredEvidence: 2,
      warrantReady: dispatchItems.filter(d => Boolean(d.response)).length >= 2,
      adjudicated: Boolean(politicsState.storyFlags?.crimson_letter_verified),
      stageLabel: politicsState.storyFlags?.crimson_letter_verified ? "Verified" : (inTransitDispatches > 0 ? "Couriers En Route" : "Pending Seal Verification"),
      nextStep: "Compare dispatch arrival delays (~55 km/day) and authenticate royal seals before committing troops."
    },
    {
      id: "case_cassian_compromise",
      title: "Cassian Garamov & The Veiled Court Channel",
      evidenceCount: cassianEv.length + activeAnomalies.length,
      requiredEvidence: 2,
      warrantReady: cassianEv.length >= 2 || veiledCourtExposed,
      adjudicated: Boolean(veiledCourtExposed || cassianStage === "judged"),
      stageLabel: veiledCourtExposed ? "Exposed Under Sovereign Law" : (cassianEv.length >= 2 ? "Confrontation Unlocked" : (activeAnomalies.length > 0 ? "Cipher Anomalies Flagged" : "Unproven Suspicion")),
      nextStep: cassianEv.length >= 2
        ? "Open Parley with Cassian or convene Odran Voss's inquiry to confront him with proof."
        : "Have Master Odran Voss audit Upper Keep cipher logs rather than accusing on rumor."
    },
    {
      id: "case_seven_seals",
      title: "The Seven Seals & Electoral Constitutionality",
      evidenceCount: Number(electorSupport || 0),
      requiredEvidence: 4,
      warrantReady: Number(electorSupport || 0) >= 4,
      adjudicated: Boolean(ending),
      stageLabel: Number(electorSupport || 0) >= 4 ? "Conclave Quorum Met (4+ / 7)" : `${Number(electorSupport || 0)} / 4 Elector Seals`,
      nextStep: "Satisfy Elector treaty compacts without breaching sworn terms to hold ballot authentication."
    }
  ];
  const electorBargains = evaluateGreatGatheringBargains(s);

  return {
    campaignDay,
    tracks,
    caseBoard,
    electorBargains,
    resolvedDecisions,
    autonomousHousehold,
    diplomaticSequence,
    regionalPressure,
    currentEnding: ending ? String(ending.title || ending.id || "Ending recorded") : null
  };
}

function renderCrownCrisisLedgerHTML(sim) {
  const model = buildCrownCrisisLedgerModel(sim);
  const actionButton = item => {
    if (item.type === "court-tab") {
      return '<button type="button" class="cmd-btn" data-action="set-court-tab" data-tab="' + esc(item.target) + '">' + esc(item.label) + ' →</button>';
    }
    if (item.type === "war-council") {
      return '<button type="button" class="cmd-btn" data-action="open-war-council">' + esc(item.label) + ' →</button>';
    }
    if (item.type === "dossier") {
      return '<button type="button" class="cmd-btn" data-action="open-dossier" data-id="' + esc(item.target) + '">' + esc(item.label) + ' →</button>';
    }
    if (item.type === "chronicle") {
      return '<button type="button" class="cmd-btn" data-action="open-chronicle-all">' + esc(item.label) + ' →</button>';
    }
    return '<button type="button" class="cmd-btn" data-action="open-drawer" data-drawer="' + esc(item.target) + '">' + esc(item.label) + ' →</button>';
  };

  const trackVignettes = {
    fallen_king: 'assets/art/chronicle/the-fallen-king.jpg',
    seven_electors: 'assets/art/chronicle/the-seven-electors.jpg',
    veiled_court: 'assets/art/chronicle/the-veiled-court.jpg',
    war_of_crowns: 'assets/art/chronicle/the-war-of-crowns.jpg'
  };
  const trackHtml = model.tracks.map((track, index) => {
    const severityClass = track.tone === "high" ? "high" : track.tone === "med" ? "med" : "";
    const vig = trackVignettes[track.id] || null;
    return '<article class="intel-row-item" data-testid="campaign-track-' + esc(track.id) + '">' +
      (vig ? '<img src="' + esc(formatArtUrl(vig)) + '" alt="' + esc(track.title) + '" style="width:100%;height:78px;object-fit:cover;border-radius:4px;margin-bottom:6px;border:1px solid rgba(196,155,78,0.34)" loading="lazy" referrerpolicy="no-referrer">' : '') +
      '<div class="intel-row-title" style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '<strong>' + (index + 1) + '. ' + esc(track.title) + '</strong>' +
        '<span class="intel-severity ' + severityClass + '">' + esc(track.status) + '</span>' +
      '</div>' +
      '<div class="intel-row-sub"><strong>What is happening?</strong> ' + esc(track.happening) + '</div>' +
      '<div class="intel-row-sub"><strong>What is at stake?</strong> ' + esc(track.stake) + '</div>' +
      '<div class="intel-row-sub"><strong>If ignored:</strong> ' + esc(track.ignored) + '</div>' +
      '<div class="intel-dispatch-actions" style="margin-top:6px;flex-wrap:wrap">' +
        track.actions.map(actionButton).join("") +
      '</div>' +
    '</article>';
  }).join("");

  const diplomaticSequenceHtml = model.diplomaticSequence.map(stage => {
    const severityClass = stage.tone === "high" ? "high" : stage.tone === "med" ? "med" : "";
    const statusLine = stage.resolvedChoiceLabel
      ? "Recorded decision: " + stage.resolvedChoiceLabel
      : (stage.previousChoiceLabel ? "Previous-stage decision: " + stage.previousChoiceLabel : "No prior-stage decision is recorded.");
    const choices = stage.choices.map(choice =>
      '<li data-choice-id="' + esc(choice.id) + '">' + esc(choice.label) + '</li>'
    ).join("");
    const activeNotice = stage.active
      ? '<div class="intel-row-sub"><strong>Live decision:</strong> This stage is the active dilemma. Resolve it through the existing Royal Dilemma interface; the ledger does not create a second choice path.</div>'
      : "";
    return '<article class="intel-row-item" data-testid="aurevannis-chain-stage-' + stage.stage + '">' +
      '<div class="intel-row-title" style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '<strong>Stage ' + stage.stage + '. ' + esc(stage.title) + '</strong>' +
        '<span class="intel-severity ' + severityClass + '">' + esc(stage.status) + '</span>' +
      '</div>' +
      '<div class="intel-row-sub">' + esc(stage.summary) + '</div>' +
      '<div class="intel-row-sub">' + esc(statusLine) + '</div>' +
      activeNotice +
      '<details class="intel-collapsible"><summary><span>Recorded authored choices</span><span class="intel-meta-inline">' + stage.choices.length + ' choices</span></summary>' +
        '<div class="intel-collapsible-body"><ol>' + choices + '</ol></div>' +
      '</details>' +
    '</article>';
  }).join("");

  const regionalCrisesHtml = model.regionalPressure.activeCrises.length
    ? model.regionalPressure.activeCrises.map(crisis =>
        '<div class="intel-row-item" data-testid="regional-crisis-' + esc(crisis.id || crisis.locationId) + '">' +
          '<div class="intel-row-title"><strong>' + esc(crisis.title) + '</strong><span class="intel-meta-inline">Severity ' + crisis.severity + ' · ' + esc(crisis.status) + '</span></div>' +
          '<div class="intel-row-sub">' + esc(crisis.source) + '</div>' +
          '<button type="button" class="intel-link" data-action="focus-location" data-id="' + esc(crisis.locationId) + '">' + esc(crisis.locationName) + ' · Focus location</button>' +
        '</div>'
      ).join("")
    : '<div class="intel-empty">No active local crisis is currently recorded by the governed-continent selector.</div>';

  const strainedSeatsHtml = model.regionalPressure.strainedSettlements.length
    ? model.regionalPressure.strainedSettlements.map(seat =>
        '<div class="intel-row-item" data-testid="strained-settlement-' + esc(seat.id) + '">' +
          '<div class="intel-row-title"><strong>' + esc(seat.name) + '</strong><span class="intel-meta-inline">' + esc(seat.polityName) + '</span></div>' +
          '<div class="intel-row-sub">' + seat.strainedInstitutions + ' strained institution(s) · average institution health ' + seat.avgInstitutionHealthPct + '% · road repair ' + seat.roadRepairPct + '% · output efficiency ' + seat.outputEfficiencyPct + '%</div>' +
          '<button type="button" class="intel-link" data-action="focus-location" data-id="' + esc(seat.id) + '">Focus settlement</button>' +
        '</div>'
      ).join("")
    : '<div class="intel-empty">No settlement with strained institutions or an active crisis was returned by the governance selector.</div>';

  const regionalPressureHtml =
    '<details class="intel-collapsible" open data-testid="campaign-regional-pressure">' +
      '<summary><span>Canonical Settlement Pressure</span><span class="intel-meta-inline">' + model.regionalPressure.canonicalSeats + ' canonical seats · ' + model.regionalPressure.activeCrises.length + ' surfaced crises</span></summary>' +
      '<div class="intel-collapsible-body">' +
        '<p class="intel-note">This panel reads the existing governed-continent state. It does not fabricate crisis records or add procedural locations.</p>' +
        '<h3>Active local crises</h3>' + regionalCrisesHtml +
        '<h3>Strained settlements</h3>' + strainedSeatsHtml +
      '</div>' +
    '</details>';

  const householdActionsHtml = model.autonomousHousehold.map(person => {
    const status = person.lastAction
      ? "Day " + person.lastActionDay + " · " + person.lastAction
      : (person.hasAgent ? "No autonomous action recorded yet." : "No autonomous agent record exists.");
    const history = person.actionHistory.length
      ? person.actionHistory.map(item => "Day " + item.day + ": " + item.actionType).join(" · ")
      : "No retained action history."; 
    return '<div class="intel-row-item" data-testid="autonomous-action-' + esc(person.id) + '">' +
      '<div class="intel-row-title"><strong>' + esc(person.name) + '</strong><span class="intel-meta-inline">' + esc(person.office) + '</span></div>' +
      '<div class="intel-row-sub">' + esc(status) + '</div>' +
      '<div class="intel-row-sub">Recent recorded actions: ' + esc(history) + '</div>' +
    '</div>';
  }).join("");
  const decisionsHtml = model.resolvedDecisions.length
    ? model.resolvedDecisions.map(record =>
        '<div class="intel-row-item" data-testid="campaign-decision-' + esc(record.id) + '">' +
          '<div class="intel-row-title"><strong>Day ' + (record.day || "—") + ' · ' + esc(record.domain) + '</strong></div>' +
          '<div class="intel-row-sub">Recorded choice: <code>' + esc(record.choiceId) + '</code>' +
          (record.subjectId ? ' · Subject: ' + esc(record.subjectId) : '') + '</div>' +
        '</div>'
      ).join("")
    : '<div class="intel-empty">No resolved campaign-event decision is retained in the event history yet. Other chronicle and civic records remain available in the Chronicle drawer.</div>';

  const caseBoardHtml = (model.caseBoard || []).map(cs => {
    const toneClass = cs.adjudicated ? "" : (cs.warrantReady ? "med" : "high");
    return '<article class="intel-row-item" data-testid="case-board-' + esc(cs.id) + '">' +
      '<div class="intel-row-title" style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '<strong>' + esc(cs.title) + '</strong>' +
        '<span class="intel-severity ' + toneClass + '">' + esc(cs.stageLabel) + '</span>' +
      '</div>' +
      '<div class="intel-row-sub">Corroborated Tokens: <strong class="tabular">' + cs.evidenceCount + ' / ' + cs.requiredEvidence + '</strong> · ' + (cs.warrantReady ? '<strong style="color:var(--emerald)">Evidence-Gated Action Unlocked</strong>' : 'Gather evidence before formal accusation') + '</div>' +
      '<div class="intel-row-sub">' + esc(cs.nextStep) + '</div>' +
    '</article>';
  }).join("");

  const electorBargainsHtml = (model.electorBargains || []).map(eb => {
    const flipColor = eb.voteFlipRisk === "high" ? "var(--crimson)" : (eb.treatySatisfied ? "var(--emerald)" : "var(--gold)");
    return '<div class="intel-row-item" data-testid="elector-bargain-' + esc(eb.electorId) + '">' +
      '<div class="intel-row-title"><strong>' + esc(eb.electorName) + '</strong><span class="intel-meta-inline" style="color:' + flipColor + '">' + (eb.authenticatedBallot ? 'Authenticated' : (eb.treatySatisfied ? 'Treaty Active' : 'Demand Open')) + ' · Flip Risk: ' + esc(eb.voteFlipRisk) + '</span></div>' +
      '<div class="intel-row-sub"><strong>Demand:</strong> ' + esc(eb.demandTitle) + ' — ' + esc(eb.summary) + '</div>' +
      '<div class="intel-row-sub" style="color:var(--ink-muted)"><em>Breach risk:</em> ' + esc(eb.breachRisk) + '</div>' +
    '</div>';
  }).join("");

  return '<section class="drawer-section" data-testid="campaign-crisis-ledger">' +
    '<div class="intel-summary-strip">' +
      '<div class="intel-stat"><small>Campaign Day</small><strong class="tabular">' + model.campaignDay + '</strong></div>' +
      '<div class="intel-stat"><small>Situation Tracks</small><strong class="tabular">' + model.tracks.length + '</strong></div>' +
      '<div class="intel-stat"><small>Recorded Resolutions</small><strong class="tabular">' + model.resolvedDecisions.length + '</strong></div>' +
      '<div class="intel-stat"><small>Final Outcome</small><strong>' + esc(model.currentEnding || "Undetermined") + '</strong></div>' +
    '</div>' +
    '<p class="intel-note">Seven connected situation tracks, not seven mandatory missions. Status is calculated from the live simulation and existing evidence; this ledger does not invent quests, complete objectives, or preselect an ending.</p>' +
    trackHtml +
    '<details class="intel-collapsible" open data-testid="campaign-case-board">' +
      '<summary><span>Realm Matters &amp; Investigation Case Board</span><span class="intel-meta-inline">' + model.caseBoard.filter(c => c.warrantReady).length + ' / ' + model.caseBoard.length + ' warrants ready</span></summary>' +
      '<div class="intel-collapsible-body">' + caseBoardHtml + '</div>' +
    '</details>' +
    '<details class="intel-collapsible" data-testid="great-gathering-bargains">' +
      '<summary><span>Great Gathering · 7-Elector Treaty Demands &amp; Ballot Flip Risks</span><span class="intel-meta-inline">' + model.electorBargains.filter(e => e.authenticatedBallot).length + ' / 7 authenticated</span></summary>' +
      '<div class="intel-collapsible-body">' + electorBargainsHtml + '</div>' +
    '</details>' +
    regionalPressureHtml +
    '<details class="intel-collapsible" open>' +
      '<summary><span>Aurevannis Customs Passage · Darius Varkhan</span><span class="intel-meta-inline">Existing three-stage diplomatic arc · ' + model.diplomaticSequence.filter(stage => stage.resolved).length + ' / 3 resolved</span></summary>' +
      '<div class="intel-collapsible-body">' + diplomaticSequenceHtml + '</div>' +
    '</details>' +
    '<details class="intel-collapsible" open>' +
      '<summary><span>Independent House &amp; Command Actions</span><span class="intel-meta-inline">Actual autonomous-agent records</span></summary>' +
      '<div class="intel-collapsible-body">' + householdActionsHtml + '</div>' +
    '</details>' +
    '<details class="intel-collapsible" open>' +
      '<summary><span>Recorded Decision History</span><span class="intel-meta-inline">' + model.resolvedDecisions.length + ' resolved campaign event(s) in retained history</span></summary>' +
      '<div class="intel-collapsible-body">' + decisionsHtml + '</div>' +
    '</details>' +
  '</section>';
}

export function renderRoyalCourtDashboardHTML(sim, uiState = {}) {
  const s = sim.state;
  const eco = s.economy;
  const activeTab = uiState.courtTab || 'briefing';
  const guidanceLevel = s.meta?.guidanceLevel || 'standard';

  const briefing = selectDailyBriefing(sim);
  const dispatches = selectRoyalDispatches(sim);
  const politics = selectPoliticalSituation(sim);
  const economics = selectEconomicSituation(sim);
  const military = selectMilitarySituation(sim);
  const chronicle = selectFilteredChronicle(sim, {});
  const bridgeStatus = getGeminiBridgeStatus();
  const sovereignCards = buildSovereignBriefingCards(sim);

  const councilIds = [
    'aliya_jamiyeva', 'cedric_ravenshield', 'serella_garamov', 'cassian_garamov',
    'garran_holt', 'hadrik_stonehand', 'harlan_wycliffe', 'ysabet_marlowe',
    'mistress_elowen', 'lucien_veyne', 'odran_voss', 'kael_draven',
    'aldwin_crowe', 'seraphine_ashford'
  ];
  const council = councilIds.map(id => CANON_CHARACTERS.find(c => c.id === id)).filter(Boolean);

  const dispatchBadge = dispatches.available
    ? `${dispatches.pendingCount > 0 ? dispatches.pendingCount : dispatches.totalCount}`
    : '0';
  const tabs = [
    { id: 'briefing', label: 'Briefing' },
    { id: 'dispatches', label: `Dispatches (${dispatchBadge})` },
    { id: 'realm_intel', label: 'Realm Intel' },
    { id: 'council', label: `Council (${council.length})` },
    { id: 'campaign', label: 'Crown Crisis (7)' }
  ];

  let bodyHTML = '';

  if (activeTab === 'campaign') {
    bodyHTML = renderCrownCrisisLedgerHTML(sim);
  } else if (activeTab === 'briefing') {
    const tickRep = briefing.available && briefing.lastTickReport?.available !== false ? briefing.lastTickReport : null;
    bodyHTML = `
      <div class="artisan-vellum-sheet artisan-court-parchment-card">
        <div class="intel-summary-strip artisan-court-kpi-grid">
          <div class="intel-stat">
            <small>TREASURY</small>
            <strong class="tabular gold">${economics.available ? `${economics.treasurySM.toLocaleString()} SM` : 'No Data'}</strong>
          </div>
          <div class="intel-stat">
            <small>WINTER GRAIN</small>
            <strong class="tabular">${economics.available ? `${economics.grainStoresT.toLocaleString()} t (${economics.grainWeeks}w)` : 'No Data'}</strong>
          </div>
          <div class="intel-stat">
            <small>ELECTORS</small>
            <strong class="tabular">${politics.available ? `${politics.electorsForEldar} / ${politics.electorsTotal}` : 'No Data'}</strong>
          </div>
          <div class="intel-stat">
            <small>TRADE ROUTES</small>
            <strong class="tabular">${economics.available ? `${economics.activeRouteCount} Open · ${economics.disruptedRouteCount} Disrupted` : 'No Data'}</strong>
          </div>
        </div>

        <div class="intel-section-actions artisan-court-quick-grid" role="group" aria-label="Sovereign Court Actions">
          <button type="button" class="cmd-btn gold" data-action="open-war-council">⚔ War Council</button>
          <button type="button" class="cmd-btn" data-action="open-writ-drafter">📜 Draft Writ</button>
          <button type="button" class="cmd-btn" data-action="open-drawer" data-drawer="diplomacy">♛ Electors →</button>
          <button type="button" class="cmd-btn" data-action="open-drawer" data-drawer="military">🛡 Black Banner →</button>
          <button type="button" class="cmd-btn" data-action="open-drawer" data-drawer="trade">🌾 Trade →</button>
          <button type="button" class="cmd-btn" data-action="tutorial-resume" title="Reopen the interactive Morning Ledger guide">📖 Morning Guide</button>
        </div>

        <div class="artisan-court-guidance-row" role="group" aria-label="Advisory Guidance Level">
          <span class="artisan-court-guidance-lbl">Guidance:</span>
          <div class="artisan-court-guidance-btns">
            ${['guided', 'standard', 'expert'].map(lvl => `
              <button type="button" class="cmd-btn ${guidanceLevel === lvl ? 'gold' : ''}" data-action="set-guidance-level" data-level="${lvl}">
                ${lvl.charAt(0).toUpperCase() + lvl.slice(1)}
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      ${(() => {
        const ctxBar = selectContextualActionBar(sim, s.logistics?.playerParty?.locationId);
        const dayNum = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);
        const guidedDay = dayNum <= 7 ? getGuidedFirstWeekBriefing(dayNum) : null;
        return `
          <div class="drawer-section" data-testid="contextual-action-bar" style="padding:8px 10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
              <strong style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Priority Context Bar</strong>
              <span class="intel-meta-inline">Top 3 Crisis Actions</span>
            </div>
            <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
              ${ctxBar.recommended.map(item => `
                <button type="button" class="cmd-btn ${item.urgency === 'high' ? 'gold' : ''}" style="font-size:11px;padding:4px 8px" data-action="open-drawer" data-drawer="${esc(item.drawer)}" title="${esc(item.reason)}">${esc(item.label)} →</button>
              `).join('')}
            </div>
            ${guidedDay && guidanceLevel !== 'expert' ? `
              <div data-testid="guided-first-week-briefing" style="margin-top:7px;padding:6px 8px;background:#16100b;border-left:2px solid var(--gold);font-size:11px;line-height:1.4">
                <strong style="color:var(--gold-bright)">${esc(guidedDay.title)}</strong> · <em>${esc(guidedDay.advisorName)}</em>
                <div style="color:#ded3bd;margin-top:2px">${esc(guidedDay.brief)}</div>
              </div>
            ` : ''}
          </div>
        `;
      })()}

      ${(() => {
        const ctxBar = selectContextualActionBar(sim, s.logistics?.playerParty?.locationId);
        const dayNum = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);
        const guidedDay = dayNum <= 7 ? getGuidedFirstWeekBriefing(dayNum) : null;
        return `
          <div class="drawer-section" data-testid="contextual-action-bar" style="padding:8px 10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
              <strong style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Priority Context Bar</strong>
              <span class="intel-meta-inline">Top 3 Crisis Actions</span>
            </div>
            <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
              ${ctxBar.recommended.map(item => `
                <button type="button" class="cmd-btn ${item.urgency === 'high' ? 'gold' : ''}" style="font-size:11px;padding:4px 8px" data-action="open-drawer" data-drawer="${esc(item.drawer)}" title="${esc(item.reason)}">${esc(item.label)} →</button>
              `).join('')}
            </div>
            ${guidedDay && guidanceLevel !== 'expert' ? `
              <div data-testid="guided-first-week-briefing" style="margin-top:7px;padding:6px 8px;background:#16100b;border-left:2px solid var(--gold);font-size:11px;line-height:1.4">
                <strong style="color:var(--gold-bright)">${esc(guidedDay.title)}</strong> · <em>${esc(guidedDay.advisorName)}</em>
                <div style="color:#ded3bd;margin-top:2px">${esc(guidedDay.brief)}</div>
              </div>
            ` : ''}
          </div>
        `;
      })()}

      ${(() => {
        const ctxBar = selectContextualActionBar(sim, s.logistics?.playerParty?.locationId);
        const dayNum = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);
        const guidedDay = dayNum <= 7 ? getGuidedFirstWeekBriefing(dayNum) : null;
        return `
          <div class="drawer-section" data-testid="contextual-action-bar" style="padding:8px 10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
              <strong style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Priority Context Bar</strong>
              <span class="intel-meta-inline">Top 3 Crisis Actions</span>
            </div>
            <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
              ${ctxBar.recommended.map(item => `
                <button type="button" class="cmd-btn ${item.urgency === 'high' ? 'gold' : ''}" style="font-size:11px;padding:4px 8px" data-action="open-drawer" data-drawer="${esc(item.drawer)}" title="${esc(item.reason)}">${esc(item.label)} →</button>
              `).join('')}
            </div>
            ${guidedDay && guidanceLevel !== 'expert' ? `
              <div data-testid="guided-first-week-briefing" style="margin-top:7px;padding:6px 8px;background:#16100b;border-left:2px solid var(--gold);font-size:11px;line-height:1.4">
                <strong style="color:var(--gold-bright)">${esc(guidedDay.title)}</strong> · <em>${esc(guidedDay.advisorName)}</em>
                <div style="color:#ded3bd;margin-top:2px">${esc(guidedDay.brief)}</div>
              </div>
            ` : ''}
          </div>
        `;
      })()}

      ${(() => {
        const ctxBar = selectContextualActionBar(sim, s.logistics?.playerParty?.locationId);
        const dayNum = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);
        const guidedDay = dayNum <= 7 ? getGuidedFirstWeekBriefing(dayNum) : null;
        return `
          <div class="drawer-section" data-testid="contextual-action-bar" style="padding:8px 10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
              <strong style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Priority Context Bar</strong>
              <span class="intel-meta-inline">Top 3 Crisis Actions</span>
            </div>
            <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
              ${ctxBar.recommended.map(item => `
                <button type="button" class="cmd-btn ${item.urgency === 'high' ? 'gold' : ''}" style="font-size:11px;padding:4px 8px" data-action="open-drawer" data-drawer="${esc(item.drawer)}" title="${esc(item.reason)}">${esc(item.label)} →</button>
              `).join('')}
            </div>
            ${guidedDay && guidanceLevel !== 'expert' ? `
              <div data-testid="guided-first-week-briefing" style="margin-top:7px;padding:6px 8px;background:#16100b;border-left:2px solid var(--gold);font-size:11px;line-height:1.4">
                <strong style="color:var(--gold-bright)">${esc(guidedDay.title)}</strong> · <em>${esc(guidedDay.advisorName)}</em>
                <div style="color:#ded3bd;margin-top:2px">${esc(guidedDay.brief)}</div>
              </div>
            ` : ''}
          </div>
        `;
      })()}

      ${(() => {
        const ctxBar = selectContextualActionBar(sim, s.logistics?.playerParty?.locationId);
        const dayNum = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);
        const guidedDay = dayNum <= 7 ? getGuidedFirstWeekBriefing(dayNum) : null;
        return `
          <div class="drawer-section" data-testid="contextual-action-bar" style="padding:8px 10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
              <strong style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Priority Context Bar</strong>
              <span class="intel-meta-inline">Top 3 Crisis Actions</span>
            </div>
            <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
              ${ctxBar.recommended.map(item => `
                <button type="button" class="cmd-btn ${item.urgency === 'high' ? 'gold' : ''}" style="font-size:11px;padding:4px 8px" data-action="open-drawer" data-drawer="${esc(item.drawer)}" title="${esc(item.reason)}">${esc(item.label)} →</button>
              `).join('')}
            </div>
            ${guidedDay && guidanceLevel !== 'expert' ? `
              <div data-testid="guided-first-week-briefing" style="margin-top:7px;padding:6px 8px;background:#16100b;border-left:2px solid var(--gold);font-size:11px;line-height:1.4">
                <strong style="color:var(--gold-bright)">${esc(guidedDay.title)}</strong> · <em>${esc(guidedDay.advisorName)}</em>
                <div style="color:#ded3bd;margin-top:2px">${esc(guidedDay.brief)}</div>
              </div>
            ` : ''}
          </div>
        `;
      })()}

      ${(() => {
        const ctxBar = selectContextualActionBar(sim, s.logistics?.playerParty?.locationId);
        const dayNum = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);
        const guidedDay = dayNum <= 7 ? getGuidedFirstWeekBriefing(dayNum) : null;
        return `
          <div class="drawer-section" data-testid="contextual-action-bar" style="padding:8px 10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
              <strong style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Priority Context Bar</strong>
              <span class="intel-meta-inline">Top 3 Crisis Actions</span>
            </div>
            <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
              ${ctxBar.recommended.map(item => `
                <button type="button" class="cmd-btn ${item.urgency === 'high' ? 'gold' : ''}" style="font-size:11px;padding:4px 8px" data-action="open-drawer" data-drawer="${esc(item.drawer)}" title="${esc(item.reason)}">${esc(item.label)} →</button>
              `).join('')}
            </div>
            ${guidedDay && guidanceLevel !== 'expert' ? `
              <div data-testid="guided-first-week-briefing" style="margin-top:7px;padding:6px 8px;background:#16100b;border-left:2px solid var(--gold);font-size:11px;line-height:1.4">
                <strong style="color:var(--gold-bright)">${esc(guidedDay.title)}</strong> · <em>${esc(guidedDay.advisorName)}</em>
                <div style="color:#ded3bd;margin-top:2px">${esc(guidedDay.brief)}</div>
              </div>
            ` : ''}
          </div>
        `;
      })()}

      ${(() => {
        const ctxBar = selectContextualActionBar(sim, s.logistics?.playerParty?.locationId);
        const dayNum = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);
        const guidedDay = dayNum <= 7 ? getGuidedFirstWeekBriefing(dayNum) : null;
        return `
          <div class="drawer-section" data-testid="contextual-action-bar" style="padding:8px 10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
              <strong style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Priority Context Bar</strong>
              <span class="intel-meta-inline">Top 3 Crisis Actions</span>
            </div>
            <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
              ${ctxBar.recommended.map(item => `
                <button type="button" class="cmd-btn ${item.urgency === 'high' ? 'gold' : ''}" style="font-size:11px;padding:4px 8px" data-action="open-drawer" data-drawer="${esc(item.drawer)}" title="${esc(item.reason)}">${esc(item.label)} →</button>
              `).join('')}
            </div>
            ${guidedDay && guidanceLevel !== 'expert' ? `
              <div data-testid="guided-first-week-briefing" style="margin-top:7px;padding:6px 8px;background:#16100b;border-left:2px solid var(--gold);font-size:11px;line-height:1.4">
                <strong style="color:var(--gold-bright)">${esc(guidedDay.title)}</strong> · <em>${esc(guidedDay.advisorName)}</em>
                <div style="color:#ded3bd;margin-top:2px">${esc(guidedDay.brief)}</div>
              </div>
            ` : ''}
          </div>
        `;
      })()}

      ${(() => {
        const ctxBar = selectContextualActionBar(sim, s.logistics?.playerParty?.locationId);
        const dayNum = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);
        const guidedDay = dayNum <= 7 ? getGuidedFirstWeekBriefing(dayNum) : null;
        return `
          <div class="drawer-section" data-testid="contextual-action-bar" style="padding:8px 10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
              <strong style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Priority Context Bar</strong>
              <span class="intel-meta-inline">Top 3 Crisis Actions</span>
            </div>
            <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
              ${ctxBar.recommended.map(item => `
                <button type="button" class="cmd-btn ${item.urgency === 'high' ? 'gold' : ''}" style="font-size:11px;padding:4px 8px" data-action="open-drawer" data-drawer="${esc(item.drawer)}" title="${esc(item.reason)}">${esc(item.label)} →</button>
              `).join('')}
            </div>
            ${guidedDay && guidanceLevel !== 'expert' ? `
              <div data-testid="guided-first-week-briefing" style="margin-top:7px;padding:6px 8px;background:#16100b;border-left:2px solid var(--gold);font-size:11px;line-height:1.4">
                <strong style="color:var(--gold-bright)">${esc(guidedDay.title)}</strong> · <em>${esc(guidedDay.advisorName)}</em>
                <div style="color:#ded3bd;margin-top:2px">${esc(guidedDay.brief)}</div>
              </div>
            ` : ''}
          </div>
        `;
      })()}

      ${(() => {
        const ctxBar = selectContextualActionBar(sim, s.logistics?.playerParty?.locationId);
        const dayNum = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);
        const guidedDay = dayNum <= 7 ? getGuidedFirstWeekBriefing(dayNum) : null;
        return `
          <div class="drawer-section" data-testid="contextual-action-bar" style="padding:8px 10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
              <strong style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Priority Context Bar</strong>
              <span class="intel-meta-inline">Top 3 Crisis Actions</span>
            </div>
            <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
              ${ctxBar.recommended.map(item => `
                <button type="button" class="cmd-btn ${item.urgency === 'high' ? 'gold' : ''}" style="font-size:11px;padding:4px 8px" data-action="open-drawer" data-drawer="${esc(item.drawer)}" title="${esc(item.reason)}">${esc(item.label)} →</button>
              `).join('')}
            </div>
            ${guidedDay && guidanceLevel !== 'expert' ? `
              <div data-testid="guided-first-week-briefing" style="margin-top:7px;padding:6px 8px;background:#16100b;border-left:2px solid var(--gold);font-size:11px;line-height:1.4">
                <strong style="color:var(--gold-bright)">${esc(guidedDay.title)}</strong> · <em>${esc(guidedDay.advisorName)}</em>
                <div style="color:#ded3bd;margin-top:2px">${esc(guidedDay.brief)}</div>
              </div>
            ` : ''}
          </div>
        `;
      })()}

      ${(() => {
        const ctxBar = selectContextualActionBar(sim, s.logistics?.playerParty?.locationId);
        const dayNum = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);
        const guidedDay = dayNum <= 7 ? getGuidedFirstWeekBriefing(dayNum) : null;
        return `
          <div class="drawer-section" data-testid="contextual-action-bar" style="padding:8px 10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
              <strong style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold)">Priority Context Bar</strong>
              <span class="intel-meta-inline">Top 3 Crisis Actions</span>
            </div>
            <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
              ${ctxBar.recommended.map(item => `
                <button type="button" class="cmd-btn ${item.urgency === 'high' ? 'gold' : ''}" style="font-size:11px;padding:4px 8px" data-action="open-drawer" data-drawer="${esc(item.drawer)}" title="${esc(item.reason)}">${esc(item.label)} →</button>
              `).join('')}
            </div>
            ${guidedDay && guidanceLevel !== 'expert' ? `
              <div data-testid="guided-first-week-briefing" style="margin-top:7px;padding:6px 8px;background:#16100b;border-left:2px solid var(--gold);font-size:11px;line-height:1.4">
                <strong style="color:var(--gold-bright)">${esc(guidedDay.title)}</strong> · <em>${esc(guidedDay.advisorName)}</em>
                <div style="color:#ded3bd;margin-top:2px">${esc(guidedDay.brief)}</div>
              </div>
            ` : ''}
          </div>
        `;
      })()}

      <details class="intel-collapsible" open data-testid="sovereign-briefing-assistant">
        <summary>
          <span>Sovereign Briefing — What Needs Your Attention (${sovereignCards.length})</span>
          <span class="intel-meta-inline">${guidanceLevel === 'guided' ? 'Guided Explanations Active' : (guidanceLevel === 'expert' ? 'Compact Telemetry' : 'Standard Counsel')}</span>
        </summary>
        <div class="intel-collapsible-body">
          ${sovereignCards.map(c => `
            <div class="intel-row-item" style="display:flex;flex-direction:column;gap:4px">
              <div class="intel-row-title" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div>
                  <span class="intel-severity ${c.category === 'Urgent' ? 'high' : 'med'}">${esc(c.category)}</span>
                  <strong>${esc(c.title)}</strong>
                </div>
                <div style="display:flex;gap:4px;flex-shrink:0">
                  <button type="button" class="cmd-btn" style="padding:2px 8px;font-size:11px" data-action="${esc(c.actionType)}" ${c.actionTarget ? (c.actionType === 'open-parley' || c.actionType === 'open-dossier' ? `data-id="${esc(c.actionTarget)}"` : `data-drawer="${esc(c.actionTarget)}"`) : ''}>${esc(c.actionLabel)}</button>
                  ${c.category && /Audience/i.test(c.category) ? `<button type="button" class="cmd-btn" style="padding:2px 7px;font-size:10.5px" data-action="defer-audience" data-id="${esc(c.actionTarget)}">Defer 3d</button>` : ''}
                </div>
              </div>
              <div class="intel-row-sub">${esc(c.summary)}</div>
              ${guidanceLevel !== 'expert' ? `<div style="font-size:11px;color:var(--gold-bright)">▸ Counsel: ${esc(c.recommendation)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      </details>

      <details class="intel-collapsible" open>
        <summary>
          <span>Daily Briefing · ${esc(briefing.available ? briefing.season : 'Late Autumn')}</span>
          <span class="intel-meta-inline tabular">Day ${briefing.available ? briefing.day : 1}${tickRep ? ` · ${tickRep.dispatchesDelivered} delivered · ${tickRep.npcDecisionsMade} decisions` : ''}</span>
        </summary>
        <div class="intel-collapsible-body">
          ${briefing.available && briefing.threats.length ? `
            <div class="intel-subhead">Active Threats (${briefing.threats.length})</div>
            ${briefing.threats.map(t => `
              <div class="intel-row-item">
                <div class="intel-row-title">
                  <span class="intel-severity ${t.severity === 'high' ? 'high' : 'med'}">${t.severity === 'high' ? 'Urgent' : 'Watch'}</span>
                  <strong>${entityLinkButton(t.entityRef, t.title)}</strong>
                </div>
                <div class="intel-row-sub">${esc(t.detail)}</div>
              </div>
            `).join('')}
          ` : '<div class="intel-empty">No acute threats logged across surveyed frontiers today.</div>'}

          ${briefing.available && briefing.shifts.length ? `
            <div class="intel-subhead">Recent Shifts &amp; Causal Turns</div>
            ${briefing.shifts.slice(0, 4).map(sh => `
              <div class="intel-row-item">
                <div class="intel-row-title"><strong>${entityLinkButton(sh.entityRef, sh.title)}</strong></div>
                <div class="intel-row-sub">${esc(sh.detail)}</div>
              </div>
            `).join('')}
          ` : ''}

          ${briefing.available && briefing.opportunities.length ? `
            <div class="intel-subhead">Strategic Opportunities</div>
            ${briefing.opportunities.map(op => `
              <div class="intel-row-item">
                <div class="intel-row-title"><strong>${entityLinkButton(op.entityRef, op.title)}</strong></div>
                <div class="intel-row-sub">${esc(op.detail)}</div>
              </div>
            `).join('')}
          ` : ''}
        </div>
      </details>

      <details class="intel-collapsible" open>
        <summary>
          <span>Chronicle Preview</span>
          <button type="button" class="intel-link" data-action="open-chronicle-all">Open Full Ledger ▸</button>
        </summary>
        <div class="intel-collapsible-body">
          ${chronicle.available && chronicle.entries.length ? chronicle.entries.slice(0, 4).map(ev => `
            <div class="intel-row-item">
              <div class="intel-row-title">
                <strong><button type="button" class="intel-link" data-action="open-chronicle-event" data-id="${esc(ev.id)}">${esc(ev.title)}</button></strong>
                <span class="intel-meta-inline">${esc(ev.dateLabel)} · ${esc(ev.category)} · ${esc(ev.verificationStatus)}</span>
              </div>
              <div class="intel-row-sub">${esc(ev.text)}</div>
              ${(ev.characterIds.length || ev.locationIds.length) ? `
                <div class="intel-entity-strip">
                  ${ev.characterIds.slice(0, 3).map(cid => {
                    const ch = getCharacterById(cid);
                    return ch ? `<button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="${esc(cid)}">${esc(ch.name)}</button>` : '';
                  }).join('')}
                  ${ev.locationIds.slice(0, 2).map(lid => {
                    const loc = getSettlementById(lid);
                    return loc ? `<button type="button" class="intel-entity-btn" data-action="focus-location" data-id="${esc(lid)}">${esc(loc.name)}</button>` : '';
                  }).join('')}
                </div>
              ` : ''}
            </div>
          `).join('') : '<div class="intel-empty">No Verified Reports logged in the World Chronicle.</div>'}
        </div>
      </details>
    `;
  } else if (activeTab === 'dispatches') {
    const courierLedger = selectCourierAndIntelligenceLedger(sim);
    bodyHTML = `
      <div class="drawer-section" data-testid="raven-courier-ledger">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
          <h3 style="margin:0">Raven &amp; Courier Intelligence Ledger</h3>
          <span class="intel-meta-inline tabular">${courierLedger.effectiveSpeedKmDay} km/day · ${courierLedger.verifiedCount} Verified · ${courierLedger.rumorCount} Rumor</span>
        </div>
        <p class="intel-note">${esc(courierLedger.weatherCondition)} — news travels physically along surveyed corridors; unverified whispers may lag or distort before a sealed writ arrives.</p>
        ${courierLedger.entries.length ? courierLedger.entries.slice(0, 6).map(ent => `
          <div class="intel-row-item">
            <div class="intel-row-title">
              <strong>${esc(ent.label)}</strong>
              <span class="intel-rel-tag ${reliabilityToneClass(ent.reliability)}">${esc(ent.reliability)}</span>
            </div>
            <div class="intel-row-sub">${esc(ent.origin)} → ${esc(ent.destination)} · ${esc(ent.status)} · ${ent.speedKmDay} km/day · Interception Risk: ${esc(ent.interceptionRisk)}</div>
          </div>
        `).join('') : '<div class="intel-empty">No riders currently en route; dispatch couriers or inspect frontier stations to verify continental rumours.</div>'}
      </div>
      <div class="drawer-section">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
          <h3 style="margin:0">Royal Dispatches &amp; Courier Desk</h3>
          <button type="button" class="intel-link" data-action="open-drawer" data-drawer="intrigue">Cipher Desk →</button>
        </div>
        <p class="intel-note">Physical riders travel at ~55 km/day through Frostgate Outer Hall. Issue direct sovereign responses below—every order updates treasury, readiness, or verification status in the ledger.</p>
        ${dispatches.available ? dispatches.items.slice(0, 14).map(d => `
          <div class="intel-dispatch-card ${d.response ? 'acted' : ''}" data-dispatch-id="${esc(d.id)}">
            <div class="intel-row-title">
              <strong>${esc(d.title)}</strong>
              <span class="intel-rel-tag ${reliabilityToneClass(d.reliability)}">${esc(d.reliability)}</span>
            </div>
            <div class="intel-meta-line">
              <span>Origin: ${d.originId ? `<button type="button" class="intel-link" data-action="focus-location" data-id="${esc(d.originId)}">${esc(d.originName)}</button>` : esc(d.originName)}</span>
              <span aria-hidden="true">·</span>
              <span>Dest: ${d.destinationId ? `<button type="button" class="intel-link" data-action="focus-location" data-id="${esc(d.destinationId)}">${esc(d.destinationName)}</button>` : esc(d.destinationName)}</span>
            </div>
            <div class="intel-meta-line tabular">
              <span>Dispatched Day ${d.dispatchedDay}</span>
              <span aria-hidden="true">·</span>
              <span>${esc(d.status)}${d.delayed ? ' (Winter / Road Delay)' : ''}</span>
            </div>
            <p class="intel-row-sub">${esc(d.summary)}</p>
            ${d.response ? `
              <div class="dispatch-acted-stamp tabular">✓ ${esc(d.response.label)} · Day ${d.response.day}</div>
            ` : ''}
            <div class="dispatch-actions-row">
              ${d.senderId ? `
                <button type="button" class="cmd-btn gold" data-action="open-parley" data-id="${esc(d.senderId)}">Parley ${esc(d.senderName.split(' ').slice(-1)[0])}</button>
              ` : ''}
              ${d.response?.action !== 'counter_courier' ? `
                <button type="button" class="cmd-btn" data-action="respond-dispatch" data-dispatch-id="${esc(d.id)}" data-response="counter_courier" data-title="${esc(d.title)}" data-sender="${esc(d.senderId || '')}">Counter-Courier (80 SM)</button>
              ` : ''}
              ${d.response?.action !== 'alert_black_banner' ? `
                <button type="button" class="cmd-btn" data-action="respond-dispatch" data-dispatch-id="${esc(d.id)}" data-response="alert_black_banner" data-title="${esc(d.title)}">Alert Banner (120 SM)</button>
              ` : ''}
              ${d.reliability !== 'Confirmed' ? `
                <button type="button" class="cmd-btn" data-action="respond-dispatch" data-dispatch-id="${esc(d.id)}" data-response="verify_intel" data-title="${esc(d.title)}">Verify via Scouts (150 SM)</button>
              ` : ''}
              ${d.sourcePartyId ? `
                <button type="button" class="cmd-btn" data-action="intercept-courier" data-id="${esc(d.sourcePartyId)}">Intercept Rider</button>
              ` : ''}
              ${!d.response ? `
                <button type="button" class="cmd-btn" data-action="respond-dispatch" data-dispatch-id="${esc(d.id)}" data-response="acknowledge" data-title="${esc(d.title)}">Acknowledge</button>
              ` : ''}
            </div>
          </div>
        `).join('') : `<div class="intel-empty">${esc(dispatches.reason)}</div>`}
      </div>
    `;
  } else if (activeTab === 'realm_intel') {
    const bb = military.available ? military.blackBannerCommand : null;
    const garam = military.available ? military.garamImperialCommand : null;
    bodyHTML = `
      <details class="intel-collapsible" open>
        <summary>
          <span>Political Situation · Seven Empires &amp; Valedorn Succession</span>
          <span class="intel-meta-inline tabular">${politics.available ? `${politics.electorsForEldar}/${politics.electorsTotal} Electors` : ''}</span>
        </summary>
        <div class="intel-collapsible-body">
          ${politics.available ? `
            ${politics.valedornSuccession?.available !== false ? `
              <div class="intel-row-item">
                <div class="intel-row-title">
                  <strong><button type="button" class="intel-link" data-action="focus-polity" data-id="valedorn">Valedorn High Throne Interregnum</button></strong>
                  <span class="intel-meta-inline">Risk: ${esc(String(politics.valedornSuccession.successionRisk).toUpperCase())}</span>
                </div>
                <div class="intel-row-sub tabular">Legitimacy ${politics.valedornSuccession.legitimacy}/100 · Conspiracy ${politics.valedornSuccession.conspiracyPressure}/100 · 4 of 7 Electors Required</div>
                <div class="intel-entity-strip">
                  ${politics.valedornSuccession.claimants.map(cl => `<button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="${esc(cl.id)}">${esc(cl.name)}</button>`).join('')}
                </div>
              </div>
            ` : ''}

            <div class="intel-subhead">Continental Realms &amp; Stability</div>
            ${politics.polities.filter(p => p.isMajorEmpire).map(p => `
              <div class="kv-row">
                <span>
                  <button type="button" class="intel-link" data-action="focus-polity" data-id="${esc(p.id)}">${esc(p.name)}</button>
                  ${p.rulerId ? ` · <button type="button" class="intel-link muted" data-action="open-dossier" data-id="${esc(p.rulerId)}">${esc(p.rulerName)}</button>` : ''}
                </span>
                <strong class="tabular">Leg ${p.legitimacy ?? '—'} · Unrest ${p.avgUnrest ?? '—'}%</strong>
              </div>
            `).join('')}

            ${politics.rivalries.length ? `
              <div class="intel-subhead">Active Rivalries</div>
              ${politics.rivalries.slice(0, 4).map(r => `
                <div class="kv-row">
                  <span>
                    <button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(r.fromId)}">${esc(r.fromName)}</button>
                    → <button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(r.toId)}">${esc(r.toName)}</button>
                  </span>
                  <strong class="tabular" style="color:var(--crimson)">Rivalry ${r.rivalry}</strong>
                </div>
              `).join('')}
            ` : ''}

            ${politics.pacts.length ? `
              <div class="intel-subhead">Diplomatic Pacts &amp; Proposals (${politics.pacts.length})</div>
              ${politics.pacts.slice(0, 6).map(pt => `
                <div class="intel-row-item" style="padding:6px 0">
                  <div class="kv-row">
                    <span>${esc(pt.label)}</span>
                    <strong class="tabular" style="color:${pt.status === 'active' ? 'var(--emerald)' : pt.isPending ? 'var(--gold-bright)' : 'var(--crimson)'}">${esc(pt.status.toUpperCase())}</strong>
                  </div>
                  ${pt.terms ? `<div class="intel-row-sub">${esc(pt.terms)}${pt.responseDeadlineDay && pt.isPending ? ` · Reply by Day ${pt.responseDeadlineDay}` : ''}</div>` : ''}
                  ${pt.isPending && pt.involvesPlayer ? `
                    <div class="intel-dispatch-actions" style="margin-top:4px">
                      <button type="button" class="cmd-btn gold intel-action-sm" data-action="respond-pact" data-pact-id="${esc(pt.id)}" data-decision="accept">Ratify Pact</button>
                      <button type="button" class="cmd-btn intel-action-sm" data-action="respond-pact" data-pact-id="${esc(pt.id)}" data-decision="reject">Decline</button>
                    </div>
                  ` : (pt.isActive && pt.involvesPlayer && pt.id !== 'pact_ancient_garamov_compact' ? `
                    <div class="intel-dispatch-actions" style="margin-top:4px">
                      <button type="button" class="cmd-btn intel-action-sm" data-action="breach-pact" data-pact-id="${esc(pt.id)}">Renounce / Breach Pact</button>
                    </div>
                  ` : '')}
                </div>
              `).join('')}
            ` : ''}
            <div class="intel-section-actions" style="margin-top:8px">
              <button type="button" class="cmd-btn gold" data-action="open-drawer" data-drawer="diplomacy">Manage High Throne &amp; Electors →</button>
              <button type="button" class="cmd-btn" data-action="open-writ-drafter">Draft Frontier Writ</button>
            </div>
          ` : `<div class="intel-empty">${esc(politics.reason)}</div>`}
        </div>
      </details>

      <details class="intel-collapsible" open>
        <summary>
          <span>Economic Situation &amp; Trade Corridors</span>
          <span class="intel-meta-inline tabular">${economics.available ? economics.fiscalStress : ''}</span>
        </summary>
        <div class="intel-collapsible-body">
          ${economics.available ? `
            <div class="kv-row"><span>Annual Balance</span><strong class="tabular">${economics.annualReceiptsSM.toLocaleString()} − ${economics.annualSpendingSM.toLocaleString()} = ${economics.annualNetSM >= 0 ? '+' : ''}${economics.annualNetSM.toLocaleString()} SM</strong></div>
            <div class="kv-row"><span>Trade Corridor Multiplier</span><strong class="tabular">${Math.round(economics.tradeFlowMultiplier * 100)}%</strong></div>
            <div class="kv-row"><span>Goldmere Grain / Ironvale Steel</span><strong class="tabular">${economics.goldmereGrainPrice ?? '—'} SM/t · ${economics.ironvaleSteelPrice ?? '—'} SM/t</strong></div>
            ${economics.grainTrace ? `<div class="kv-row" data-testid="grain-causal-driver"><span>Grain Causal Driver</span><strong style="color:${economics.grainTrace.shortageRisk === 'critical' || economics.grainTrace.shortageRisk === 'high' ? 'var(--crimson)' : 'var(--ink)'}">${esc(economics.grainTrace.causeLabel)}</strong></div>` : ''}
            ${economics.reservistLaborPenaltyPct > 0 ? `<div class="kv-row"><span>Reservist Workforce Trade-Off</span><strong class="tabular" style="color:var(--crimson)">-${economics.reservistLaborPenaltyPct}% Domain Output</strong></div>` : ''}
            <div class="intel-subhead">Continental Trade Corridors</div>
            ${economics.routes.map(r => `
              <div class="kv-row">
                <span>${r.nodes[0] ? `<button type="button" class="intel-link" data-action="focus-location" data-id="${esc(r.nodes[0])}">${esc(r.name)}</button>` : esc(r.name)}</span>
                <strong class="tabular" style="color:${r.status === 'open' ? 'var(--emerald)' : r.status === 'strained' ? 'var(--gold)' : 'var(--crimson)'}">${esc(r.status.toUpperCase())} · ${r.flowPct}%</strong>
              </div>
            `).join('')}
            ${economics.shortages.length ? `
              <div class="intel-subhead">Tracked Supply Shortages</div>
              ${economics.shortages.map(sh => `
                <div class="kv-row">
                  <span><button type="button" class="intel-link" data-action="focus-location" data-id="${esc(sh.settlementId)}">${esc(sh.name)}</button></span>
                  <strong class="tabular" style="color:var(--crimson)">Scarcity ${sh.scarcityLevel}% · Unrest ${sh.unrest}%</strong>
                </div>
              `).join('')}
            ` : '<div class="intel-empty">No severe regional shortages reported today.</div>'}
            <div class="intel-section-actions" style="margin-top:8px">
              <button type="button" class="cmd-btn gold" data-action="import-grain" data-tonnes="350">Import 350 t Grain</button>
              <button type="button" class="cmd-btn" data-action="open-drawer" data-drawer="trade">Trade &amp; Caravans →</button>
              <button type="button" class="cmd-btn" data-action="open-drawer" data-drawer="budget">Budget &amp; Minting →</button>
            </div>
          ` : `<div class="intel-empty">${esc(economics.reason)}</div>`}
        </div>
      </details>

      <details class="intel-collapsible" open>
        <summary>
          <span>Military Situation · Separate Command Structures</span>
          <span class="intel-meta-inline tabular">${bb ? `${bb.mobilizedStrength}/${bb.totalSworn} Black Banner` : ''}</span>
        </summary>
        <div class="intel-collapsible-body">
          ${bb ? `
            <div class="intel-command-block">
              <div class="intel-subhead" style="margin-top:0">Black Banner &amp; Garamov Domain (Independent Sovereign Command)</div>
              <div class="kv-row"><span>Stationed Seat</span><strong><button type="button" class="intel-link" data-action="focus-location" data-id="${esc(bb.stationedNodeId)}">${esc(bb.stationedNodeName)}</button></strong></div>
              <div class="kv-row"><span>Active / Sworn Brotherhood</span><strong class="tabular">${bb.mobilizedStrength} / ${bb.totalSworn} (${bb.centralCadre} cadre)</strong></div>
              <div class="kv-row"><span>Domain Wardens &amp; Reserve Pool</span><strong class="tabular">${bb.permanentWardens} wardens · ${bb.domainReservePool.toLocaleString()} reserve</strong></div>
              <div class="kv-row"><span>Second-in-Command</span><strong><button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(bb.secondInCommandId)}">${esc(bb.secondInCommandName)}</button>${bb.cedricLeverage != null ? ` · Lev ${bb.cedricLeverage}%` : ''}</strong></div>
              <div class="kv-row"><span>Supply Line &amp; Field March</span><strong class="tabular" style="color:${bb.supplyLineIntact ? 'var(--emerald)' : 'var(--crimson)'}">${bb.supplyLineIntact ? 'INTACT' : 'SEVERED'} · ${bb.continuousFieldDays}/${bb.safeFieldDays}d</strong></div>
              ${bb.readinessDiagnostics ? `
                <div class="kv-row" data-testid="military-readiness-status">
                  <span>Operational Readiness</span>
                  <strong style="color:${bb.readinessDiagnostics.status === 'optimal' ? 'var(--emerald)' : (bb.readinessDiagnostics.status === 'critical' ? 'var(--crimson)' : 'var(--gold)')}">${esc(bb.readinessDiagnostics.status.toUpperCase())}${bb.readinessDiagnostics.bottlenecks.length ? ` (${bb.readinessDiagnostics.bottlenecks.length} bottleneck${bb.readinessDiagnostics.bottlenecks.length > 1 ? 's' : ''})` : ''}</strong>
                </div>
                ${bb.readinessDiagnostics.bottlenecks.map(bn => `
                  <div class="intel-row-sub" style="margin-top:2px;color:${bn.severity === 'critical' ? 'var(--crimson)' : 'var(--gold-bright)'}">▸ ${esc(bn.label)}: ${esc(bn.detail)}</div>
                `).join('')}
              ` : ''}
            </div>
          ` : ''}

          ${garam ? `
            <div class="intel-command-block">
              <div class="intel-subhead" style="margin-top:0">Garam Imperial Army (Separate Crown of Rimegard — Not Under Eldar)</div>
              <div class="kv-row"><span>Imperial Marshal</span><strong><button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(garam.commanderId)}">${esc(garam.commanderName)}</button>${garam.commanderLeverage != null ? ` · Lev ${garam.commanderLeverage}%` : ''}</strong></div>
              <div class="kv-row"><span>Garamov Frontier Access</span><strong>${esc(garam.frontierPermitStatus)}</strong></div>
              <div class="kv-row"><span>Imperial Muster Strength</span><strong style="color:var(--ink-muted)">${esc(garam.exactFieldStrength.reason)}</strong></div>
            </div>
          ` : ''}

          ${military.available && military.activeSieges.length ? `
            <div class="intel-subhead">Active Overland Sieges</div>
            ${military.activeSieges.map(sg => `
              <div class="kv-row">
                <span><button type="button" class="intel-link" data-action="focus-location" data-id="${esc(sg.settlementId)}">${esc(sg.settlementName)}</button></span>
                <strong class="tabular" style="color:var(--crimson)">Day ${sg.daysElapsed} · Walls ${sg.wallIntegrityPct}%</strong>
              </div>
            `).join('')}
          ` : ''}
          <div class="intel-section-actions" style="margin-top:8px">
            <button type="button" class="cmd-btn gold" data-action="open-drawer" data-drawer="military">Command Black Banner &amp; Logistics →</button>
            <button type="button" class="cmd-btn" data-action="open-war-council">Convene War Council</button>
          </div>
        </div>
      </details>

      ${(() => {
        const cont = selectContinentalHousesAndInstitutions(sim);
        if (!cont.available) return '';
        return `
          <details class="intel-collapsible" data-testid="court-houses-institutions">
            <summary>
              <span>Continental Houses, Clans, Guilds &amp; Institutions</span>
              <span class="intel-meta-inline tabular">${cont.totalHouses} Houses · ${cont.totalRealms} Realms</span>
            </summary>
            <div class="intel-collapsible-body">
              <p class="intel-note">Culturally distinct ruling dynasties, maritime sea-clans, river guilds, ecclesiastical orders, and pass councils across all 13 realms.</p>
              ${cont.realms.map(r => `
                <div class="intel-row-item">
                  <div class="intel-row-title">
                    <strong><button type="button" class="intel-link" data-action="focus-polity" data-id="${esc(r.polityId)}">${esc(r.polityName)}</button></strong>
                    <span class="intel-meta-inline tabular">${r.areaKm2.toLocaleString()} km² · ${r.houses.length} Organs</span>
                  </div>
                  ${r.institution ? `<div class="intel-row-sub">${esc(r.institution.governanceModel)}</div>` : ''}
                  ${r.polityId === 'lumenhold' && r.institution ? `<div class="intel-row-sub" style="color:var(--gold-bright)">${esc(r.institution.religiousHierarchy)}</div>` : ''}
                  <div class="intel-entity-strip">
                    ${r.houses.flatMap(h => h.resolvedMembers.slice(0, 3)).slice(0, 6).map(m => `
                      <button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="${esc(m.id)}">${esc(m.name)}</button>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </details>
        `;
      })()}

      ${(() => {
        const govSum = selectGovernedContinentSummary(sim);
        if (!govSum.available) return '';
        return `
          <details class="intel-collapsible" data-testid="court-governed-continent">
            <summary>
              <span>Governed Continent · Institutions, Works &amp; Crises</span>
              <span class="intel-meta-inline tabular">${govSum.activeCrisisCount} Crises · ${govSum.avgInfrastructurePct}% Infra · ${govSum.totalCounties} Counties</span>
            </summary>
            <div class="intel-collapsible-body">
              <div class="kv-row"><span>Surveyed Governance</span><strong class="tabular">${govSum.totalCanonicalSeats} Canonical Seats · ${govSum.totalCounties} Counties</strong></div>
              <div class="kv-row"><span>Avg Works / Institution Health</span><strong class="tabular">${govSum.avgInfrastructurePct}% · ${govSum.avgInstitutionHealthPct}%</strong></div>
              ${govSum.activeCrises.length ? `
                <div class="intel-subhead">Active Provincial Crises (${govSum.activeCrisisCount})</div>
                ${govSum.activeCrises.slice(0, 6).map(cr => `
                  <div class="kv-row">
                    <span><button type="button" class="intel-link" data-action="focus-location" data-id="${esc(cr.locationId)}">${esc(cr.locationName)}</button> — ${esc(cr.title)}</span>
                    <strong class="tabular" style="color:var(--crimson)">Sev ${cr.severity}% · ${cr.daysActive}d</strong>
                  </div>
                `).join('')}
              ` : '<div class="intel-empty">No severe continental civic crises reported today.</div>'}
              ${govSum.recentCivicActions.length ? `
                <div class="intel-subhead">Recent Civic Interventions (${govSum.recentCivicActions.length})</div>
                ${govSum.recentCivicActions.slice(0, 5).map(lg => `
                  <div class="intel-row-sub">Day ${lg.day} · <strong>${esc(lg.actorName)}</strong> (<button type="button" class="intel-link" data-action="focus-location" data-id="${esc(lg.locationId)}">${esc(lg.locationName)}</button>): ${esc(lg.label)}</div>
                `).join('')}
              ` : ''}
            </div>
          </details>
        `;
      })()}
    `;
  } else {
    bodyHTML = `
      <div class="drawer-section">
        <h3>Sovereign Council &amp; Literary Parley (${council.length} Sworn Officers)</h3>
        <p class="intel-note">Inspect any adviser's full character dossier (relationships, beliefs, memories) or open a 3-column Parley.</p>
        <div class="action-row" style="margin-bottom:10px">
          <button type="button" class="cmd-btn gold" data-action="open-war-council">Convene War Council</button>
          <button type="button" class="cmd-btn" data-action="open-writ-drafter">Stamp Frontier Writ</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${council.map(c => `
            <div class="intel-council-card">
              <div style="display:flex;align-items:center;gap:10px;min-width:0">
                <div class="portrait-list-thumb-md">
                  ${getCharacterPortraitMarkup(c, 'portrait-thumb')}
                </div>
                <div style="min-width:0">
                  <strong style="display:block;font-size:13px;color:var(--gold-bright)"><button type="button" class="intel-link" data-action="open-dossier" data-id="${esc(c.id)}">${esc(c.name)}</button></strong>
                  <small style="display:block;font-size:11px;color:var(--ink-muted)">${esc(c.title)}</small>
                </div>
              </div>
              <div style="display:flex;gap:5px;flex-shrink:0">
                <button type="button" class="cmd-btn" style="padding:4px 8px;font-size:11px" data-action="open-dossier" data-id="${esc(c.id)}">Dossier</button>
                <button type="button" class="cmd-btn gold" style="padding:4px 8px;font-size:11px" data-action="open-parley" data-id="${esc(c.id)}">Parley</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="drawer-section">
        <h3>Cognitive Dialogue Engine &amp; Delegations</h3>
        <div class="kv-row"><span>Engine Mode</span><strong style="color:var(--emerald)">${esc(bridgeStatus.label)}</strong></div>
        <div class="kv-row"><span>Story Card Grounding</span><strong>10 Core + ${storyCardBridge.extendedCount || 1000} Extended Cards</strong></div>
        <div class="action-row" style="margin-top:8px">
          <button type="button" class="cmd-btn ${eco.delegations.aliyaAutoGrain ? 'gold' : ''}" data-action="toggle-delegation" data-key="aliyaAutoGrain">
            Aliya Auto-Grain: ${eco.delegations.aliyaAutoGrain ? 'ON' : 'OFF'}
          </button>
          <button type="button" class="cmd-btn ${eco.delegations.cedricAutoPatrol ? 'gold' : ''}" data-action="toggle-delegation" data-key="cedricAutoPatrol">
            Cedric Patrols: ${eco.delegations.cedricAutoPatrol ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    `;
  }

  return `
    <div class="drawer-hero-banner">
      <img src="${esc(formatArtUrl(ART_ASSETS.factions.householdKeep))}" alt="Royal Court of Blackthorne Keep" referrerPolicy="no-referrer">
      <div class="drawer-hero-caption">
        <strong>Royal Court Intelligence Hub</strong>
        <small>${esc(briefing.available ? briefing.formattedDate : 'Campaign Day 1')} · 10 Core + ${storyCardBridge.extendedCount || 1000} Survey Cards</small>
      </div>
    </div>

    <div class="intel-segmented" role="tablist" aria-label="Royal Court Intelligence sections">
      ${tabs.map(t => `
        <button type="button" role="tab" aria-selected="${activeTab === t.id ? 'true' : 'false'}" class="intel-seg-btn ${activeTab === t.id ? 'active' : ''}" data-action="set-court-tab" data-tab="${t.id}">
          ${esc(t.label)}
        </button>
      `).join('')}
    </div>

    ${bodyHTML}
  `;
}
