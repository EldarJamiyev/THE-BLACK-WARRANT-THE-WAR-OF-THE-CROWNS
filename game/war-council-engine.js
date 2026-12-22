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

import { CANON_CHARACTERS, POLITIES } from './canon-data.js';
import { computeAllElectorBreakdowns } from './political-registry.js';
import { recordPrincipalMemory, PERSISTENT_PRINCIPAL_IDS } from './persistent-npc-memory.js';
import { storyCardBridge } from './story-card-bridge.js';
import { applyTreasuryDelta } from './economy.js';
import { arePolitiesAtWar } from './territorial-engine.js';
import { appendCausalEvent } from './living-realm.js';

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
    const mem = state?.npcMemories?.[spec.characterId || eid] || state?.npcMemories?.[eid] || null;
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

export const ALLIED_VASSAL_COMMANDERS = Object.freeze([
  {
    id: 'cedric_ravenshield',
    name: 'Marshal Cedric Ravenshield',
    rank: 'Field Marshal of the Black Banner',
    polityId: 'garamov_domain',
    polityName: 'Garamov Domain',
    seatId: 'blackthorne_keep',
    seatName: 'Blackthorne Keep',
    specialty: 'Alpine Bastion & Cadre Drill',
    troops: 420,
    etaDays: 0,
    summonCostSM: 0,
    doctrineBonus: '+12% Black Banner Fortification & Winter Cohesion',
    summary: 'Commands the central Blackthorne cadre directly beneath Grand Duke Eldar Garamov.'
  },
  {
    id: 'togrul_garamov',
    name: 'Lord Togrul Garamov',
    rank: 'Captain of the Grey Watch',
    polityId: 'garamov_domain',
    polityName: 'Garamov Domain',
    seatId: 'frostgate',
    seatName: 'Frostgate Citadel',
    specialty: '565 km Frontier Reconnaissance',
    troops: 260,
    etaDays: 1,
    summonCostSM: 120,
    doctrineBonus: '+18% Frontier Watch Station Intercept & Cairn Security',
    summary: 'Guards the northern Frostgate pass and 31 boundary watch stations along the closed frontier.'
  },
  {
    id: 'lucien_moreau',
    name: 'Lord Lucien Moreau',
    rank: 'Vanguard Quartermaster & Warden Captain',
    polityId: 'garamov_domain',
    polityName: 'Garamov Domain',
    seatId: 'blackthorne_keep',
    seatName: 'Blackthorne Keep',
    specialty: 'Convoy Escort & Siege Logistics',
    troops: 180,
    etaDays: 0,
    summonCostSM: 0,
    doctrineBonus: '-15% Winter Grain Spoilage on Alpine Supply Trains',
    summary: 'Coordinates armed grain escorts and mountain baggage trains from Blackthorne Keep.'
  },
  {
    id: 'valric_thornwall',
    name: 'Vanguard-Lord Valric Thornwall',
    rank: 'Marshal of the Northern Spear-Ban',
    polityId: 'garam',
    polityName: 'Garam Empire',
    seatId: 'rimegard',
    seatName: 'Rimegard',
    specialty: 'Winter Heavy Pike & Mountain Columns',
    troops: 680,
    etaDays: 2,
    summonCostSM: 280,
    doctrineBonus: '+15% Shock Resistance in Snow & Pass Engagements',
    summary: 'Veteran northern spear-captain operating under Garam Compact military reciprocity.'
  },
  {
    id: 'sorin_blackwater',
    name: 'Voivode-Captain Sorin Blackwater',
    rank: 'Commander of the Border Lancers',
    polityId: 'marcher',
    polityName: 'Marcher Principalities',
    seatId: 'blackfen',
    seatName: 'Blackfen Causeway',
    specialty: 'Bridgehead & Screening Cavalry',
    troops: 540,
    etaDays: 3,
    summonCostSM: 240,
    doctrineBonus: '+20% River Crossing Recon & Counter-Raiding Mobility',
    summary: 'Leads hard-riding border lancers sworn to screen northern river approaches against Hollow Crown raids.'
  },
  {
    id: 'boren_kael',
    name: 'Castellan Boren Kael',
    rank: 'Master of Siege Works',
    polityId: 'valedorn',
    polityName: 'High Crown of Valedorn',
    seatId: 'wolfhaven',
    seatName: 'Wolfhaven',
    specialty: 'Stone Bastions & Frontier Fortifications',
    troops: 390,
    etaDays: 2,
    summonCostSM: 210,
    doctrineBonus: '+22% Siege Defence & Crossing Fortification Speed',
    summary: 'Specialist engineer-captain versed in masonry repair and fortified stone ramparts.'
  },
  {
    id: 'astrid_kelp_eye',
    name: 'Captain Astrid Kelp-Eye',
    rank: 'Mist-Pilot & Coastal Scout',
    polityId: 'skeld',
    polityName: 'Empire of Skeld',
    seatId: 'reefwatch_shoal',
    seatName: 'Reefwatch Shoal',
    specialty: 'Coastal Supply & Storm Navigation',
    troops: 310,
    etaDays: 4,
    summonCostSM: 260,
    doctrineBonus: '+15% Maritime Supply Escort & Fog Ambush Prevention',
    summary: 'Commands swift coastal longships capable of landing winter provisions past blockades.'
  },
  {
    id: 'gideon_frost',
    name: 'Warden-Knight Gideon Frost',
    rank: 'Prelate-Captain of the Ridge',
    polityId: 'avarran',
    polityName: 'Avarran Empire',
    seatId: 'highpass_crag',
    seatName: 'Highpass Crag',
    specialty: 'High-Altitude Beacon & Ridge Defence',
    troops: 450,
    etaDays: 3,
    summonCostSM: 290,
    doctrineBonus: '+16% Mountain Pass Defence & Night Watch Signal Relay',
    summary: 'Highland veteran who relays winter signal fires across the northern granite passes.'
  }
]);

export const STRATEGIC_MILITARY_DIRECTIVES = Object.freeze([
  {
    id: 'frontier_watch_patrol',
    name: 'Seal the 565 km Frontier Watch',
    category: 'Frontier Security',
    costSM: 180,
    durationDays: 14,
    readinessBonus: 8,
    summary: 'Deploy rotating paired patrols across all 121 pillars, 387 cairns, and 31 watch stations to choke unauthorized crossings.',
    effectLabel: '+8 Frontier Security · Immediate Interception Readiness (14d)'
  },
  {
    id: 'grain_convoy_escort',
    name: 'Armed Grain Convoy Escort',
    category: 'Winter Logistics',
    costSM: 220,
    durationDays: 14,
    readinessBonus: 6,
    summary: 'Assign Black Banner outriders to escort winter grain wagons along Goldmere–Blackthorne arteries before heavy snows.',
    effectLabel: '+45 t Secured Winter Reserve · -25% Bandit Interdiction (14d)'
  },
  {
    id: 'frostgate_fortification',
    name: 'Reinforce Frostgate & Greybridge Approaches',
    category: 'Fortification',
    costSM: 320,
    durationDays: 21,
    readinessBonus: 12,
    summary: 'Pre-position timber palisades, ballista bolts, and heated brazier oil along Frostgate Pass and the Greybridge approaches.',
    effectLabel: '+12 Bastion Defence · +6 Garrison Cohesion (21d)'
  },
  {
    id: 'black_banner_drill',
    name: 'Winter Nightfall Cadre Drill',
    category: 'Force Readiness',
    costSM: 150,
    durationDays: 10,
    readinessBonus: 10,
    summary: 'Conduct disciplined dawn-watch forced marches and shield-wall drills under Eldar Garamov’s personal standard.',
    effectLabel: '+10 Cadre Drill · +5 Black Banner Morale (10d)'
  },
  {
    id: 'river_corridor_interdiction',
    name: 'Ordel-Blackfen Corridor Screen',
    category: 'Reconnaissance',
    costSM: 260,
    durationDays: 14,
    readinessBonus: 9,
    summary: 'Establish forward courier relays and picket scouts watching Blackfen Causeway and southern troop columns.',
    effectLabel: '+20% Courier Interception · Early Column Sighting (14d)'
  },
  {
    id: 'winter_forage_reserve',
    name: 'Quartermaster Winter Forage & Remounts',
    category: 'Sustainment',
    costSM: 290,
    durationDays: 21,
    readinessBonus: 7,
    summary: 'Purchase salted meat, horseflesh remounts, and wool cloaks across the ten resident strata under strict weighbridge audit.',
    effectLabel: '-20% March Attrition · +15% Reserve Remounts (21d)'
  }
]);

export function createInitialWarCouncilState() {
  return {
    summonedCommanders: {},
    activeDirectives: {},
    directiveHistory: []
  };
}

export function ensureWarCouncilState(state) {
  if (!state || typeof state !== 'object') return createInitialWarCouncilState();
  if (!state.livingRealm || typeof state.livingRealm !== 'object') {
    state.livingRealm = {};
  }
  const wc = state.livingRealm.warCouncil;
  if (!wc || typeof wc !== 'object') {
    state.livingRealm.warCouncil = createInitialWarCouncilState();
    return state.livingRealm.warCouncil;
  }
  if (!wc.summonedCommanders || typeof wc.summonedCommanders !== 'object') wc.summonedCommanders = {};
  if (!wc.activeDirectives || typeof wc.activeDirectives !== 'object') wc.activeDirectives = {};
  if (!Array.isArray(wc.directiveHistory)) wc.directiveHistory = [];
  return wc;
}

export function buildWarCouncilCommandView(state) {
  const wc = ensureWarCouncilState(state);
  const treasurySM = Number(state?.economy?.treasurySM ?? 0);
  const currentDay = Number(state?.meta?.totalDaysElapsed || 0) + 1;
  const activeWars = Array.isArray(state?.livingRealm?.activeWars) ? state.livingRealm.activeWars : [];

  const commanders = ALLIED_VASSAL_COMMANDERS.map((spec) => {
    const rec = wc.summonedCommanders[spec.id] || null;
    const atWarWithPolity = spec.polityId !== 'garamov_domain' && typeof arePolitiesAtWar === 'function'
      ? arePolitiesAtWar(state, 'garamov_domain', spec.polityId)
      : false;
    const status = rec?.status || 'available';
    const canSummon = status === 'available' && !atWarWithPolity && treasurySM >= spec.summonCostSM;
    let blockedReason = null;
    if (atWarWithPolity) blockedReason = `At war with ${spec.polityName}`;
    else if (status !== 'available') blockedReason = status === 'present' ? 'Present at War Council' : `En route (${rec?.etaRemainingDays || 0}d)`;
    else if (treasurySM < spec.summonCostSM) blockedReason = `Requires ${spec.summonCostSM} SM`;
    return {
      ...spec,
      status,
      atWarWithPolity,
      canSummon,
      blockedReason,
      summonedDay: rec?.summonedDay || null,
      etaRemainingDays: rec?.etaRemainingDays ?? spec.etaDays,
      arrivedDay: rec?.arrivedDay || null
    };
  });

  const directives = STRATEGIC_MILITARY_DIRECTIVES.map((spec) => {
    const rec = wc.activeDirectives[spec.id] || null;
    const active = Boolean(rec && rec.active !== false && Number(rec.remainingDays || 0) > 0);
    const canIssue = !active && treasurySM >= spec.costSM;
    let blockedReason = null;
    if (active) blockedReason = `Active (${rec.remainingDays}d left)`;
    else if (treasurySM < spec.costSM) blockedReason = `Requires ${spec.costSM} SM`;
    return {
      ...spec,
      active,
      canIssue,
      blockedReason,
      issuedDay: rec?.issuedDay || null,
      remainingDays: rec?.remainingDays || 0
    };
  });

  const presentCommanders = commanders.filter(c => c.status === 'present');
  const enRouteCommanders = commanders.filter(c => c.status === 'en_route');
  const activeDirectives = directives.filter(d => d.active);
  const totalSummonedTroops = commanders
    .filter(c => c.status === 'present' || c.status === 'en_route')
    .reduce((acc, c) => acc + c.troops, 0);

  return {
    currentDay,
    treasurySM,
    activeWarCount: activeWars.length,
    commanders,
    directives,
    presentCommanders,
    enRouteCommanders,
    activeDirectives,
    totalSummonedTroops,
    history: wc.directiveHistory.slice(-10).reverse()
  };
}

export function summonVassalCommander(state, commanderId, options = {}) {
  const wc = ensureWarCouncilState(state);
  const spec = ALLIED_VASSAL_COMMANDERS.find(c => c.id === commanderId);
  if (!spec) {
    return { ok: false, reason: `Unknown allied vassal commander: ${commanderId || 'none'}.` };
  }
  const currentDay = Number(state?.meta?.totalDaysElapsed || 0) + 1;
  if (spec.polityId !== 'garamov_domain' && arePolitiesAtWar(state, 'garamov_domain', spec.polityId)) {
    return {
      ok: false,
      reason: `Cannot summon ${spec.name}: active state of war with ${spec.polityName} closes the Compact writ.`
    };
  }
  const existing = wc.summonedCommanders[spec.id];
  if (existing && (existing.status === 'present' || existing.status === 'en_route')) {
    return {
      ok: false,
      reason: existing.status === 'present'
        ? `${spec.name} is already seated at the Blackthorne War Council.`
        : `${spec.name} is already en route (${existing.etaRemainingDays} day(s) remaining).`
    };
  }
  const costSM = Math.max(0, Number(spec.summonCostSM || 0));
  const treasurySM = Number(state?.economy?.treasurySM ?? 0);
  if (costSM > 0 && treasurySM < costSM) {
    return {
      ok: false,
      reason: `Insufficient treasury to dispatch courier & billeting silver for ${spec.name} (${costSM} SM required, ${Math.round(treasurySM)} SM available).`
    };
  }

  if (costSM > 0 && state?.economy) {
    applyTreasuryDelta(state.economy, -costSM);
  }

  const immediate = spec.etaDays <= 0;
  const record = {
    id: spec.id,
    name: spec.name,
    polityId: spec.polityId,
    troops: spec.troops,
    status: immediate ? 'present' : 'en_route',
    summonedDay: currentDay,
    etaRemainingDays: immediate ? 0 : spec.etaDays,
    arrivedDay: immediate ? currentDay : null,
    costSM
  };
  wc.summonedCommanders[spec.id] = record;
  wc.directiveHistory.push({
    type: 'summon_commander',
    id: spec.id,
    label: spec.name,
    day: currentDay,
    status: record.status,
    costSM
  });
  if (wc.directiveHistory.length > 60) wc.directiveHistory.shift();

  if (state?.livingRealm) {
    appendCausalEvent(state, options.graph || null, {
      type: 'WAR_COUNCIL_SUMMONS',
      primaryEntityId: spec.id,
      title: `Summoned ${spec.name} to Blackthorne War Council`,
      summary: immediate
        ? `${spec.name} (${spec.troops} troops) reported immediately to the Blackthorne War Council.`
        : `Sealed War Council summons dispatched to ${spec.name} (${spec.troops} troops, ${spec.etaDays}-day ride from ${spec.seatName}).`,
      originNodeId: spec.seatId || 'blackthorne_keep',
      affectedDomains: ['politics', 'logistics'],
      affectedEntities: ['garamov_domain', spec.polityId, spec.id],
      stateMutations: [`livingRealm.warCouncil.summonedCommanders.${spec.id}.status=${record.status}`],
      cooldownKey: `wc_summon_${spec.id}_d${currentDay}`
    });
  }

  return {
    ok: true,
    commander: spec,
    record,
    message: immediate
      ? `${spec.name} (${spec.troops} troops) took his seat at the Blackthorne War Council.`
      : `Sealed summons dispatched to ${spec.name} (${spec.troops} troops; ETA ${spec.etaDays} day${spec.etaDays === 1 ? '' : 's'}).`
  };
}

export function issueMilitaryDirective(state, directiveId, options = {}) {
  const wc = ensureWarCouncilState(state);
  const spec = STRATEGIC_MILITARY_DIRECTIVES.find(d => d.id === directiveId);
  if (!spec) {
    return { ok: false, reason: `Unknown strategic military directive: ${directiveId || 'none'}.` };
  }
  const currentDay = Number(state?.meta?.totalDaysElapsed || 0) + 1;
  const existing = wc.activeDirectives[spec.id];
  if (existing && existing.active !== false && Number(existing.remainingDays || 0) > 0) {
    return {
      ok: false,
      reason: `Directive "${spec.name}" is already active (${existing.remainingDays} day(s) remaining).`
    };
  }
  const costSM = Math.max(0, Number(spec.costSM || 0));
  const treasurySM = Number(state?.economy?.treasurySM ?? 0);
  if (costSM > 0 && treasurySM < costSM) {
    return {
      ok: false,
      reason: `Insufficient treasury to execute "${spec.name}" (${costSM} SM required, ${Math.round(treasurySM)} SM available).`
    };
  }

  if (costSM > 0 && state?.economy) {
    applyTreasuryDelta(state.economy, -costSM);
  }

  if (spec.id === 'grain_convoy_escort' && state?.economy) {
    const cap = Number(state.economy.grainCapacityT || state.economy.grainCapT || 2600);
    state.economy.grainStoresT = Math.min(cap, Number(state.economy.grainStoresT || 0) + 45);
  } else if (spec.id === 'black_banner_drill' && state?.logistics?.blackBanner) {
    state.logistics.blackBanner.morale = Math.min(100, Number(state.logistics.blackBanner.morale || 78) + 5);
  }

  const record = {
    id: spec.id,
    name: spec.name,
    category: spec.category,
    active: true,
    issuedDay: currentDay,
    durationDays: spec.durationDays,
    remainingDays: spec.durationDays,
    costSM,
    effectLabel: spec.effectLabel
  };
  wc.activeDirectives[spec.id] = record;
  wc.directiveHistory.push({
    type: 'military_directive',
    id: spec.id,
    label: spec.name,
    day: currentDay,
    status: 'active',
    costSM
  });
  if (wc.directiveHistory.length > 60) wc.directiveHistory.shift();

  if (state?.livingRealm) {
    appendCausalEvent(state, options.graph || null, {
      type: 'STRATEGIC_MILITARY_DIRECTIVE',
      primaryEntityId: spec.id,
      title: `Strategic Directive: ${spec.name}`,
      summary: `${spec.summary} (${spec.effectLabel}).`,
      originNodeId: 'blackthorne_keep',
      affectedDomains: ['logistics', 'politics'],
      affectedEntities: ['garamov_domain', spec.id],
      stateMutations: [`livingRealm.warCouncil.activeDirectives.${spec.id}.active=true`],
      cooldownKey: `wc_directive_${spec.id}_d${currentDay}`
    });
  }

  return {
    ok: true,
    directive: spec,
    record,
    message: `Issued Strategic Directive: ${spec.name} (${spec.durationDays} days · -${costSM} SM).`
  };
}

export function tickWarCouncilDaily(state) {
  const wc = ensureWarCouncilState(state);
  const currentDay = Number(state?.meta?.totalDaysElapsed || 0) + 1;
  const events = [];

  for (const [id, rec] of Object.entries(wc.summonedCommanders)) {
    if (!rec || rec.status !== 'en_route') continue;
    rec.etaRemainingDays = Math.max(0, Number(rec.etaRemainingDays || 0) - 1);
    if (rec.etaRemainingDays <= 0) {
      rec.status = 'present';
      rec.arrivedDay = currentDay;
      events.push({
        type: 'commander_arrived',
        id,
        text: `${rec.name} (${rec.troops} troops) arrived at Blackthorne Keep and entered the War Council.`
      });
    }
  }

  for (const [id, rec] of Object.entries(wc.activeDirectives)) {
    if (!rec || rec.active === false) continue;
    rec.remainingDays = Math.max(0, Number(rec.remainingDays || 0) - 1);
    if (rec.remainingDays <= 0) {
      rec.active = false;
      events.push({
        type: 'directive_expired',
        id,
        text: `Strategic military directive "${rec.name}" completed its ${rec.durationDays}-day operational term.`
      });
    }
  }

  return events;
}

