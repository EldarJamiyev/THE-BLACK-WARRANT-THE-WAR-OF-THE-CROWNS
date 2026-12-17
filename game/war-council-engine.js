/**
 * Phase 4.3 — Interactive Multi-Round War Council & Great Gathering of Crowns Summit
 *
 * Implements:
 *   1. Round 1 (Opening Positions) -> Round 2 (Adviser Cross-Rebuttal) -> Round 3 (Sovereign Arbitration)
 *      with strict epistemic presence gating, canonical Story Card evidence citation, and durable
 *      3-Layer Provenance Memory writes across all physically present attendees.
 *   2. The Great Gathering of Crowns (7-Elector Quorum Summit Stage) with live seals, institutional
 *      objections, rival claimant counter-offers (Isolde Valemont, Edric Aldricson, Roderic Vael),
 *      and strict 4-of-7 authenticated High Throne recognition roll call.
 *
 * Strictly obeys AGENTS.md & ELDAR_GARAMOV_CANON.md:
 *   - Never auto-decides Eldar's choices, stance, or decrees for the player.
 *   - Zero supernatural mechanics; Eldar is never automatically at Valedorn on Day 1.
 *   - Vane Garamov may offer private household counsel at Blackthorne Keep if invited, with ZERO office or command authority.
 */

import { CANON_CHARACTERS } from './canon-data.js';
import { computeAllElectorBreakdowns } from './political-registry.js';
import { recordPrincipalMemory, PERSISTENT_PRINCIPAL_IDS } from './persistent-npc-memory.js';
import { storyCardBridge } from './story-card-bridge.js';

const ELECTOR_DEMAND_SPECS = Object.freeze({
  goldmere_elector: {
    electorId: 'goldmere_elector',
    characterId: 'elsbeth_goldmere',
    demandTitle: 'Goldmere Grain Tariff & Weighbridge Charter',
    clauseType: 'grain_tariff_compact',
    summary: 'Demands audited Goldmere-to-Frostgate grain tariff parity and non-seizure of merchant convoys.',
    breachRisk: 'Requisitioning merchant grain without compensation flips her ballot toward rival claimants.'
  },
  veyrmark_elector: {
    electorId: 'veyrmark_elector',
    characterId: 'othmar_veyrmark',
    demandTitle: 'Veyrmark Neutrality & Pass Guarantee',
    clauseType: 'neutrality_guarantee',
    summary: 'Demands binding assurance that Black Banner forces will not violate Veyrmark border passes.',
    breachRisk: 'Unannounced troop marches near Veyrmark immediately revoke his pledge.'
  },
  church_first_light: {
    electorId: 'church_first_light',
    characterId: 'aurelian_ix',
    demandTitle: 'Lumenhold Truce & Cathedral Law',
    clauseType: 'canonical_truce',
    summary: 'Demands lawful restraint in succession tribunals and protection of Lumenhold winter pilgrim roads.',
    breachRisk: 'Unlawful executions or broken truces collapse his ecclesiastical authentication.'
  },
  ironvale_elector: {
    electorId: 'ironvale_elector',
    characterId: 'oswin_ironholt',
    demandTitle: 'Ironholt Foundry & Mine Security Accord',
    clauseType: 'iron_corridor_accord',
    summary: 'Demands joint iron-corridor patrol security and mutual foundry steel quotas.',
    breachRisk: 'Corridor disruption or steel embargoes push Ironholt into Roderic Vael\'s camp.'
  },
  western_houses: {
    electorId: 'western_houses',
    characterId: 'cedric_ashbourne',
    demandTitle: 'Western Houses Causeway & Levy Charter',
    clauseType: 'causeway_charter',
    summary: 'Demands imperial treasury respect for Western House levies and marsh-bridge maintenance.',
    breachRisk: 'Ignoring Western border infrastructure drives Ashbourne into Isolde\'s bloc.'
  },
  northern_marches: {
    electorId: 'northern_marches',
    characterId: 'valric_thornwall',
    demandTitle: 'Northern Frontier Mutual Watch Pact',
    clauseType: 'frontier_watch_pact',
    summary: 'Demands clear separation of Garamov Domain watch stations from Garam Imperial garrison zones.',
    breachRisk: 'Border encroachment breaks Garam frontier solidarity.'
  },
  chartered_cities: {
    electorId: 'chartered_cities',
    characterId: 'lysa_quill',
    demandTitle: 'Valedorn Chartered Cities Legal Audit & Toll Charter',
    clauseType: 'legal_audit_warrant',
    summary: 'Demands corroborated evidence on King Aldric III\'s final writ and stable guild customs before authenticating any crown claim.',
    breachRisk: 'Suppressing the Seals Inquiry or raising arbitrary tariffs blocks guild authentication.'
  }
});

export const ELECTOR_TREATY_DEMANDS = Object.freeze({
  ...ELECTOR_DEMAND_SPECS,
  // Preserve character-ID lookup aliases for backward compatibility
  elsbeth_goldmere: ELECTOR_DEMAND_SPECS.goldmere_elector,
  othmar_veyrmark: ELECTOR_DEMAND_SPECS.veyrmark_elector,
  aurelian_ix: ELECTOR_DEMAND_SPECS.church_first_light,
  oswin_ironholt: ELECTOR_DEMAND_SPECS.ironvale_elector,
  cedric_ashbourne: ELECTOR_DEMAND_SPECS.western_houses,
  mirelle_ashcombe: ELECTOR_DEMAND_SPECS.western_houses,
  valric_thornwall: ELECTOR_DEMAND_SPECS.northern_marches,
  lysa_quill: ELECTOR_DEMAND_SPECS.chartered_cities,
  tomas_veyr: ELECTOR_DEMAND_SPECS.chartered_cities
});

/**
 * Evaluate live Great Gathering negotiation terms & vote-flip risk for all 7 Electors.
 */
export function evaluateGreatGatheringBargains(state) {
  const rawBreakdowns = computeAllElectorBreakdowns(state);
  const breakdowns = Array.isArray(rawBreakdowns)
    ? rawBreakdowns
    : (Array.isArray(rawBreakdowns?.electors) ? rawBreakdowns.electors : Object.values(rawBreakdowns || {}));
  const pacts = Array.isArray(state?.livingRealm?.diplomaticPacts) ? state.livingRealm.diplomaticPacts : [];
  const breachedPacts = pacts.filter(p => p.status === 'breached');
  return breakdowns.map(b => {
    const eid = b.electorId || b.id;
    const spec = ELECTOR_TREATY_DEMANDS[eid] || {
      electorId: eid,
      demandTitle: 'Constitutional Compact Guarantee',
      clauseType: 'compact_guarantee',
      summary: 'Demands written adherence to lawful succession and Compact obligations.',
      breachRisk: 'Breaking sworn pacts withdraws Electoral authentication.'
    };
    const mem = state?.npcMemories?.[eid] || null;
    const hasBrokenPromise = Boolean(
      breachedPacts.some(p => (p.parties || []).includes(b.polityId)) ||
      (mem?.episodic || []).some(m => String(m.kind || '').toUpperCase() === 'BROKEN_PROMISE' && !m.resolved)
    );
    const activeTreaty = pacts.some(p => p.status === 'active' && ((p.parties || []).includes(b.polityId) || p.clauseType === spec.clauseType));
    return {
      electorId: eid,
      electorName: b.name || b.electorName || eid,
      authenticatedBallot: Boolean(b.authenticatedBallot),
      formalCommitment: Boolean(b.formalCommitment),
      supportScore: Math.round(Number(b.supportScore ?? b.score ?? 50)),
      demandTitle: spec.demandTitle,
      summary: spec.summary,
      breachRisk: spec.breachRisk,
      treatySatisfied: activeTreaty,
      voteFlipRisk: hasBrokenPromise ? 'high' : (activeTreaty ? 'low' : 'moderate')
    };
  });
}

export const COUNCIL_STANCES = Object.freeze([
  { id: 'sovereign_law', label: 'Sovereign Law', summary: 'Invoke the First Compact, written jurisdiction, and lawful precedent.' },
  { id: 'black_warrant', label: 'Black Warrant', summary: 'Assert disciplined frontier deterrence and readiness without recklessness.' },
  { id: 'honour_without_vanity', label: 'Honour Without Vanity', summary: 'Stand on proven conduct, sworn word, and restrained magnanimity.' },
  { id: 'archive_and_evidence', label: 'Archive and Evidence', summary: 'Demand dated seals, witness testimony, and corroborated ledgers.' },
  { id: 'private_candor', label: 'Private Candor', summary: 'Weigh direct household trust and candid counsel behind closed doors.' }
]);

const DEFAULT_COUNCIL_ROSTER = Object.freeze([
  'aliya_jamiyeva',
  'cedric_ravenshield',
  'serella_garamov',
  'odran_voss',
  'cassian_garamov'
]);

/**
 * Resolve which advisers are physically present to sit at Eldar's War Council.
 * Strictly checks location presence (no magical remote telepathy across the continent).
 */
export function resolvePresentCouncilAdvisers(state, requestedIds = DEFAULT_COUNCIL_ROSTER) {
  const playerLoc = state?.logistics?.playerParty?.locationId || 'blackthorne_keep';
  const list = Array.isArray(requestedIds) && requestedIds.length ? requestedIds : DEFAULT_COUNCIL_ROSTER;
  const present = [];

  for (const id of list) {
    if (id === 'vane_garamov') {
      // Vane resides privately at Blackthorne Keep; never holds office or accompanies distant marches
      if (playerLoc === 'blackthorne_keep') {
        present.push({
          id: 'vane_garamov',
          name: 'Vane Garamov',
          title: 'Senior House Elder (Private Household Counsel · No Office)',
          present: true,
          locationId: 'blackthorne_keep'
        });
      }
      continue;
    }
    const char = CANON_CHARACTERS.find(c => c.id === id);
    if (!char) continue;
    const lifeLoc = state?.livingRealm?.characterLives?.[id]?.locationId || state?.livingRealm?.characterLife?.[id]?.currentLocationId || char.locationId || 'blackthorne_keep';
    const isCompanion = id === 'cedric_ravenshield' || id === 'aliya_jamiyeva';
    const isPresent = lifeLoc === playerLoc || (playerLoc === 'blackthorne_keep' && char.polityId === 'garamov_domain') || (isCompanion && playerLoc !== 'valedorn_city');
    if (isPresent) {
      present.push({
        id: char.id,
        name: char.name,
        title: char.title || 'Council Adviser',
        present: true,
        locationId: lifeLoc
      });
    }
  }

  return present.slice(0, 5);
}

/**
 * Round 2: Generate grounded Adviser Cross-Rebuttals where council members react directly
 * to each other's Round 1 positions without leaking hidden secrets prematurely.
 */
export function generateCouncilCrossRebuttals(state, question = '', round1Responses = []) {
  const list = Array.isArray(round1Responses) ? round1Responses : [];
  if (list.length < 2) return [];

  const byId = new Map(list.map(r => [r.characterId, r]));
  const grainT = Math.round(state?.economy?.grainStoresT || 1900);
  const mobilized = Math.round(state?.logistics?.blackBanner?.mobilizedStrength || 200);
  const rebuttals = [];

  if (byId.has('aliya_jamiyeva') && byId.has('cedric_ravenshield')) {
    rebuttals.push({
      speakerId: 'aliya_jamiyeva',
      speakerName: 'Grand Duchess Aliya Jamiyeva',
      targetId: 'cedric_ravenshield',
      targetName: 'Cedric Ravenshield',
      tension: 'Granary Burn vs. Muster Readiness',
      text: `Cedric speaks soundly on frontier deterrence with ${mobilized} arms under the Black Banner, yet steel cannot replace barley. With ${grainT.toLocaleString()} t in main granaries and winter tightening the passes, any premature field mobilization without secured Frostgate convoys will starve the highland parishes.`
    });
    rebuttals.push({
      speakerId: 'cedric_ravenshield',
      speakerName: 'Cedric Ravenshield',
      targetId: 'aliya_jamiyeva',
      targetName: 'Grand Duchess Aliya Jamiyeva',
      tension: 'Timed Deterrence vs. Civil Conservation',
      text: `Aliya's granary tallies are right—I will not spend a bushel needlessly. That is why our staged 24h vanguard (420) exists: enough steel on Frostgate Pass to keep trespassers outside the 121 pillars without pulling 1,800 reservists off the mines and mills.`
    });
  }

  if (byId.has('serella_garamov') && (byId.has('cassian_garamov') || byId.has('odran_voss'))) {
    const target = byId.has('cassian_garamov')
      ? { id: 'cassian_garamov', name: 'Cassian Garamov' }
      : { id: 'odran_voss', name: 'Odran Voss' };
    rebuttals.push({
      speakerId: 'serella_garamov',
      speakerName: 'Lady Serella Garamov',
      targetId: target.id,
      targetName: target.name,
      tension: 'Authenticated Compact Law vs. Uncorroborated Rumour',
      text: target.id === 'cassian_garamov'
        ? `Cassian urges speed toward southern alignments, yet brings tavern talk rather than dated wax. The First Compact binds us only to authenticated writs laid before the High Court—never to whispered promises from Valedorn.`
        : `Odran's watch-station signals are indispensable for timing, yet a beacon flash is not a constitutional instrument. Pair every intercept with an attested Story Card or seal before we cite it to the Seven Electors.`
    });
  }

  if (byId.has('odran_voss') && byId.has('cedric_ravenshield')) {
    rebuttals.push({
      speakerId: 'odran_voss',
      speakerName: 'Odran Voss',
      targetId: 'cedric_ravenshield',
      targetName: 'Cedric Ravenshield',
      tension: 'Quiet Verification vs. Open Banners',
      text: `If Cedric rides openly before our 31 watch stations confirm who holds Greybridge and Frostgate Outer Hall, every rival factor south of the watershed will read our column's count before sundown. Verify the courier seals first.`
    });
  }

  if (byId.has('vane_garamov')) {
    const firstOther = list.find(r => r.characterId !== 'vane_garamov');
    rebuttals.push({
      speakerId: 'vane_garamov',
      speakerName: 'Vane Garamov',
      targetId: firstOther?.characterId || 'council',
      targetName: firstOther?.name || 'the Council',
      tension: 'Evidence & Custom vs. Hasty Consensus',
      text: `I hold no seat or vote at this table, Eldar—only an elder's caution. Before you rule on "${String(question || 'this question').slice(0, 64)}", ask each speaker what single verified fact would change their own recommendation.`
    });
  }

  // Fallback pairwise rebuttal if custom adviser set was convened
  if (!rebuttals.length && list.length >= 2) {
    rebuttals.push({
      speakerId: list[1].characterId,
      speakerName: list[1].name,
      targetId: list[0].characterId,
      targetName: list[0].name,
      tension: 'Strategic Counter-Weight',
      text: `${list[0].name} weighs the immediate pressure well, yet we must also test the winter logistics and Compact legality before affixing House Garamov's seal.`
    });
  }

  return rebuttals;
}

/**
 * Round 3: Sovereign Arbitration — Eldar chooses a stance, optional Story Card evidence,
 * and binding decree text. Writes council-visibility provenance memories to all present principals.
 */
export function arbitrateWarCouncilDecree(sim, councilSession, options = {}) {
  if (!sim?.state) return { ok: false, reason: 'Simulation state unavailable.' };
  const stanceId = COUNCIL_STANCES.some(s => s.id === options.stanceId) ? options.stanceId : 'sovereign_law';
  const decreeText = String(options.decreeText || '').trim();
  if (decreeText.length < 4) {
    return { ok: false, reason: 'Enter a clear Sovereign Decree before sealing Round 3 arbitration.' };
  }

  const card = options.evidenceCardId ? storyCardBridge.getCardById?.(options.evidenceCardId) || null : null;
  const attendees = (councilSession?.responses || []).map(r => r.characterId).filter(Boolean);
  const currentDay = Math.max(1, Math.floor(Number(sim.state.meta?.totalDaysElapsed || 0)) + 1);

  const memoryWrites = [];
  for (const charId of attendees) {
    if (!PERSISTENT_PRINCIPAL_IDS.includes(charId)) continue;
    const res = recordPrincipalMemory(sim.state, charId, {
      topic: 'war_council_decree',
      summary: `War Council Decree (${stanceId.replace(/_/g, ' ')})${card ? ` citing [${card.title}]` : ''}: "${decreeText.slice(0, 120)}"`,
      provenance: 'witnessed',
      visibility: 'council',
      sourceActor: 'eldar_garamov',
      campaignDay: currentDay,
      confidence: 'established'
    });
    if (res.recorded) memoryWrites.push(charId);
  }

  // Grounded morality & legitimacy nudges (respecting Eldar's 100/100 peak-human canon)
  if (sim.state.morality) {
    if (stanceId === 'sovereign_law' || stanceId === 'archive_and_evidence') {
      sim.state.morality.legality = Math.min(100, (sim.state.morality.legality ?? 72) + (card ? 3 : 2));
    } else if (stanceId === 'honour_without_vanity') {
      sim.state.morality.honour = Math.min(100, (sim.state.morality.honour ?? 95) + 1);
    } else if (stanceId === 'black_warrant') {
      sim.state.morality.dread = Math.min(100, (sim.state.morality.dread ?? 25) + 2);
    }
  }

  const chronicleLine = `War Council Arbitrated (${stanceId.replace(/_/g, ' ')})${card ? ` · Evidence: ${card.title}` : ''}: ${decreeText.slice(0, 150)}`;
  if (typeof sim.logChronicle === 'function') {
    sim.logChronicle('War Council', chronicleLine);
  }

  return {
    ok: true,
    stanceId,
    evidenceCard: card ? { id: card.id, title: card.title } : null,
    decreeText,
    attendeesCount: attendees.length,
    memoryWrites,
    chronicleLine
  };
}

const RIVAL_CLAIMANT_OFFERS = Object.freeze({
  goldmere_elector: {
    claimant: 'Queen Isolde Valemont',
    counterOffer: 'Promises Crown monopoly over Valedorn river-grain customs in exchange for immediate harvest credit.'
  },
  veyrmark_elector: {
    claimant: 'Grand Duke Othmar Neutral Bloc',
    counterOffer: 'Prefers a decentralized Regency Compact protecting Silvercross clearinghouse independence.'
  },
  northern_marches: {
    claimant: 'Duke Roderic Vael',
    counterOffer: 'Offers heavy southern iron garrisons for the northern marches in exchange for feudal fealty.'
  },
  ironvale_elector: {
    claimant: 'Duke Roderic Vael',
    counterOffer: 'Guarantees Crown arms contracts for Ironvale foundries if foundry levies stay mobilized.'
  },
  chartered_cities: {
    claimant: 'Prince Edric Aldricson',
    counterOffer: 'Pledges municipal tax exemptions and chartered harbour privileges to win guild endorsements.'
  },
  western_houses: {
    claimant: 'Queen Isolde Valemont',
    counterOffer: 'Offers western peerage confirmations to preserve traditional baronial land charters.'
  },
  church_first_light: {
    claimant: 'Queen Isolde Valemont',
    counterOffer: 'Seeks traditional Lion Square cathedral consecration anchored on bloodline continuity.'
  }
});

/**
 * Evaluate whether the Great Gathering of Crowns Conclave is open for formal roll call.
 * Respects Day 1 epistemic isolation (Eldar is NOT automatically at Valedorn on Day 1!).
 */
export function evaluateGreatGatheringEligibility(state) {
  const day = Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed || 0)) + 1);
  const summonsArrived = Boolean(
    day >= 3 ||
    state?.politics?.interregnumSummonsArrived ||
    (state?.chronicleLog || []).some(e => /interregnum summons|crimson[- ]sealed|great gathering/i.test(String(e?.text || '')))
  );
  const playerLoc = state?.logistics?.playerParty?.locationId || 'blackthorne_keep';
  return {
    summonsArrived,
    day,
    playerLoc,
    atValedorn: playerLoc === 'valedorn_city',
    canConveneFormalRollCall: summonsArrived,
    statusNote: summonsArrived
      ? (playerLoc === 'valedorn_city'
        ? 'Eldar stands in person before the Great Gathering Chamber at Valedorn.'
        : 'Interregnum Summons received — Eldar may conduct a Proxy Seal Audit or march south to attend the Valedorn Conclave in person.')
      : 'Day 1–2 Dawn Watch: No authenticated Interregnum Summons from Valedorn has yet cleared Frostgate Outer Hall. You may inspect preliminary Elector dossiers, but formal roll call opens once physical couriers arrive.'
  };
}

/**
 * Build the complete 7-Elector Great Gathering of Crowns Summit state.
 */
export function buildGreatGatheringSummitState(state) {
  const eligibility = evaluateGreatGatheringEligibility(state);
  const quorum = computeAllElectorBreakdowns(state);
  const seats = quorum.electors.map(e => {
    const rival = RIVAL_CLAIMANT_OFFERS[e.id] || {
      claimant: 'Rival Claimant Coalition',
      counterOffer: 'Pressing competing Valedorn concessions.'
    };
    const authenticated = Boolean(e.isPledged && e.support >= e.supportThreshold && e.domainLegitimacy >= e.legitimacyGate);
    return {
      ...e,
      authenticated,
      rivalClaimant: rival.claimant,
      rivalCounterOffer: rival.counterOffer
    };
  });
  const authenticatedVotes = seats.filter(s => s.authenticated).length;
  return {
    eligibility,
    totalSeats: 7,
    quorumRequired: 4,
    pledgedCount: quorum.pledgedCount,
    authenticatedVotes,
    quorumMet: authenticatedVotes >= 4,
    votesNeeded: Math.max(0, 4 - authenticatedVotes),
    seats
  };
}

/**
 * Resolve a live Great Gathering of Crowns 7-Elector Roll-Call Ballot.
 * Enforces the strict 4-of-7 authenticated High Throne recognition rule.
 */
export function castGreatGatheringRollCall(sim, options = {}) {
  if (!sim?.state) return { ok: false, reason: 'Simulation state unavailable.' };
  const eligibility = evaluateGreatGatheringEligibility(sim.state);
  if (!eligibility.canConveneFormalRollCall && !options.previewOnly) {
    return {
      ok: false,
      blockedByEpistemicGate: true,
      reason: eligibility.statusNote
    };
  }

  const currentDayCheck = Math.max(1, Math.floor(Number(sim.state.meta?.totalDaysElapsed || 0)) + 1);
  const lastRollCallDay = Number(sim.state.politics?.lastGreatGatheringRollCallDay || 0);
  if (!options.previewOnly && lastRollCallDay > 0 && (currentDayCheck - lastRollCallDay) < 3) {
    const waitDays = 3 - (currentDayCheck - lastRollCallDay);
    return {
      ok: false,
      cooldownActive: true,
      waitDays,
      reason: `The Great Gathering conclave requires ${waitDays} more day(s) of chancery recess before calling another formal roll call.`
    };
  }

  const stanceId = COUNCIL_STANCES.some(s => s.id === options.stanceId) ? options.stanceId : 'sovereign_law';
  const card = options.evidenceCardId ? storyCardBridge.getCardById?.(options.evidenceCardId) || null : null;
  const cardHaystack = `${card?.title || ''} ${card?.entry || ''}`.toLowerCase();
  const electors = sim.state.politics?.electors || [];
  const shifts = [];

  for (const e of electors) {
    let delta = 0;
    if (stanceId === 'sovereign_law' && (e.id === 'church_first_light' || e.id === 'western_houses' || e.id === 'chartered_cities')) {
      delta += 3;
    } else if (stanceId === 'black_warrant' && (e.id === 'northern_marches' || e.id === 'ironvale_elector')) {
      delta += 3;
    } else if (stanceId === 'honour_without_vanity' && (e.id === 'church_first_light' || e.id === 'veyrmark_elector')) {
      delta += 3;
    } else if (stanceId === 'archive_and_evidence' && (e.id === 'veyrmark_elector' || e.id === 'chartered_cities' || e.id === 'church_first_light')) {
      delta += 4;
    }

    if (card) {
      if (/compact|law|charter|oath|elector/.test(cardHaystack) && (e.id === 'church_first_light' || e.id === 'western_houses' || e.id === 'chartered_cities')) {
        delta += 4;
      }
      if (/grain|goldmere|harvest|frostgate|trade/.test(cardHaystack) && (e.id === 'goldmere_elector' || e.id === 'ironvale_elector')) {
        delta += 5;
      }
      if (/silvercross|veyrmark|debt|neutral/.test(cardHaystack) && e.id === 'veyrmark_elector') {
        delta += 5;
      }
    }

    if (delta !== 0 && !options.previewOnly) {
      e.eldarSupport = Math.max(0, Math.min(100, Math.round((e.eldarSupport || 0) + delta)));
      if (e.eldarSupport >= 70) {
        e.leaning = 'eldar_garamov';
        e.backing = 'eldar';
      }
      shifts.push({ electorId: e.id, name: e.name, delta, newSupport: e.eldarSupport });
    }
  }

  const summit = buildGreatGatheringSummitState(sim.state);
  const currentDay = Math.max(1, Math.floor(Number(sim.state.meta?.totalDaysElapsed || 0)) + 1);

  if (!options.previewOnly) {
    if (sim.state.politics) sim.state.politics.lastGreatGatheringRollCallDay = currentDay;
    for (const pid of ['aurelian_ix', 'elsbeth_goldmere', 'othmar_veyrmark', 'isolde_valemont']) {
      if (PERSISTENT_PRINCIPAL_IDS.includes(pid)) {
        recordPrincipalMemory(sim.state, pid, {
          topic: 'great_gathering_roll_call',
          summary: `Great Gathering Roll Call (${stanceId.replace(/_/g, ' ')}): Eldar secured ${summit.authenticatedVotes}/7 authenticated Electoral seals (${summit.quorumMet ? '4/7 QUORUM MET' : 'QUORUM UNMET'}).`,
          provenance: 'public',
          visibility: 'public',
          sourceActor: 'great_gathering_chancery',
          campaignDay: currentDay,
          confidence: 'established'
        });
      }
    }
    if (typeof sim.logChronicle === 'function') {
      sim.logChronicle(
        'Great Gathering',
        `Elector Roll Call tallied (${stanceId.replace(/_/g, ' ')}): ${summit.authenticatedVotes} / 7 authenticated seals (${summit.quorumMet ? 'High Throne Recognition Quorum Achieved' : `${summit.votesNeeded} more needed for 4-of-7 recognition`}).`
      );
    }
  }

  return {
    ok: true,
    stanceId,
    evidenceCard: card ? { id: card.id, title: card.title } : null,
    shifts,
    summit,
    recognized: summit.quorumMet
  };
}
