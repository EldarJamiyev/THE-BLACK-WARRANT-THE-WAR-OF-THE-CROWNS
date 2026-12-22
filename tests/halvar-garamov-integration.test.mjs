import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import {
  HALVAR_GARAMOV_CHARACTER,
  HALVAR_GARAMOV_PORTRAIT,
  HALVAR_GARAMOV_PRIME_PROFILE,
  HALVAR_GARAMOV_ID,
  HALVAR_GARAMOV_OPERATIONAL_LEDGER,
  HALVAR_CANON_INVARIANTS,
  HALVAR_DAY_ONE_RELATIONSHIP
} from '../game/halvar-garamov-canon.js';
import {
  getAuthoritativeCharacter,
  getCharacterCapabilities,
  SUPPLEMENTAL_COGNITIVE_NPCS
} from '../game/npc-dossiers.js';
import { ART_ASSETS, CANON_CHARACTERS, formatArtUrl, getCharacterPortraitMarkup, getPortraitTier } from '../game/canon-data.js';
import { CHARACTER_LINEAGE_MAP, POLITICAL_ARCHIVE_CARDS } from '../game/political-registry.js';
import { getDirectedRelationship } from '../game/living-realm.js';
import { selectSettlementPresence } from '../game/selectors/world-intelligence.js';
import { getCharacterLiteraryProfile } from '../game/character-literary-canon.js';
import { getExpandedCharacterJourney } from '../game/character-journey-weave.js';
import { buildFamilyTreeModel } from '../game/family-tree.js';
import {
  CAMPAIGN_EVENT_TEMPLATES,
  evaluateCampaignEventCandidates,
  tickCampaignWorldEvents,
  recordCampaignDilemmaResolution
} from '../game/campaign-event-engine.js';

test('Halvar is a searchable supplemental NPC without changing fixed canonical character counts', () => {
  assert.equal(HALVAR_GARAMOV_ID, 'halvar_garamov');
  assert.equal(getAuthoritativeCharacter(HALVAR_GARAMOV_ID).name, 'Halvar Garamov');
  assert.ok(SUPPLEMENTAL_COGNITIVE_NPCS.some(character => character.id === HALVAR_GARAMOV_ID));
  const capabilities = getCharacterCapabilities(HALVAR_GARAMOV_ID);
  assert.equal(capabilities.registryTier, 'supplemental_external');
  assert.equal(capabilities.hasCognitiveProfile, true);
  assert.equal(capabilities.hasPersistentMemory, true);
  assert.equal(capabilities.canFullParley, true);
  assert.equal(capabilities.canAutonomousDecide, false);
  assert.equal(CANON_CHARACTERS.some(character => character.id === HALVAR_GARAMOV_ID), false);
  const sim = new GameSimulation({ seed: 20261226 });
  const halvarFamilyTreeNode = buildFamilyTreeModel(sim.state).lineages.garamov.nodes.find(node => node.id === HALVAR_GARAMOV_ID);
  assert.equal(halvarFamilyTreeNode?.art, HALVAR_GARAMOV_PORTRAIT, 'family-tree portrait must use Halvar’s one canonical PNG');
  const brain = new CognitiveNPCBrain(sim.state);
  assert.equal(brain.getCharacter(HALVAR_GARAMOV_ID).name, 'Halvar Garamov');
  assert.match(brain.getCharacter(HALVAR_GARAMOV_ID).voice, /clipped northern phrasing/i);
  const memory = brain.getRecord(HALVAR_GARAMOV_ID);
  assert.equal(memory.trust, 64);
  assert.equal(memory.standing, 15);
  assert.equal(memory.deterrence, 95);
  assert.equal(memory.respect, 92);
  assert.equal(memory.loyalty, 78);
  assert.equal(memory.affection, 74);
  assert.equal(memory.resentment, 58);
  assert.equal(HALVAR_GARAMOV_CHARACTER.ageAtCampaignStart, 54);
  assert.equal(HALVAR_GARAMOV_CHARACTER.personality.cruelty, 88);
  assert.equal(HALVAR_GARAMOV_CHARACTER.attributes.fieldcraft, 94);
  assert.equal(HALVAR_GARAMOV_CHARACTER.attributes.tacticalAmbush, 90);
  assert.equal(HALVAR_GARAMOV_PRIME_PROFILE.ageRange.minimum, 33);
  assert.equal(HALVAR_GARAMOV_PRIME_PROFILE.ageRange.maximum, 37);
  assert.equal(HALVAR_GARAMOV_PRIME_PROFILE.service, 'Decorated Frost-Vanguard Scout-Captain serving under Lord Marshal Roderan Garamov');
  assert.deepEqual(HALVAR_GARAMOV_PRIME_PROFILE.combatAttributes, {
    combatMastery: 89, strength: 88, speed: 86, endurance: 92, fieldcraft: 90, tacticalAmbush: 84
  });
  assert.deepEqual(HALVAR_GARAMOV_PRIME_PROFILE.moralAttributes, {
    honour: 84, mercy: 72, cynicism: 28, cruelty: 15
  });
  assert.equal(HALVAR_GARAMOV_CHARACTER.attributes.strength, 80);
  assert.equal(HALVAR_GARAMOV_CHARACTER.attributes.speed, 76);
  assert.equal(HALVAR_GARAMOV_CHARACTER.attributes.endurance, 78);
  assert.match(HALVAR_GARAMOV_CHARACTER.physicalDescription, /right brow/i);
  assert.match(HALVAR_GARAMOV_CHARACTER.physicalDescription, /lance graze across the ribs/i);
  assert.match(HALVAR_GARAMOV_CHARACTER.combatDoctrine, /takes no prisoners/i);
  assert.equal(HALVAR_GARAMOV_CHARACTER.prisonerPolicy.startsWith('No prisoners'), true);
  assert.equal(HALVAR_GARAMOV_CHARACTER.portraitStatus, 'assigned_source_asset');
  assert.equal(HALVAR_GARAMOV_PORTRAIT, 'assets/art/characters/Halvar Garamov, The Ash-Reaver, Paternal Uncle of Eldar Garamov, Former Frost-Vanguard Scout-Captain, and Outlaw Commander of The Unpardoned..png');
  assert.equal(HALVAR_GARAMOV_CHARACTER.art, HALVAR_GARAMOV_PORTRAIT);
  assert.equal(ART_ASSETS.characters.halvarGaramov, HALVAR_GARAMOV_PORTRAIT);
  assert.equal(getPortraitTier(HALVAR_GARAMOV_CHARACTER), 1);
  const halvarPortraitMarkup = getCharacterPortraitMarkup(HALVAR_GARAMOV_CHARACTER, 'portrait-thumb');
  assert.ok(halvarPortraitMarkup.includes(`src="${formatArtUrl(HALVAR_GARAMOV_PORTRAIT)}"`));
  assert.ok(halvarPortraitMarkup.includes(`data-full-art="${formatArtUrl(HALVAR_GARAMOV_PORTRAIT)}"`));
  assert.equal(halvarPortraitMarkup.includes('thumbs-extended'), false, 'all portrait sizes use the same original Halvar PNG');
  assert.equal(HALVAR_GARAMOV_OPERATIONAL_LEDGER.length, 12);
  assert.equal(HALVAR_CANON_INVARIANTS.distinctHistoricalMembers, 24);
  assert.equal(HALVAR_CANON_INVARIANTS.dayOnePartyStrength, 15);
  const literary = getCharacterLiteraryProfile(HALVAR_GARAMOV_ID);
  assert.ok(literary);
  assert.ok(literary.dialogueRules.some(rule => /sober|northern|wind/i.test(rule)));
  assert.ok(literary.canonBoundaries.some(rule => /Rovan III/i.test(rule)));
  assert.ok(literary.canonBoundaries.some(rule => /Bitterglass Custody Warden/i.test(rule)));
  const journey = getExpandedCharacterJourney(HALVAR_GARAMOV_ID);
  assert.equal(journey.document, 'manuscript/character-development/expanded-journeys/38-halvar-the-ash-reaver.md');
  assert.equal(journey.foundationDocument, 'docs/HALVAR_GARAMOV_ASH_REAVER_CANON.md');
  assert.ok(journey.runtimeGuidance.includes('evidence-bounded'));
});

test('Halvar is linked to the correct Garamov family members without a succession claim', () => {
  const halvar = CHARACTER_LINEAGE_MAP.halvar_garamov;
  assert.deepEqual(halvar.parents, ['vane_garamov']);
  assert.deepEqual(halvar.siblings, ['roderan_garamov']);
  assert.deepEqual(halvar.niecesNephews, ['serella_garamov', 'eldar_garamov', 'togrul_garamov']);
  assert.equal(halvar.lineageStatus, 'confirmed_canon');
  assert.equal(halvar.politicalStatus, 'independent_external_outlaw_no_succession_claim');
  assert.ok(CHARACTER_LINEAGE_MAP.eldar_garamov.auntsUncles.includes('halvar_garamov'));
  assert.ok(CHARACTER_LINEAGE_MAP.serella_garamov.auntsUncles.includes('halvar_garamov'));
  assert.ok(CHARACTER_LINEAGE_MAP.togrul_garamov.auntsUncles.includes('halvar_garamov'));
  assert.ok(POLITICAL_ARCHIVE_CARDS.some(card => card.id === 'pol_halvar_garamov'));
  const sim = new GameSimulation({ seed: 20261225 });
  const edge = getDirectedRelationship(sim.state, 'halvar_garamov', 'eldar_garamov');
  assert.equal(edge.trust, 64);
  assert.equal(edge.loyalty, 78);
  assert.equal(edge.affection, 74);
  assert.equal(edge.respect, 92);
  assert.equal(edge.fear, 18);
  assert.equal(edge.rivalry, 58);
  assert.deepEqual(HALVAR_DAY_ONE_RELATIONSHIP, {
    targetId: 'eldar_garamov',
    direction: 'halvar_garamov_to_eldar_garamov',
    trust: 64, standing: 15, deterrence: 95, respect: 92,
    loyalty: 78, affection: 74, resentment: 58
  });
});

test('The Unpardoned exists as a fifteen-person external scout party and never receives Domain entry', () => {
  const sim = new GameSimulation({ seed: 20261223 });
  const party = sim.state.parties.find(item => item.id === 'halvar_unpardoned');
  assert.ok(party);
  assert.equal(party.name, 'The Unpardoned (Frost-Hounds)');
  assert.equal(party.polityId, 'garam');
  assert.equal(party.archetype, 'scout');
  assert.equal(party.strength, 15);
  assert.equal(party.hasDomainPermit, false);
  assert.equal(party.independent, true);
  assert.equal(party.excludedFromOfficialForceTotals, true);
  assert.equal(party.startNodeId, 'wolfhaven');
  assert.equal(party.targetNodeId, 'rimegard');
  assert.deepEqual(party.loopTargets, ['wolfhaven', 'rimegard']);
  assert.ok(party.route.every(nodeId => sim.graph.getNode(nodeId)?.polityId !== 'garamov_domain'));
  assert.equal(HALVAR_CANON_INVARIANTS.blackBannerDelta, 0);
  assert.equal(HALVAR_CANON_INVARIANTS.domainSecurityDelta, 0);
  assert.equal(HALVAR_CANON_INVARIANTS.keepRosterDelta, 0);
  assert.equal(HALVAR_CANON_INVARIANTS.newSettlementDelta, 0);
});

test('Halvar appears in exactly one live COURT & FIGURES PRESENT location with the Unpardoned', () => {
  const wolfhavenSim = new GameSimulation({ seed: 20261223 });
  const wolfhavenParty = wolfhavenSim.state.parties.find(item => item.id === 'halvar_unpardoned');
  assert.equal(wolfhavenParty.currentNodeId, 'wolfhaven');
  const wolfhavenPresence = selectSettlementPresence(wolfhavenSim, 'wolfhaven');
  const wolfhavenHalvar = wolfhavenPresence.present.find(person => person.id === HALVAR_GARAMOV_ID);
  assert.ok(wolfhavenHalvar, 'Halvar should be visible at his live Campaign Day 1 waypoint');
  assert.equal(wolfhavenHalvar.art, HALVAR_GARAMOV_PORTRAIT);
  assert.match(wolfhavenHalvar.currentActivity, /Unpardoned/);
  const wolfhavenCard = wolfhavenPresence.courtSections
    .flatMap(section => section.subgroups.flatMap(group => group.people))
    .find(person => person.id === HALVAR_GARAMOV_ID);
  assert.equal(wolfhavenCard?.courtSectionId, 'visiting-supplemental');
  assert.equal(wolfhavenCard?.courtSubsectionId, 'independent-external-figures');
  assert.equal(selectSettlementPresence(wolfhavenSim, 'rimegard').present.some(person => person.id === HALVAR_GARAMOV_ID), false);
  assert.equal(selectSettlementPresence(wolfhavenSim, 'blackthorne_keep').present.some(person => person.id === HALVAR_GARAMOV_ID), false);

  const rimegardSim = new GameSimulation({ seed: 20261224 });
  const rimegardParty = rimegardSim.state.parties.find(item => item.id === 'halvar_unpardoned');
  rimegardParty.currentNodeId = 'rimegard';
  rimegardParty.locationId = 'rimegard';
  rimegardParty.edgeProgressKm = 0;
  const rimegardPresence = selectSettlementPresence(rimegardSim, 'rimegard');
  assert.ok(rimegardPresence.present.some(person => person.id === HALVAR_GARAMOV_ID),
    'Halvar should move to the location gallery when his party reaches Rimegard');
  assert.equal(selectSettlementPresence(rimegardSim, 'wolfhaven').present.some(person => person.id === HALVAR_GARAMOV_ID), false);
});

test('Halvar campaign events unlock in sequence, require the external party and persist one-shot choices', () => {
  const sim = new GameSimulation({ seed: 20261223 });
  const state = sim.state;
  state.meta.totalDaysElapsed = 2;
  const noPartySim = new GameSimulation({ seed: 20261224 });
  noPartySim.state.meta.totalDaysElapsed = 2;
  noPartySim.state.parties = noPartySim.state.parties.filter(item => item.id !== 'halvar_unpardoned');
  const resolve = (key, day, choiceIndex = 0) => {
    state.meta.totalDaysElapsed = day - 1;
    const candidate = evaluateCampaignEventCandidates(state).find(item => item.template.key === key);
    assert.ok(candidate, key + ' should be eligible on campaign day ' + day);
    const built = candidate.template.build(state, candidate.facts);
    const event = {
      id: 'test_' + key,
      campaignEngine: true,
      recurrenceKey: key,
      conditionFingerprint: candidate.fingerprint,
      choices: built.choices
    };
    assert.ok(recordCampaignDilemmaResolution(state, event, built.choices[choiceIndex].id, day));
    assert.equal(state.politics.storyFlags['second_founding:' + key], true);
  };

  assert.equal(CAMPAIGN_EVENT_TEMPLATES.find(item => item.key === 'halvar_outer_signal').oneShot, true);
  assert.ok(evaluateCampaignEventCandidates(state).some(item => item.template.key === 'halvar_outer_signal'));
  assert.equal(evaluateCampaignEventCandidates(noPartySim.state).some(item => item.template.key === 'halvar_outer_signal'), false);
  const ambientIncidentSim = new GameSimulation({ seed: 20261227 });
  ambientIncidentSim.state.meta.totalDaysElapsed = 2;
  assert.doesNotThrow(() => tickCampaignWorldEvents(ambientIncidentSim.state), 'build()-based Halvar story templates must not enter the ambient text() incident pipeline');

  resolve('halvar_outer_signal', 3);
  resolve('halvar_ashened_hearth', 4, 1);
  resolve('halvar_outer_hall_parley', 6, 1);
  assert.equal(evaluateCampaignEventCandidates(state).some(item => item.template.key.startsWith('halvar_')), false);
});
