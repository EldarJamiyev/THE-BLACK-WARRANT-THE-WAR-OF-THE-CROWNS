/**
 * Module 5.2 & Stage 4: Literary Legal-Political CRPG Stage (Suzerain / Pentiment Style)
 * 3-Column Dialogue Engine:
 *   - 5 Roleplay Stances: Sovereign Law, Black Warrant, Honour Without Vanity, Archive & Evidence, Private Candor
 *   - Live Companion Interjections (Aliya, Cedric, Serella, Cassian)
 *   - Interactive Evidence & 10-Story-Card Table to confront NPCs mid-parley
 *   - Strict Anti-Loop Topic Registry: once a topic or evidence confrontation is resolved, it never repeats verbatim
 */

import { polishNeutralDiscussion } from './dialogue-style.js';
import { assessDialogueQuality } from './dialogue-quality.js';
import { getAdultDialogueEligibility } from './dynasty-romance.js';
import { validateSceneNarration } from './dialogue-scene-validation.js';
import { prepareDialogueSpace, projectDialogueSpace, parseSceneAction, applySceneAction, applyAcceptedInvitation, saveDialogueSpace } from './dialogue-space.js';
import { isConversationRecallRequest, hasPriorConversationTopic, requestedDialogueRoom, isBlockedIntimacyRequest, validateDialogueContinuity, isIntimacyRequest, resolveDialogueBoundary, scopedDialogueBoundary, dialogueIntimacyScope } from './dialogue-runtime.js';
import { STORY_CARDS, CANON_SETTLEMENTS, resolveLocationId } from './canon-data.js';
import { CognitiveNPCBrain, evaluateDiplomaticThresholds } from './npc-brain.js';
import { buildCognitivePromptPacket, synthesizeOfflineDialogue, generateCognitiveResponse } from './gemini-bridge.js';
import { storyCardBridge } from './story-card-bridge.js';
import { evaluateProposedAIActions, confirmProposedAIAction, resolveActorAuthority } from './ai-action-validator.js';
import { compute30DayForecast, previewGrainImportOrder } from './economy.js';
import { confrontCassian, evaluateCassianEvidence, evaluateVeyraGrainDistress } from './living-realm.js';
import { generateCouncilCrossRebuttals } from './war-council-engine.js';
import {
  VANE_GARAMOV_CHARACTER,
  PERSISTENT_PRINCIPAL_IDS,
  ensurePersistentNpcMemories,
  generateVaneGroundedResponse,
  evaluateVaneEpistemicAccess,
  recordPrincipalMemory,
  recordCommitment
} from './persistent-npc-memory.js';

export const ROLEPLAY_STANCES = [
  { id: 'sovereign_law', label: 'Sovereign Law', desc: 'Cite the Garamov Compact, written charters, and formal jurisdiction.' },
  { id: 'black_warrant', label: 'Black Warrant', desc: 'Speak with cold military deterrence backed by the 1,000 sworn Banner.' },
  { id: 'honour_without_vanity', label: 'Honour Without Vanity', desc: 'Ground the parley in duty, restraint, and verifiable deeds.' },
  { id: 'archive_evidence', label: 'Archive & Evidence', desc: 'Demand corroboration, sealed ledgers, and authenticated records.' },
  { id: 'private_candor', label: 'Private Candor', desc: 'Set aside court protocol to test personal motive and trust.' }
];

export const OPENING_PROSE = {
  aliya_jamiyeva: {
    scene: 'The High Ledger Room above Blackthorne Ward smells of cedar ink and hearth peat. Grand Duchess Aliya sets aside the Goldmere grain weighbills as you step from the snow-dusted parapet.',
    speech: '"Our granaries hold nineteen hundred tonnes, Eldar—enough for sixteen weeks at full ration, not a full northern winter. Before you answer any seal from Valedorn, tell me how we keep Frostgate Exchange Yard moving."'
  },
  cedric_ravenshield: {
    scene: 'At the Black Banner Bastion, Cedric Ravenshield lays five wax-coded company slates across the oak war-table. Outside, snow curls along the crenellations.',
    speech: '"Four hundred twenty sworn blades can ride in twenty-four hours, Eldar; six hundred fifty in seventy-two; the full eight hundred field billets in seven days. Tell me our doctrine before the southern couriers reach the Outer Hall."'
  },
  serella_garamov: {
    scene: 'Serella Garamov pauses beside the open Dynastic Register in the quiet records room; the Rose Garden lies beyond the inner arcade, and unverified southern dispatches remain separate from authenticated House instruments.',
    speech: '"Reports from Valedorn describe King Aldric III\'s failing health, but Blackthorne has no physical confirmation of his death. Our Compact copy is authenticated; we will not let expectation become a legal fact."'
  },
  cassian_garamov: {
    scene: 'Cassian leans near the narrow lancet window overlooking Blackthorne Ward, turning an uninked silver signet between gloved fingers.',
    speech: '"Four of seven Electors make a High Sovereign, cousin. Isolde holds Valedorn\'s walls, Edric holds the blood claim, and the Veiled Court already knows which Electors are hungry for silver or iron."'
  },
  rovan_iii: {
    scene: 'By Compact protocol, King Rovan III\'s royal seal-bearer stands beyond the frost-rimed stones of Frostgate Outer Hall—outside the Domain frontier—delivering the Direwolf King\'s direct dispatch.',
    speech: '"Eldar Garamov: Garam honours your Compact and your closed frontier. Yet winter is coming to Rimegard and the High Throne is empty. Will the Black Warrant stand beside the North, or seal the passes while Valedorn burns?"'
  },
  isolde_valemont: {
    scene: 'Queen Isolde Valemont\'s crimson Lion-waxed writ arrives via Valedorn Royal Courier, accompanied by her plenipotentiary waiting strictly at Frostgate Outer Hall.',
    speech: '"Grand Duke Eldar: Valedorn summons the Great Gathering of Crowns. Recognise continuity at the High Throne, lend the deterrent weight of the Black Banner, and House Garamov\'s mountain Compact shall be confirmed before all seven empires."'
  },
  elsbeth_goldmere: {
    scene: 'Countess Elsbeth\'s chief factor opens his sealed brass tally-box at the Frostgate Exchange Yard, displaying Goldmere\'s grain prices and Blackfen toll receipts.',
    speech: '"Goldmere feeds both Valedorn and the northern passes, Grand Duke. Protect the Blackfen Causeway from toll-raiders and guarantee fair winter payment, and Goldmere\'s granaries—and perhaps its Electoral voice—will remember House Garamov."'
  },
  veyra_sorn: {
    scene: 'Veyra Sorn stands beside two frozen grain carts outside Frostgate Gatehouse, slate tally-boards stacked beneath one wool-sleeved arm.',
    speech: '"My parish mills don\'t eat council proclamations, Grand Duke. Tell me how many real barley sacks clear Blackfen this week—and whether your wardens mean to audit the hoarders or break the families knocking at the storehouse door."'
  },
  severic_nhal: {
    scene: 'At Frostgate Outer Hall, Master Severic Nhal warms immaculate gloves over a charcoal brazier, his Valedorn silk cloak uncreased by three hundred miles of northern road.',
    speech: '"Every crown in Lion Square quotes honour while signing private promissory notes beneath the table, Grand Duke. I merely clear debts that houses already owe—and price silence accurately."'
  },
  roderic_vael: {
    scene: 'Duke Roderic Vael waits under strict Compact escort outside Frostgate Outer Hall, iron mail crisp beneath an unadorned slate surcoat.',
    speech: '"Save court flatteries for Lion Square clerks, Eldar Garamov. Tell me how many sworn pikes can hold your winter passes and where your flank stands when Valedorn cracks."'
  },
  vane_garamov: {
    scene: 'A peat fire burns low in the quiet upper study of Blackthorne Keep. Vane Garamov—Roderan\'s father and Eldar\'s paternal grandfather—sets aside an old watershed survey book without presumption of office.',
    speech: '"You carry the lawful seal of the Domain, Eldar, not I. Before we weigh any report or custom today, tell me plainly who witnessed it and what record stands behind it."'
  },
  mara_venn: {
    scene: 'At Redmill Market, Mara Venn has set a brass weight beside two separate delivery tallies. She leaves the disputed quantity uncircled until the scale has been checked.',
    speech: '"I have the declared weight and the receiving mark. They do not agree. Hear the measurements first; then decide what the discrepancy proves."'
  },
  rellan_quist: {
    scene: 'In a plain room off Blackfen’s working quay, Rellan Quist keeps a hooded lantern over a cargo ledger and leaves the door unlatched.',
    speech: '"Before we discuss a load, state its destination, restrictions and payment bond. I can arrange an introduction; I cannot promise a road I do not control."'
  },
  savin_merrow: {
    scene: 'At a rented table near Tiravel’s river quarter, Savin Merrow closes one notebook before opening another marked with the witness’s name.',
    speech: '"I can identify who gave the account and how I preserved it. Whether the account is true is a different question."'
  },
  deren_kaust: {
    scene: 'Near Thornwall Keep, Deren Kaust lays a dated muster sheet beside a draft contract. Berric Kest remains Grey Pennon’s commander; Deren has not been authorized to accept the offer.',
    speech: '"I can verify the roster and the terms. Berric Kest commands Grey Pennon and has the final say. I will not present an unverified muster as a force for hire."'
  }
};

export class RoleplayEngine {
  constructor(sim) {
    this.sim = sim;
    this.brain = new CognitiveNPCBrain(sim.state);
  }

  resetParleyMemory(charId) {
    const rec = this.brain.clearCharacterMemory(charId);
    this.sim.emit('stateChanged', this.sim.state);
    return rec;
  }

  openParley(charId) {
    const character = this.brain.getCharacter(charId);
    const record = this.brain.getRecord(charId);
    let intro = OPENING_PROSE[charId] || {
      scene: `${character.title} meets you under Compact protocol. ${character.openerAction || ''}`.trim(),
      speech: `${character.openerAction ? character.openerAction + ' ' : ''}"${character.openerLine || character.publicStance}"`
    };
    const cassianInq = this.sim.state.politics?.cassianInquiry;
    const regency = this.sim.state.dynasty?.regency;
    const veyraCrisis = this.sim.state.politics?.veyraGrainCrisis;
    if (charId === 'cassian_garamov' && cassianInq && (cassianInq.stage === 'confronted' || cassianInq.stage === 'judged')) {
      intro = {
        scene: 'The shutters of Blackthorne\'s upper scriptorium stand latched. Cassian sits without his silver signet ring, hands flat upon the slate edge.',
        speech: cassianInq.judgment?.disposition
          ? `"Your ${cassianInq.judgment.disposition.replace(/_/g, ' ')} stands on the roll, Eldar. I owed Severic Nhal 4,200 silver marks and gambled our quiet ink against winter—say plainly what ward duty remains to me."`
          : '"You brought Odran Voss\'s corroborated rolls instead of empty rumours. I won\'t waste your time lying about Nhal\'s debt notes now."'
      };
    } else if (charId === 'aliya_jamiyeva' && regency && ['active_divergence', 'awaiting_council_review', 'estranged_over_authority'].includes(regency.disagreementState)) {
      const eco = this.sim.state.economy || {};
      intro = {
        scene: 'Two tallow lamps burn late over the Regency Council table. Grand Duchess Aliya keeps her regency ring on her right hand beside the live silver and granary tallies.',
        speech: `"While you marched beyond the fourteen-day writ, treasury stood at ${Math.round(eco.treasurySM || 0).toLocaleString()} SM and grain at ${Math.round(eco.grainStoresT || 0).toLocaleString()} t. Disagree with my decrees in council if you will, Eldar—never pretend they were drafted out of spite or carelessness."`
      };
    } else if (charId === 'veyra_sorn' && veyraCrisis) {
      const dist = evaluateVeyraGrainDistress(this.sim.state);
      if (veyraCrisis.suppressiveActionsCount > 0 && !veyraCrisis.rootCauseAddressed) {
        intro = {
          scene: 'Veyra Sorn keeps the width of the table between herself and your Black Banner guards, ink-stained parish petitions clenched in both hands.',
          speech: `"You put iron cuffs on mill-hands while Domain stores sit at ${dist.grainStoresT.toLocaleString()} t and speculator bins stay bolted. Hunger does not obey curfews, Grand Duke."`
        };
      } else if (veyraCrisis.rootCauseAddressed) {
        intro = {
          scene: 'Veyra Sorn unfolds the stamped parish distribution tally beside a fresh sack-sample of Goldmere barley.',
          speech: `"Your inspectors broke the Blackfen hoarders and opened honest barley weights across ${dist.highScarcitySeats.length || 'the frost-line'} parishes. People remember who actually filled their bins when snow sealed the pass."`
        };
      }
    }

    const interjection = this.getCompanionInterjection(charId, character);
    const extendedCards = storyCardBridge.getCardsForEntity(character.name, 4);
    const directedRelation = this.brain.getDirectedState(charId, 'eldar_garamov');
    const agentProfile = this.sim.state.livingRealm?.npcAgents?.[charId] || null;
    const characterLife = this.sim.state.livingRealm?.characterLives?.[charId] || null;
    const epistemicView = this.brain.getEpistemicBoundary(charId);
    const salientMemories = this.brain.getTopSalientMemories(charId, 5);
    return {
      character,
      record,
      directedRelation,
      agentProfile,
      characterLife,
      epistemicView,
      salientMemories,
      scene: intro.scene,
      speech: intro.speech,
      interjection,
      stances: ROLEPLAY_STANCES,
      availableTopics: this.getAvailableTopics(charId),
      evidenceCards: STORY_CARDS,
      extendedCards
    };
  }

  getCompanionInterjection(charId, characterObj = null) {
    const ch = characterObj || this.brain.getCharacter(charId);
    const custom = {
      aliya_jamiyeva: { advisorId: 'garran_holt', speaker: 'Steward Garran Holt', note: 'Yearly receipts stand at 137,000 SM against 132,000 SM spending—our 5,000 SM surplus leaves zero room for unbudgeted vanity.' },
      rovan_iii: { advisorId: 'serella_garamov', speaker: 'Serella Garamov', note: 'Remind his envoy gently: geographic inclusion within Garam never makes House Garamov a vassal fief.' },
      isolde_valemont: { advisorId: 'cedric_ravenshield', speaker: 'Cedric Ravenshield', note: 'Her writ assumes you will ride south immediately. Never move the Banner before verifying who holds Blackfen Bridge.' },
      cassian_garamov: { advisorId: 'aliya_jamiyeva', speaker: 'Grand Duchess Aliya', note: 'Listen to Cassian\'s intelligence, Eldar, but corroborate every Veiled Court whisper before acting.' },
      edric_aldricson: { advisorId: 'serella_garamov', speaker: 'Serella Garamov', note: 'Prince Edric carries Aldric III\'s legitimate name—yet ask cleanly whether his western captains obey him or Cedric Ashbourne.' },
      roderic_vael: { advisorId: 'cedric_ravenshield', speaker: 'Cedric Ravenshield', note: 'Roderic respects only pike ratios and closed flanks. Never speak vague threats where steel can back them up.' },
      maerwynn_solmere: { advisorId: 'ysabet_marlowe', speaker: 'Lady Ysabet Marlowe', note: 'Her elder Solmere charter predates two royal seals—let Blackthorne\'s archive clerk weigh every wax stamp.' },
      veyra_sorn: { advisorId: 'lucien_veyne', speaker: 'Master Lucien Veyne', note: 'Every sack of spoiled wheat north of Blackfen puts twenty more angry villagers behind the Ashen Voice.' },
      elsbeth_goldmere: { advisorId: 'aliya_jamiyeva', speaker: 'Grand Duchess Aliya', note: 'Elsbeth watches two numbers above all crowns: Blackfen axle-flow and whether Goldmere contracts clear in silver on time.' },
      severic_nhal: { advisorId: 'odran_voss', speaker: 'Master Odran Voss', note: 'Severic Nhal never guesses in public—he only speaks where debt notes or intercepted couriers give him leverage. Guard every unverified word.' },
      vhalzareth: { advisorId: 'odran_voss', speaker: 'Master Odran Voss', note: 'Speak carefully: Vhalzareth exploits divided southern kings far faster than border patrols.' },
      pale_marshal: { advisorId: 'cedric_ravenshield', speaker: 'Cedric Ravenshield', note: 'Note every route name he lets slip—his strength lies in ambush logistics, never open fair ground.' },
      darius_varkhan: { advisorId: 'lucien_veyne', speaker: 'Master Lucien Veyne', note: 'Remember: Aurevannis builds roads and tax bureaus, completely separate from Vhalzareth\'s eastern wastes.' }
    };

    // Unlisted conversations have no curated adviser message.
    if (!custom[charId]) return null;
    const base = custom[charId];

    const eldarLoc = resolveLocationId(this.sim?.state?.logistics?.playerParty?.locationId || 'blackthorne_keep');
    const advisorChar = this.brain.getCharacter(base.advisorId);
    const advisorLoc = resolveLocationId(advisorChar?.locationId || 'blackthorne_keep');
    const coLocated = Boolean(advisorLoc === eldarLoc || (base.advisorId === 'cedric_ravenshield' && (this.sim?.state?.logistics?.blackBanner?.mobilizedStrength || 200) > 200));
    const deliveryMode = coLocated ? 'in_person' : 'courier_dispatch';
    const seatName = CANON_SETTLEMENTS.find(s => s.id === advisorLoc)?.name?.split('—')[0]?.trim() || 'Blackthorne Keep';
    const note = coLocated
      ? base.note
      : `[Sealed Courier Dispatch from ${seatName}] ${base.note}`;

    return {
      speaker: base.speaker,
      advisorId: base.advisorId,
      coLocated,
      deliveryMode,
      note
    };
  }

  getAvailableTopics(charId) {
    const allTopics = [
      { id: 'topic_compact', label: 'Affirm the Garamov Compact & Closed Frontier', stance: 'sovereign_law' },
      { id: 'topic_banner_deterrence', label: 'Invoke the Black Banner Readiness Posture', stance: 'black_warrant' },
      { id: 'topic_winter_grain', label: 'Negotiate Winter Grain & Road Logistics', stance: 'honour_without_vanity' },
      { id: 'topic_electors', label: 'Sound Out the Seven Electors & Valedorn Claims', stance: 'archive_evidence' },
      { id: 'topic_candor', label: 'Speak Privately Beyond Court Protocol', stance: 'private_candor' }
    ];
    return allTopics.filter(t => !this.brain.isTopicResolved(charId, t.id));
  }

  /**
   * Resolve a dialogue choice under one of the 5 Roleplay Stances.
   * Marks the topic resolved in the Anti-Loop Registry so it can never repeat!
   */
  resolveStanceChoice(charId, topicId, stanceId) {
    const character = this.brain.getCharacter(charId);
    const p = character.personality || {};
    const regaliaBonus = this.sim.state.logistics.equipment.activeOutfit === 'court_regalia' ? 4 : 0;

    let dTrust = 0;
    let dStanding = 0;
    let dDeterrence = 0;
    let reply = '';
    let moralityDelta = {};

    const firstVocab = String(character.vocabulary || 'Compact, ledger, oath').split(',')[0].trim();
    const secondVocab = (String(character.vocabulary || 'Compact, winter, seal').split(',')[1] || 'winter').trim();

    if (stanceId === 'sovereign_law') {
      dStanding = 8 + regaliaBonus;
      dTrust = p.compactLoyalty > 70 ? 6 : 2;
      moralityDelta = { legality: 5, honour: 2 };
      reply = `${character.openerAction || `*studies your wax seal in silent appraisal*`} "${firstVocab} binds both houses more reliably than court whispers, Grand Duke—though mind ${character.fears || `how winter tests every promise around ${secondVocab}`}."`;
    } else if (stanceId === 'black_warrant') {
      dDeterrence = 12;
      dTrust = p.paranoia > 60 ? -4 : 1;
      dStanding = 3;
      moralityDelta = { dread: 6 };
      reply = `*The air turns flint-cold as ${character.name} weighs the Black Banner muster count.* "Nobody south of Night's Crown mistakes your armed columns for bluffing—yet remember my line before forcing ${firstVocab}: ${character.redLines || 'iron cuts both hands if pushed too hard'}."`;
    } else if (stanceId === 'honour_without_vanity') {
      dTrust = 9;
      dStanding = 5 + regaliaBonus;
      moralityDelta = { honour: 6, mercy: 2 };
      reply = `*${character.name}'s shoulders drop an inch, welcoming plain honesty over court parade.* "Spoken with restraint rare in this crisis. Guard ${firstVocab} and ${secondVocab} cleanly, and you earn steady deeds rather than hollow praise."`;
    } else if (stanceId === 'archive_evidence') {
      dStanding = 7 + regaliaBonus;
      dTrust = 5;
      moralityDelta = { legality: 4 };
      reply = `*${character.name} draws the ledger folio closer under the lamp, checking ink and date.* "Let verified rolls over ${firstVocab} settle this cleanly—${character.rivalries ? `${character.rivalries.split(',')[0].trim()} relies too much on gossip` : 'verified charters outlast loud rumours'}."`;
    } else {
      // private_candor — gate private hiddenThought disclosure on established trust / confidential concession
      const candorStatus = this.brain.getDiplomaticThresholdStatus(charId);
      dTrust = p.cynicism > 75 ? 4 : 10;
      moralityDelta = { mercy: 3 };
      if (candorStatus?.confidentialConcessionUnlocked || character.polityId === 'garamov_domain') {
        reply = `*Lowering their voice far below any scribe's earshot, ${character.name} drops courtly guard:* "${character.hiddenThought || character.publicStance}"`;
        this.brain.getRecord(charId).innerThoughtRevealed = true;
      } else {
        reply = `*${character.name} studies the lamp-flame in measured silence before answering beyond formal protocol:* "${character.publicStance || 'Candour is earned in deeds, Grand Duke, not requested in a single audience.'}"`;
      }
    }

    const resolvedKeys = this.sim.state.resolvedTopics?.[charId] || [];
    const presentedEvidenceCards = resolvedKeys
      .filter(k => String(k).startsWith('evidence_card_'))
      .map(k => STORY_CARDS.find(c => c.id === Number(String(k).replace('evidence_card_', ''))))
      .filter(Boolean);
    const evidenceCount = presentedEvidenceCards.length;
    const thresholdStatus = this.brain.getDiplomaticThresholdStatus(charId);

    if (stanceId === 'archive_evidence' && evidenceCount > 0) {
      dStanding += Math.min(4, evidenceCount * 2);
      dTrust += 1;
    }
    if (thresholdStatus.confidentialConcessionUnlocked && (stanceId === 'private_candor' || stanceId === 'honour_without_vanity' || stanceId === 'archive_evidence')) {
      dTrust += 2;
      dStanding += 2;
    } else if (thresholdStatus.stalledByResentment) {
      dTrust = Math.min(dTrust, 1);
      dStanding = Math.min(dStanding, 2);
      reply = `${reply} *Yet bitter resentment hardens ${character.name}'s jaw—no smooth wording buys concessions while old grievances burn.*`;
    } else if (thresholdStatus.reluctantDeterrenceCompliance && stanceId === 'black_warrant') {
      dDeterrence += 2;
      reply = `${reply} *They yield carefully before the Black Banner's armed weight—compliance under pressure, not willing accord.*`;
    }

    // Apply morality & skill XP
    const m = this.sim.state.morality;
    m.honour = Math.max(-100, Math.min(100, m.honour + (moralityDelta.honour || 0)));
    m.legality = Math.max(-100, Math.min(100, m.legality + (moralityDelta.legality || 0)));
    m.dread = Math.max(-100, Math.min(100, m.dread + (moralityDelta.dread || 0)));
    m.mercy = Math.max(-100, Math.min(100, m.mercy + (moralityDelta.mercy || 0)));
    this.sim.awardSkillXp('diplomacy', 10);

    // Parley warms personal rapport & political sympathy (capped at 68); formal Elector endorsement requires explicit embassy (COURT_ELECTOR) or constitutional compact
    const elector = this.sim.state.politics.electors.find(e => e.characterId === charId);
    if (elector && (dTrust + dStanding) > 0 && !thresholdStatus.stalledByResentment) {
      const cap = elector.leaning === 'eldar_garamov' ? 100 : 68;
      const gain = Math.min(4, Math.max(1, Math.round((dTrust + dStanding) * 0.25)));
      elector.eldarSupport = Math.min(cap, Math.max(elector.eldarSupport, elector.eldarSupport + gain));
    }

    const updated = this.brain.adjustRelations(charId, { trust: dTrust, standing: dStanding, deterrence: dDeterrence }, `Parley (${stanceId})`);
    this.brain.markTopicResolved(charId, topicId, `Resolved "${topicId.replace('topic_', '')}" via ${stanceId.replace(/_/g, ' ')}.`);
    const topicLabelText = topicId.replace('topic_', '').replace(/_/g, ' ');
    const rankedMemories = this.brain.getRelevantMemories(charId, topicLabelText, 5);
    const packet = buildCognitivePromptPacket({
      character,
      record: updated,
      simState: this.sim.state,
      graph: this.sim.graph,
      stanceId,
      topicLabel: topicLabelText,
      attachedEvidence: presentedEvidenceCards,
      rankedMemories,
      baselineReply: reply
    });
    const bridgeOut = synthesizeOfflineDialogue(packet);
    const enrichedReply = bridgeOut?.reply_text || reply;
    const postThresholdStatus = evaluateDiplomaticThresholds(updated, this.brain.getDirectedState(charId, 'eldar_garamov') || {});
    this.sim.logChronicle('Parley', `Spoke with ${character.name} (${stanceId.replace(/_/g, ' ')}): Trust ${updated.trust}, Standing ${updated.standing}.`);
    this.sim.emit('stateChanged', this.sim.state);

    return {
      reply: enrichedReply,
      mode: bridgeOut?.mode || 'OFFLINE_FALLBACK',
      followUpHooks: bridgeOut?.follow_up_hooks || [],
      deltas: { trust: dTrust, standing: dStanding, deterrence: dDeterrence },
      thresholdStatus: postThresholdStatus,
      evidenceCount,
      record: updated,
      remainingTopics: this.getAvailableTopics(charId)
    };
  }

  /**
   * Free-form live AI conversation pipeline: sends unrestricted player text + evidence
   * to generateCognitiveResponse() (/api/npc/converse with Gemini->Groq->OpenRouter->Offline)
   * and renders the actual validated response without hardcoded overrides.
   */
  async submitPlayerMessage(charId, playerText, attachedEvidenceIds = [], stanceId = 'sovereign_law', options = {}) {
    const cleanText = String(playerText || '').trim();
    const rpMode = options.rpMode || 'say';
    const variationSeed = Number(options.variationSeed) || 0;
    if (!cleanText && !options.allowEmptyContinue) return null;
    const character = this.brain.getCharacter(charId);
    const record = this.brain.getRecord(charId);

    const priorTurn = record.lastDialogueTurn;
    const preview = Boolean(options.previewOnly);
    if (preview && priorTurn?.wordingLocked) return { error: true, errorMessage: 'This reply has recorded action or boundary outcomes and cannot be reworded.' };
    const contextRecord = preview && priorTurn ? { ...record, shortTerm: priorTurn.shortTerm, dialogueScene: priorTurn.scene } : { ...record };
    const playerLocation = resolveLocationId(this.sim.state.logistics?.playerParty?.locationId || 'blackthorne_keep');
    const npcLocation = resolveLocationId(this.sim.state.livingRealm?.characterLives?.[charId]?.locationId || character.locationId || '');
    const coLocated = Boolean(npcLocation && playerLocation === npcLocation);
    const previousScene = contextRecord.dialogueScene;
    const legacyRoom = previousScene?.locationId === playerLocation ? previousScene.room : null;
    const space = coLocated ? prepareDialogueSpace(this.sim.state.livingRealm?.dialogueSpaces?.[playerLocation], playerLocation, charId, legacyRoom) : null;
    const scene = space ? projectDialogueSpace(space, charId) : null;
    contextRecord.dialogueScene = scene;
    const turnSnapshot = { shortTerm: structuredClone(contextRecord.shortTerm || []), scene: contextRecord.dialogueScene ? { ...contextRecord.dialogueScene } : null };
    const sceneAction = rpMode === 'do' ? parseSceneAction(cleanText) : null;
    if (sceneAction) {
      if (!space) return { error: true, errorMessage: 'This character is not present at your location.' };
      const outcome = applySceneAction(space, 'eldar_garamov', sceneAction);
      if (!outcome.ok) return { error: true, errorMessage: outcome.reason };
      if (preview) return { reply: outcome.text, mode: 'SCENE_PREVIEW' };
      if (!saveDialogueSpace(this.sim.state, space)) return { error: true, errorMessage: 'The scene changed. Please retry.' };
      record.dialogueScene = projectDialogueSpace(space, charId);
      record.lastDialogueTurn = { ...turnSnapshot, reply: outcome.text, wordingLocked: true };
      this.brain.recordExchange(charId, { playerText: cleanText, npcReply: outcome.text, day: (this.sim.state.meta.totalDaysElapsed || 0) + 1 });
      this.sim.emit('stateChanged', this.sim.state);
      return { character, reply: outcome.text, mode: 'SCENE_ACTION', narration: true, evaluatedProposals: [], followUpHooks: [] };
    }
    if (space && !scene.together) return { error: true, errorMessage: 'You and this character are in different rooms. Move back to continue the conversation.' };
    if (charId === 'vane_garamov' && isBlockedIntimacyRequest(cleanText, character)) return { error: true, errorMessage: 'That interaction is unavailable.' };
    if (charId === 'vane_garamov') {
      const vaneState = preview ? structuredClone(this.sim.state) : this.sim.state;
      ensurePersistentNpcMemories(vaneState);
      const vaneOut = generateVaneGroundedResponse(vaneState, cleanText, {
        stanceId,
        attachedEvidenceIds
      });
      if (preview) return { reply: vaneOut.reply_text, mode: 'GROUNDED_PREVIEW' };
      if (space) saveDialogueSpace(this.sim.state, space);
      record.dialogueScene = scene;
      record.lastDialogueTurn = { ...turnSnapshot, reply: vaneOut.reply_text };
      record.turnCount = (record.turnCount || 0) + 1;
      record.shortTerm.push({ player: cleanText, npc: vaneOut.reply_text, day: (this.sim.state.meta.totalDaysElapsed || 0) + 1 });
      if (record.shortTerm.length > 16) record.shortTerm.shift();
      this.sim.emit('stateChanged', this.sim.state);
      return {
        character,
        reply: vaneOut.reply_text,
        innerThought: vaneOut.inner_thought,
        mode: vaneOut.mode,
        epistemicAccess: vaneOut.epistemicAccess,
        topic: vaneOut.topic,
        recalledMemoryId: vaneOut.recalledMemoryId,
        memoryWrite: vaneOut.memoryWrite,
        relationship: { ...record },
        evaluatedProposals: [],
        followUpHooks: [
          'Ask about the First Compact and custom vs. written law',
          'State the strongest evidence against your current course',
          'Ask what he recalls from our previous conversation'
        ]
      };
    }

    const attachedEvidence = (attachedEvidenceIds || [])
      .map(cid => STORY_CARDS.find(c => c.id === Number(cid)))
      .filter(Boolean)
      .map(c => `Card #${c.id} (${c.evidenceTag}): ${c.summary}`);

    const memoryBrain = preview ? Object.assign(Object.create(this.brain), { state: { ...this.sim.state, npcMemories: { ...this.sim.state.npcMemories, [charId]: structuredClone(record) } } }) : this.brain;
    const rankedMemories = memoryBrain.getRelevantMemories(charId, cleanText, 5);
    const intimacyRequested = isIntimacyRequest(cleanText) || isBlockedIntimacyRequest(cleanText, character);
    const dialogueDay = (this.sim.state.meta.totalDaysElapsed || 0) + 1;
    const intimacyScope = dialogueIntimacyScope(cleanText);
    const priorBoundary = scopedDialogueBoundary(record, intimacyScope, dialogueDay);
    contextRecord.dialogueBoundary = priorBoundary;
    const blockedBoundary = intimacyRequested && priorBoundary?.decision === 'declined';
    const ineligibleIntimacy = isIntimacyRequest(cleanText) && !getAdultDialogueEligibility(character).eligible;
    const noPriorTopic = isConversationRecallRequest(cleanText) && !hasPriorConversationTopic(contextRecord.shortTerm);
    const aiOut = noPriorTopic ? { reply_text: 'We have not settled on a subject yet.', mode: 'GROUNDED_RECALL', relationship_deltas: {}, memory_writes: [], proposed_actions: [] } : (isBlockedIntimacyRequest(cleanText, character) || ineligibleIntimacy || blockedBoundary) ? {
      reply_text: 'I have not agreed to that.', mode: 'BOUNDARY', relationship_deltas: { trust: -6, resentment: 6 }, memory_writes: [], proposed_actions: []
    } : await (options.generateResponse || generateCognitiveResponse)({
      character,
      record: contextRecord,
      rewriteOf: preview ? priorTurn?.reply || null : null,
      simState: this.sim.state,
      graph: this.sim.graph,
      stanceId,
      topicLabel: options.topicLabel || 'Free-Form Sovereign Parley',
      playerPrompt: cleanText,
      rpMode,
      variationSeed,
      attachedEvidence,
      rankedMemories,
      allowOfflineFallback: Boolean(options.allowOfflineFallback),
      // Publish only the validated final reply.
    });

    if (aiOut?.error) {
      return {
        error: true,
        errorCode: aiOut.errorCode || 503,
        errorMessage: aiOut.errorMessage || 'Upstream AI provider unavailable.',
        mode: 'LIVE_ERROR'
      };
    }

    const quality = assessDialogueQuality(aiOut.reply_text || aiOut.text, { history: contextRecord.shortTerm, characterId: charId });
    if (!quality.ok && !String(aiOut.mode || '').startsWith('OFFLINE_')) return { error: true, errorCode: 422, errorMessage: quality.message };
    if (aiOut.reply_text) aiOut.reply_text = polishNeutralDiscussion(aiOut.reply_text, cleanText, character, aiOut);
    const facts = charId === 'eveline_rosenthal' || charId === 'darian_garamov' ? [{ name: 'Darian', age: this.brain.getCharacter('darian_garamov').age }] : [];
    const continuityError = validateDialogueContinuity(aiOut.reply_text || aiOut.text, facts, contextRecord.dialogueScene) || validateSceneNarration(aiOut.reply_text || aiOut.text, contextRecord.dialogueScene, aiOut.physical_action, aiOut.scene_update);
    if (continuityError) return { error: true, errorCode: 422, errorMessage: continuityError + '. Please retry the reply.' };
    if (preview) return { reply: aiOut.reply_text || aiOut.text, mode: aiOut.mode, previewOnly: true };
    const explicitRefusal = /\b(?:no,? not (?:tonight|now)|i (?:do not|don't|will not|won't) (?:consent|want|agree)|i have not agreed)\b/i.test(aiOut.reply_text || aiOut.text || '');
    if (intimacyRequested && explicitRefusal && aiOut.boundary_decision === 'accepted') return { error: true, errorCode: 422, errorMessage: 'The reply contradicted its boundary decision. Please retry.' };
    if (space && aiOut.physical_action?.kind) {
      const outcome = applySceneAction(space, charId, aiOut.physical_action);
      if (!outcome.ok) return { error: true, errorCode: 422, errorMessage: 'The proposed scene action was unavailable. Please retry.' };
    }
    const requestedRoom = requestedDialogueRoom(cleanText);
    if (space && !explicitRefusal && aiOut.scene_update?.decision === 'accepted' && aiOut.scene_update.room === requestedRoom) applyAcceptedInvitation(space, charId, requestedRoom);
    if (space && !saveDialogueSpace(this.sim.state, space)) return { error: true, errorMessage: 'The scene changed. Please retry.' };
    record.lastDialogueTurn = { ...turnSnapshot, reply: aiOut.reply_text || aiOut.text, wordingLocked: Boolean(intimacyRequested || rpMode !== 'say' || aiOut.scene_update || aiOut.physical_action?.kind || aiOut.proposed_actions?.length) };
    record.dialogueBoundary = resolveDialogueBoundary(priorBoundary, blockedBoundary || explicitRefusal || aiOut.mode === 'BOUNDARY' ? 'declined' : aiOut.boundary_decision, intimacyRequested, dialogueDay, intimacyScope);
    if (intimacyRequested && record.dialogueBoundary) {
      record.dialogueBoundaries = { ...record.dialogueBoundaries, [intimacyScope]: record.dialogueBoundary };
    }
    record.dialogueScene = space ? projectDialogueSpace(space, charId) : null;
    const currentDay = (this.sim.state.meta.totalDaysElapsed || 0) + 1;
    const reaction = this.brain.evaluateReactionToUtterance(charId, cleanText, {
      stanceId,
      attachedEvidenceCount: attachedEvidence.length,
      currentDay
    });

    const deltas = aiOut.relationship_deltas || {};
    const clampDelta = (v) => Math.max(-12, Math.min(12, Math.round(Number(v) || 0)));

    // Anti-farming & diminishing returns guard: empty continuations, trivial greetings,
    // hollow flattery on skeptical/repeated turns, and recycled duplicate prompts do not farm unlimited diplomacy XP or trust.
    const normalizedPromptKey = cleanText.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    const isTrivialGreeting = Boolean(options.allowEmptyContinue)
      || normalizedPromptKey.length < 4
      || /^(hi|hey|hello|greetings|good day|good morning|good evening|well met|hail|yes|no|ok|okay|continue|wait|nods|silence|pauses for another angle)$/.test(normalizedPromptKey);

    if (!Array.isArray(record.recentPromptKeys)) record.recentPromptKeys = [];
    const isDuplicatePrompt = Boolean(normalizedPromptKey && record.recentPromptKeys.includes(normalizedPromptKey));
    if (record.lastParleyXpDay !== currentDay) {
      record.lastParleyXpDay = currentDay;
      record.meaningfulParleyCountToday = 0;
    }

    let deltaScale = 1.0;
    let xpAward = 8;
    if (isTrivialGreeting || isDuplicatePrompt || reaction.flatteryRejected) {
      deltaScale = 0;
      xpAward = 0;
    } else {
      record.recentPromptKeys.unshift(normalizedPromptKey);
      if (record.recentPromptKeys.length > 10) record.recentPromptKeys.length = 10;
      const turnsToday = record.meaningfulParleyCountToday || 0;
      if (turnsToday >= 3) {
        deltaScale = 0.25;
        xpAward = 0;
      } else if (turnsToday === 2) {
        deltaScale = 0.5;
        xpAward = 4;
      }
      record.meaningfulParleyCountToday = turnsToday + 1;
    }

    const scalePos = (v) => {
      const clamped = clampDelta(v);
      // Negative consequences (insults/threats/breaches/skepticism) still apply; only positive farming is dampened
      return clamped > 0 ? Math.round(clamped * deltaScale) : clamped;
    };

    // Blend AI/offline deltas with deterministic cognitiveIdentity triggers without double-counting negative shocks
    const rawTrust = Number(deltas.trust || 0);
    const rawStanding = Number(deltas.standing || 0);
    const rawDeterrence = Number(deltas.deterrence || 0);
    const rawResentment = Number(deltas.resentment || 0);

    const combinedTrust = reaction.flatteryRejected
      ? Math.min(0, rawTrust, reaction.deltas.trust)
      : (reaction.deltas.trust < 0 ? Math.min(rawTrust, reaction.deltas.trust) : rawTrust + Math.round(reaction.deltas.trust * 0.5));
    const combinedStanding = reaction.flatteryRejected
      ? Math.min(0, rawStanding, reaction.deltas.standing)
      : (reaction.deltas.standing < 0 ? Math.min(rawStanding, reaction.deltas.standing) : rawStanding + Math.round(reaction.deltas.standing * 0.5));
    const combinedDeterrence = reaction.deltas.deterrence > 0
      ? Math.max(rawDeterrence, reaction.deltas.deterrence)
      : rawDeterrence;
    const combinedResentment = reaction.deltas.resentment > 0
      ? Math.max(rawResentment, reaction.deltas.resentment)
      : rawResentment + reaction.deltas.resentment;

    const dTrust = scalePos(combinedTrust);
    const dStanding = scalePos(combinedStanding);
    const dDeterrence = scalePos(combinedDeterrence);
    const dRespect = scalePos(deltas.respect);
    const dLoyalty = scalePos(deltas.loyalty);
    const dResentment = clampDelta(combinedResentment);

    const updated = (dTrust || dStanding || dDeterrence || dRespect || dLoyalty || dResentment)
      ? this.brain.adjustRelations(
          charId,
          { trust: dTrust, standing: dStanding, deterrence: dDeterrence, respect: dRespect, loyalty: dLoyalty, resentment: dResentment },
          reaction.intent === 'disrespect'
            ? `Disrespect in parley (${character.cognitiveIdentity?.archetype || 'envoy'})`
            : reaction.flatteryRejected
              ? 'Hollow flattery met with skepticism'
              : `Free parley: "${cleanText.slice(0, 48)}"`
        )
      : record;

    // Record explicit spoken promises into the persistent Promise Ledger so the NPC remembers and enforces deadlines
    let recordedPromise = null;
    if (reaction.promiseCandidate && !isDuplicatePrompt) {
      recordedPromise = this.brain.recordPromise(charId, {
        ...reaction.promiseCandidate,
        day: currentDay
      });
      if (PERSISTENT_PRINCIPAL_IDS.includes(charId)) {
        recordCommitment(this.sim.state, charId, {
          kind: reaction.promiseCandidate.kind || 'promise_parley',
          summary: reaction.promiseCandidate.summary || cleanText.slice(0, 120),
          issuedDay: currentDay,
          dueDay: currentDay + (Number(reaction.promiseCandidate.deadlineDays) || 14)
        });
      }
    }

    if (PERSISTENT_PRINCIPAL_IDS.includes(charId) && charId !== 'vane_garamov' && !isDuplicatePrompt && cleanText.length >= 6) {
      recordPrincipalMemory(this.sim.state, charId, {
        topic: options.topicLabel || reaction.intent || 'parley',
        summary: `Parley with Eldar (${options.stanceId || 'sovereign_law'}): "${cleanText.slice(0, 110)}"`,
        playerPromptExcerpt: cleanText.slice(0, 120),
        provenance: 'told',
        visibility: 'private',
        sourceActor: 'eldar_garamov',
        campaignDay: currentDay,
        confidence: 'corroborated',
        disputed: reaction.intent === 'betrayal' || reaction.intent === 'threat'
      });
    }

    const episodicWrites = Array.isArray(aiOut.memory_writes) ? [...aiOut.memory_writes] : [];
    if (reaction.grievanceNote && !isDuplicatePrompt) {
      episodicWrites.unshift({
        kind: reaction.intent === 'betrayal' ? 'BETRAYAL' : 'GRIEVANCE',
        summary: reaction.grievanceNote,
        emotionalImpact: reaction.intent === 'betrayal' ? -0.85 : -0.6,
        salience: reaction.intent === 'betrayal' ? 0.92 : 0.82,
        tags: ['parley', reaction.intent]
      });
    }

    const replyText = aiOut.reply_text || aiOut.text;
    this.brain.recordExchange(charId, {
      playerText: cleanText,
      npcReply: replyText,
      day: currentDay,
      episodicWrites
    });

    // Update persistent conversationThread continuity state
    const threadRec = this.brain.getRecord(charId);
    if (threadRec.conversationThread) {
      threadRec.conversationThread.activeTopic = options.topicLabel || reaction.intent;
      threadRec.conversationThread.lastIntent = reaction.intent;
      if (aiOut.conditionalOffer) {
        threadRec.conversationThread.openCounteroffer = {
          ...aiOut.conditionalOffer,
          day: currentDay
        };
      }
      if (reaction.grievanceNote) {
        if (!Array.isArray(threadRec.conversationThread.unresolvedGrievances)) {
          threadRec.conversationThread.unresolvedGrievances = [];
        }
        threadRec.conversationThread.unresolvedGrievances.unshift({
          day: currentDay,
          intent: reaction.intent,
          note: reaction.grievanceNote
        });
        if (threadRec.conversationThread.unresolvedGrievances.length > 5) {
          threadRec.conversationThread.unresolvedGrievances.length = 5;
        }
      }
    }

    // Casual free-form chat warms personal trust & political sympathy (capped at 68) — NEVER auto-grants formal Elector endorsement!
    // Conversely, sharp disrespect/betrayal reduces Elector sympathy proportionally so dialogue affects politics truthfully.
    const elector = this.sim.state.politics.electors.find(e => e.characterId === charId);
    if (elector) {
      if ((dTrust + dStanding) > 0 && deltaScale > 0) {
        const cap = elector.leaning === 'eldar_garamov' ? 100 : 68;
        const sympathyGain = Math.min(3, Math.max(1, Math.round((dTrust + dStanding) * 0.25)));
        elector.eldarSupport = Math.min(cap, Math.max(elector.eldarSupport, elector.eldarSupport + sympathyGain));
      } else if ((dTrust + dStanding) <= -5 || dResentment >= 5) {
        const sympathyLoss = Math.min(5, Math.max(1, Math.round((Math.abs(dTrust + dStanding) + dResentment) * 0.25)));
        elector.eldarSupport = Math.max(0, elector.eldarSupport - sympathyLoss);
      }
    }

    if (xpAward > 0) {
      this.sim.awardSkillXp('diplomacy', xpAward);
    }

    // Evaluate any model-proposed actions against the immutable trusted speaker identity WITHOUT auto-executing
    const evaluatedProposals = evaluateProposedAIActions(
      this.sim,
      Array.isArray(aiOut.proposed_actions) ? aiOut.proposed_actions : [],
      { actorId: character.id, actorPolityId: character.polityId },
      { requirePlayerConfirmation: true }
    );

    this.sim.logChronicle('Parley', `Free parley with ${character.name} [${aiOut.mode}]: "${cleanText.slice(0, 60)}"`);
    this.sim.emit('stateChanged', this.sim.state);

    return {
      reply: aiOut.reply_text || aiOut.text,
      mode: aiOut.mode || 'OFFLINE_FALLBACK',
      provider: aiOut.provider || 'offline',
      toneTag: character.toneTag || 'Compact Envoy',
      archetype: character.cognitiveIdentity?.archetype || aiOut.archetype || 'diplomat',
      reactionIntent: reaction.intent,
      reactionNote: reaction.reactionNote || '',
      flatteryRejected: reaction.flatteryRejected,
      recordedPromise,
      conditionalOffer: aiOut.conditionalOffer || null,
      emotionalState: aiOut.emotional_state,
      hiddenThought: aiOut.hidden_thought || '',
      followUpHooks: aiOut.follow_up_hooks || [],
      proposedActions: aiOut.proposed_actions || [],
      evaluatedProposals: evaluatedProposals.proposals,
      proposalSummary: evaluatedProposals,
      xpAwarded: xpAward,
      diminishedReturn: deltaScale < 1,
      deltas: { trust: dTrust, standing: dStanding, deterrence: dDeterrence, resentment: dResentment },
      record: updated
    };
  }

  acceptDialogueWording(charId, original, replacement) {
    const rec = this.brain.getRecord(charId);
    const last = rec.lastDialogueTurn;
    if (!last || last.reply !== original || typeof replacement !== 'string' || !replacement.trim()) return false;
    const entry = rec.shortTerm?.at(-1);
    const archived = rec.archiveLog?.at(-1);
    if (charId === 'vane_garamov' && entry?.npc) entry.npc = replacement;
    else if (entry?.speaker === charId) entry.text = replacement.slice(0, 320);
    else return false;
    if (archived) {
      archived.npc = replacement.slice(0, 380);
      rec._archiveIndexedCount = -1;
      this.brain._ensureArchiveIndex(rec);
    }
    last.reply = replacement;
    this.sim.emit('stateChanged', this.sim.state);
    return true;
  }

  /**
   * Explicitly ratify & execute a pending AI proposal or adviser recommendation as Grand Duke Eldar.
   */
  confirmProposedAction(proposal) {
    return confirmProposedAIAction(this.sim, proposal, {
      actorId: 'eldar_garamov',
      actorPolityId: 'garamov_domain'
    });
  }

  buildAdvisorCouncilMotion(characterId, question = '') {
    return this._finalizeCouncilMotion(this._buildRawAdvisorCouncilMotion(characterId, question));
  }

  _buildRawAdvisorCouncilMotion(characterId, question = '') {
    const s = this.sim?.state || {};
    const q = String(question || '').toLowerCase();
    const eco = s.economy || {};
    const log = s.logistics || {};
    const bb = log.blackBanner || {};
    const isWinter = Boolean(s.weather?.isWinter);

    const forecast = eco.grainStoresT !== undefined
      ? compute30DayForecast(eco, log, isWinter, null, s.academy)
      : null;
    const grainStoresT = Math.round(Number(eco.grainStoresT ?? 1900));
    const grainCapacityT = Math.round(Number(eco.grainCapacityT ?? 2400));
    const pendingGrainImportsT = Math.round(Number(eco.pendingGrainImportsT ?? 0));
    const projectedGrain30d = Math.round(Number(forecast?.projectedGrain30d ?? grainStoresT));
    const grainWeeks = Number(forecast?.grainWeeks ?? 16);
    const daysUntilDeficit = forecast?.daysUntilGrainDeficit ?? null;
    const shortageRisk = forecast?.shortageRisk || (grainStoresT < 900 ? 'high' : 'low');
    const primaryShortageCause = forecast?.primaryShortageCause || 'normal_operations';
    const treasurySM = Math.round(Number(eco.treasurySM ?? 18500));

    const routes = s.livingRealm?.tradeRoutes || [];
    const grainRoutes = routes.filter(r => r.criticalForDomain || (Array.isArray(r.nodes) && (r.nodes.includes('goldmere') || r.nodes.includes('frostgate'))));
    const allGrainBlockaded = grainRoutes.length > 0 && grainRoutes.every(r => r.status === 'blockaded' || (r.currentFlowRatio ?? 1) <= 0.15);
    const grainUnitPrice = Number(eco.marketHistory?.goldmereGrainPrice || 18) * (allGrainBlockaded ? 1.65 : 1.0);

    const ironCorridor = routes.find(r => r.id === 'route_ironvale_blackthorne' || (Array.isArray(r.nodes) && r.nodes.includes('ironvale')));
    const ironDisrupted = Boolean(ironCorridor && (ironCorridor.status === 'blockaded' || ironCorridor.currentFlowRatio < 0.35));
    const ironUnitPrice = Number(eco.marketHistory?.ironvaleSteelPrice || 68) * (ironDisrupted ? 1.45 : 1.0);
    const currentIronT = Number(log.equipment?.ironRepairStockT ?? 18);

    const unresolvedAnomaly = (s.intelligence?.anomalies || []).find(a => a && a.status !== 'resolved' && !a.resolved);
    const undecidedElector = (s.politics?.electors || []).find(
      e => e && e.leaning !== 'eldar_garamov' && e.backing !== 'eldar' && e.characterId
    );

    if (characterId === 'cedric_ravenshield') {
      const mobilized = Number(bb.mobilizedStrength || 200);
      const currentStage = String(bb.musterStage || 'cadre');
      const wantsMuster = mobilized < 420 || currentStage === 'cadre' || q.includes('banner') || q.includes('muster') || q.includes('siege') || q.includes('valedorn') || q.includes('army');
      if (wantsMuster && currentStage !== '24h' && currentStage !== '72h' && currentStage !== '7d') {
        return {
          id: 'motion_cedric_muster',
          motionId: 'motion_cedric_muster',
          advisorId: characterId,
          label: 'Muster 24h Black Banner Cadre (420 Arms)',
          recommendedAction: 'Sound the 24-hour war-horn to raise active Black Banner readiness from 200 to 420 sworn arms.',
          summary: 'Raises Blackthorne active readiness from 200 to 420 sworn arms within 24 hours.',
          strategicProblem: `Black Banner stands at ${mobilized} active cadre (${currentStage}); frontier deterrence and field response require 420 vanguard readiness.`,
          supportingFacts: [
            `Active Black Banner: ${mobilized} / ${bb.totalSworn || 1000} sworn (${currentStage} stage)`,
            `Readiness & Morale: ${bb.readiness || 96}% readiness · ${bb.morale || 95}% morale`,
            `Field rations carried: ${bb.carriedGrainT || 42} t grain · ${bb.carriedFodderT || 28} t fodder`
          ],
          evidence: [`Active strength ${mobilized}`, `Muster stage ${currentStage}`],
          costSM: 0,
          preconditions: ['Black Banner not already at 24h/72h/7d muster stage'],
          expectedEffects: ['Target muster raised to 420 sworn arms over 24 hours', '+12 Black Banner doctrine XP'],
          risks: ['Increases daily field grain draw slightly once 420 troops take the field'],
          executable: true,
          blockedReason: null,
          command: { type: 'MUSTER_BANNER', tier: '24h', targetTier: '24h' }
        };
      }

      const ironTonnes = 15;
      const ironCostSM = Math.round(ironTonnes * ironUnitPrice);
      const canAffordIron = treasurySM >= ironCostSM;
      const ironCapReached = currentIronT >= 180;
      const executable = canAffordIron && !ironCapReached;
      const blockedReason = ironCapReached
        ? 'Armoury iron stock is already at maximum capacity (180 t).'
        : (!canAffordIron ? `Insufficient treasury (${treasurySM.toLocaleString('en-US')} SM available vs ${ironCostSM.toLocaleString('en-US')} SM required).` : null);

      return {
        id: 'motion_cedric_iron',
        motionId: 'motion_cedric_iron',
        advisorId: characterId,
        label: `Requisition ${ironTonnes}t Northern Iron Stock`,
        recommendedAction: `Procure ${ironTonnes} t of forge-grade Ironvale repair steel for Blackthorne Armoury.`,
        summary: 'Secures forge-grade iron for lance tips, brigandines, and Frostgate bolts.',
        strategicProblem: `Armoury repair stock stands at ${currentIronT.toFixed(1)} t while Black Banner stands at ${mobilized} active troops (${currentStage}).`,
        supportingFacts: [
          `Armoury iron stock: ${currentIronT.toFixed(1)} / 180 t`,
          `Ironvale steel price: ${Math.round(ironUnitPrice)} SM/t${ironDisrupted ? ' (corridor surcharge active)' : ''}`,
          `Domain treasury: ${treasurySM.toLocaleString('en-US')} SM`
        ],
        evidence: [`Iron stock ${currentIronT.toFixed(1)} t`, `Unit cost ${Math.round(ironUnitPrice)} SM/t`],
        costSM: ironCostSM,
        preconditions: [`Treasury >= ${ironCostSM.toLocaleString('en-US')} SM`, 'Armoury iron stock < 180 t'],
        expectedEffects: [`+${ironTonnes} t armoury repair iron`, `-${ironCostSM.toLocaleString('en-US')} SM treasury`, '+6 Logistics XP'],
        risks: [ironDisrupted ? 'Ironvale route disruption applies a 1.45x detour surcharge' : 'Reduces liquid treasury reserve before winter'],
        executable,
        blockedReason,
        command: { type: 'BUY_IRON_STOCK', tonnes: ironTonnes, tons: ironTonnes }
      };
    }

    if (characterId === 'aliya_jamiyeva') {
      const severeShortageRisk = shortageRisk === 'critical' || shortageRisk === 'rationing' || shortageRisk === 'high';
      const needsGrain = grainStoresT < 1600
        || projectedGrain30d < 1450
        || severeShortageRisk
        || (daysUntilDeficit !== null && daysUntilDeficit <= 45)
        || q.includes('grain')
        || q.includes('winter')
        || q.includes('granary')
        || q.includes('famine')
        || q.includes('food');

      if (needsGrain) {
        const grainPreview = previewGrainImportOrder(eco, 350, s);
        const orderTonnes = grainPreview.effectiveTonnes;
        const grainCostSM = grainPreview.costSM;
        const canAffordGrain = grainPreview.ok;
        const blockedReason = canAffordGrain ? null : grainPreview.reason;

        return {
          id: 'motion_aliya_grain',
          motionId: 'motion_aliya_grain',
          advisorId: characterId,
          label: grainPreview.allBlockaded
            ? `Smuggle ${orderTonnes}t Emergency Winter Grain`
            : `Contract ${orderTonnes}t Goldmere Winter Grain`,
          recommendedAction: `Dispatch sealed purchase bills for ${orderTonnes} t of winter grain via Frostgate Exchange Yard.`,
          summary: `Queues ${orderTonnes}t of grain for delivery into Blackthorne Reserve Granaries (${grainStoresT.toLocaleString('en-US')} / ${grainCapacityT.toLocaleString('en-US')} t currently stored).`,
          strategicProblem: `Granaries hold ${grainStoresT.toLocaleString('en-US')} t (${grainWeeks} wks; 30-day projection ${projectedGrain30d.toLocaleString('en-US')} t, risk: ${shortageRisk}, cause: ${primaryShortageCause.replace(/_/g, ' ')}).`,
          supportingFacts: [
            `Granary stores: ${grainStoresT.toLocaleString('en-US')} / ${grainCapacityT.toLocaleString('en-US')} t (${grainWeeks} weeks cover)`,
            `30-day projected reserve: ${projectedGrain30d.toLocaleString('en-US')} t (${pendingGrainImportsT} t already in transit)`,
            `Goldmere market price: ${grainPreview.unitPrice} SM/t · Total contract: ${grainCostSM.toLocaleString('en-US')} SM`
          ],
          evidence: [
            `Stored grain ${grainStoresT} t / ${grainCapacityT} t`,
            `Projected 30d ${projectedGrain30d} t (${shortageRisk} risk)`
          ],
          costSM: grainCostSM,
          preconditions: [`Treasury >= ${grainCostSM.toLocaleString('en-US')} SM`],
          expectedEffects: [`+${orderTonnes} t pending grain convoy queued`, `-${grainCostSM.toLocaleString('en-US')} SM treasury`, '+10 Logistics XP'],
          risks: [
            grainPreview.allBlockaded
              ? 'Major corridors blockaded — emergency mule-train cap (120 t at 1.65x tariff)'
              : (grainPreview.overflowRiskT > 0
                ? `Exceeds ${grainCapacityT.toLocaleString('en-US')} t vault capacity by ~${grainPreview.overflowRiskT} t unless Vaulted Reserve Granaries are expanded`
                : 'Draws down liquid Silver Mark reserves prior to winter tax assize')
          ],
          executable: canAffordGrain,
          blockedReason,
          command: { type: 'IMPORT_GRAIN', tonnes: orderTonnes, tons: orderTonnes }
        };
      }

      const garamPermitted = Array.isArray(s.politics?.domainPermits) && s.politics.domainPermits.includes('garam');
      return {
        id: 'motion_aliya_frontier',
        motionId: 'motion_aliya_frontier',
        advisorId: characterId,
        label: garamPermitted ? 'Revoke Garam Frostgate Entry Permit' : 'Issue Monitored Frostgate Entry Permit (Garam)',
        recommendedAction: garamPermitted
          ? 'Restore strict closed-frontier seal against Garam envoys at Frostgate Pass.'
          : 'Grant a revocable Compact entry warrant for Garam trade & diplomatic factors at Frostgate.',
        summary: 'Toggles sovereign Garamov permit enforcement along the 565 km border.',
        strategicProblem: `Granary reserves are stable at ${grainStoresT.toLocaleString('en-US')} t (30d projection: ${projectedGrain30d.toLocaleString('en-US')} t); frontier customs and Compact jurisdiction at Frostgate now govern northern leverage.`,
        supportingFacts: [
          `Granary stores: ${grainStoresT.toLocaleString('en-US')} / ${grainCapacityT.toLocaleString('en-US')} t (${grainWeeks} wks · ${shortageRisk} shortage risk)`,
          `Frostgate permit status for Garam: ${garamPermitted ? 'PERMITTED' : 'SEALED (Outer Hall only)'}`,
          `Domain treasury: ${treasurySM.toLocaleString('en-US')} SM`
        ],
        evidence: [`Granary ${grainStoresT} t`, `Garam permit: ${garamPermitted ? 'open' : 'sealed'}`],
        costSM: 0,
        preconditions: ['Sovereign Compact jurisdiction over Frostgate Pass'],
        expectedEffects: [
          garamPermitted ? 'Revokes Garam entry permit and restores closed frontier' : 'Grants revocable Frostgate entry permit to Kingdom of Garam',
          '+10 Compact Law XP'
        ],
        risks: [garamPermitted ? 'Tightens border friction with King Rovan III' : 'Allows Garam parties inside Frostgate check-posts'],
        executable: true,
        blockedReason: null,
        command: { type: 'TOGGLE_DOMAIN_PERMIT', polityId: 'garam' }
      };
    }

    if (characterId === 'lucien_veyne') {
      if (unresolvedAnomaly) {
        return {
          id: 'motion_lucien_anomaly',
          motionId: 'motion_lucien_anomaly',
          advisorId: characterId,
          label: `Audit Intelligence Anomaly: ${unresolvedAnomaly.title || 'Ledger Discrepancy'}`,
          recommendedAction: `Execute private counter-intelligence confrontation on "${unresolvedAnomaly.title || unresolvedAnomaly.id}".`,
          summary: 'Orders the Chancery to formally inspect and log this suspected Veiled Court trace.',
          strategicProblem: `Unresolved intelligence anomaly (${unresolvedAnomaly.cipherHash || unresolvedAnomaly.id}) threatens Blackthorne courier security.`,
          supportingFacts: [
            `Active anomaly: ${unresolvedAnomaly.title || unresolvedAnomaly.id}`,
            `Suspect / vector: ${unresolvedAnomaly.suspectId || 'Upper Keep cipher channel'}`,
            `Counter-intelligence status: ${unresolvedAnomaly.status || 'unresolved'}`
          ],
          evidence: [`Anomaly ${unresolvedAnomaly.id}`, `Status ${unresolvedAnomaly.status || 'open'}`],
          costSM: 0,
          preconditions: [`Anomaly "${unresolvedAnomaly.id}" remains unresolved`],
          expectedEffects: ['Marks intelligence anomaly resolved', 'Neutralizes cipher leakage and logs Chancery leverage', '+16 Espionage XP'],
          risks: ['Alerts inner-circle suspects that their cipher trail is under audit'],
          executable: true,
          blockedReason: null,
          command: {
            type: 'RESOLVE_ANOMALY',
            anomalyId: unresolvedAnomaly.id,
            decision: 'confront_privately',
            resolution: 'confront_privately'
          }
        };
      }
      const targetId = undecidedElector?.characterId || 'rovan_iii';
      const targetName = undecidedElector?.name || 'King Rovan III';
      return {
        id: 'motion_lucien_parley',
        motionId: 'motion_lucien_parley',
        advisorId: characterId,
        label: `Open Private Parley with ${targetName}`,
        recommendedAction: `Convene direct 3-column sovereign parley with ${targetName}.`,
        summary: 'Opens direct 3-column diplomatic parley to build Elector recognition toward 4/7.',
        strategicProblem: `High Throne recognition stands at ${s.politics?.recognizedCount || 1} / 7 Electors (4 required); ${targetName} remains uncommitted.`,
        supportingFacts: [
          `Elector tally: ${s.politics?.recognizedCount || 1} / 4 required for High Throne recognition`,
          `Target envoy: ${targetName} (${undecidedElector?.leaning || 'undecided'})`,
          `All Chancery counter-intelligence anomalies resolved`
        ],
        evidence: [`Electors ${s.politics?.recognizedCount || 1}/7`, `Target ${targetId}`],
        costSM: 0,
        preconditions: ['Diplomatic channel open'],
        expectedEffects: [`Opens interactive parley with ${targetName}`],
        risks: ['Requires careful stance & Story Card selection to avoid alienating Elector'],
        executable: true,
        blockedReason: null,
        command: { type: 'OPEN_PARLEY', characterId: targetId }
      };
    }

    if (characterId === 'odran_voss') {
      const ironTonnes = 10;
      const ironCostSM = Math.round(ironTonnes * ironUnitPrice);
      const canAfford = treasurySM >= ironCostSM;
      const ironCapReached = currentIronT >= 180;
      const executable = canAfford && !ironCapReached;
      const blockedReason = ironCapReached
        ? 'Armoury iron stock is already at maximum capacity (180 t).'
        : (!canAfford ? `Insufficient treasury (${treasurySM.toLocaleString()} SM available vs ${ironCostSM.toLocaleString()} SM required).` : null);

      return {
        id: 'motion_odran_iron',
        motionId: 'motion_odran_iron',
        advisorId: characterId,
        label: `Purchase ${ironTonnes}t Timber & Iron Depot Stock`,
        recommendedAction: `Acquire ${ironTonnes} t of depot iron and siege-work fittings for Frostgate and Blackthorne.`,
        summary: 'Bolsters frontier workshops and siege-engine readiness at Frostgate.',
        strategicProblem: `Frontier workshops hold ${currentIronT.toFixed(1)} t repair iron; winter siege-works and bolt smithies require deeper stock.`,
        supportingFacts: [
          `Current depot iron stock: ${currentIronT.toFixed(1)} / 180 t`,
          `Ironvale unit price: ${Math.round(ironUnitPrice)} SM/t`,
          `Domain treasury: ${treasurySM.toLocaleString()} SM`
        ],
        evidence: [`Iron stock ${currentIronT.toFixed(1)} t`, `Cost ${ironCostSM} SM`],
        costSM: ironCostSM,
        preconditions: [`Treasury >= ${ironCostSM.toLocaleString()} SM`, 'Armoury iron stock < 180 t'],
        expectedEffects: [`+${ironTonnes} t armoury repair stock`, `-${ironCostSM.toLocaleString()} SM treasury`, '+6 Logistics XP'],
        risks: ['Reduces liquid treasury available for emergency grain convoys'],
        executable,
        blockedReason,
        command: { type: 'BUY_IRON_STOCK', tonnes: ironTonnes, tons: ironTonnes }
      };
    }

    const fallbackTargetId = undecidedElector?.characterId || 'corwin_valedorn';
    const fallbackTargetName = undecidedElector?.name || 'Electoral Envoy';
    return {
      id: `motion_${characterId}_parley`,
      motionId: `motion_${characterId}_parley`,
      advisorId: characterId,
      label: `Confer Directly with ${fallbackTargetName}`,
      recommendedAction: `Open formal parley with ${fallbackTargetName}.`,
      summary: 'Opens direct diplomatic parley to advance House Garamov standing.',
      strategicProblem: `Advancing House Garamov's constitutional position requires direct engagement with ${fallbackTargetName}.`,
      supportingFacts: [
        `Elector recognition: ${s.politics?.recognizedCount || 1} / 4 required`,
        `Envoy target: ${fallbackTargetName}`
      ],
      evidence: [`Target ${fallbackTargetId}`],
      costSM: 0,
      preconditions: ['Diplomatic channel open'],
      expectedEffects: [`Opens interactive parley with ${fallbackTargetName}`],
      risks: [],
      executable: true,
      blockedReason: null,
      command: { type: 'OPEN_PARLEY', characterId: fallbackTargetId }
    };
  }

  _mapCouncilCommandToAIValidatorProposal(cmd, s = {}) {
    if (!cmd || !cmd.type) return null;
    if (cmd.type === 'IMPORT_GRAIN' || cmd.type === 'ORDER_GRAIN_IMPORT') {
      const tonnes = Number(cmd.tonnes ?? cmd.tons ?? 350);
      return { type: 'ORDER_GRAIN_IMPORT', tonnes, tons: tonnes };
    }
    if (cmd.type === 'MUSTER_BANNER' || cmd.type === 'MUSTER_BLACK_BANNER') {
      const tier = String(cmd.tier || cmd.targetTier || '24h');
      return { type: 'MUSTER_BANNER', tier };
    }
    if (cmd.type === 'TOGGLE_DOMAIN_PERMIT') {
      const polityId = String(cmd.polityId || 'garam');
      const permitted = Array.isArray(s.politics?.domainPermits) && s.politics.domainPermits.includes(polityId);
      return {
        type: permitted ? 'REVOKE_DIPLOMATIC_PERMIT' : 'ISSUE_DIPLOMATIC_PERMIT',
        polityId,
        crossingId: 'frostgate',
        durationDays: 14
      };
    }
    return null;
  }

  _finalizeCouncilMotion(motion) {
    if (!motion) return motion;
    const s = this.sim?.state || {};
    motion.requiredAuthority = motion.requiredAuthority || 'player_sovereign';
    motion.createdDay = motion.createdDay ?? Number(s.day || 1);
    motion.commandId = motion.commandId ?? null;
    motion.executionResult = motion.executionResult ?? null;
    const reval = this.revalidateCouncilMotion(motion);
    motion.executable = reval.executable;
    motion.blockedReason = reval.blockedReason;
    motion.costSM = reval.costSM;
    motion.status = reval.status || (reval.executable ? 'ready' : 'rejected');
    motion.validatorCheck = reval.validatorCheck || null;
    return motion;
  }

  /**
   * Revalidate a War Council motion against current live simulation state and AI Action Validator rules before sealing/executing.
   */
  revalidateCouncilMotion(motion) {
    if (!motion || !motion.command) {
      return { executable: false, status: 'rejected', blockedReason: 'Invalid council motion payload.', costSM: 0, validatorCheck: null };
    }
    const s = this.sim?.state || {};
    const eco = s.economy || {};
    const log = s.logistics || {};
    const cmd = motion.command;
    const treasurySM = Math.round(Number(eco.treasurySM ?? 0));
    const routes = s.livingRealm?.tradeRoutes || [];

    // Verify trusted advisor authority and run deterministic AI action validator when command maps to whitelisted AI proposal
    const advisorAuth = resolveActorAuthority(this.sim, { actorId: motion.advisorId || 'eldar_garamov', recommendOnly: true });
    if (!advisorAuth.valid || (advisorAuth.actorPolityId !== 'garamov_domain' && cmd.type !== 'OPEN_PARLEY')) {
      const authReason = advisorAuth.reason || `External actor "${advisorAuth.actorId}" (${advisorAuth.actorPolityId}) cannot propose or execute Garamov Domain War Council motions.`;
      return {
        executable: false,
        status: 'rejected',
        costSM: Number(motion.costSM || 0),
        blockedReason: authReason,
        validatorCheck: {
          proposalType: cmd.type,
          passed: false,
          reason: authReason,
          confirmationStatus: 'rejected'
        }
      };
    }

    let validatorCheck = {
      proposalType: cmd.type,
      passed: true,
      reason: null,
      confirmationStatus: 'ready',
      actorId: advisorAuth.actorId,
      authorityLevel: advisorAuth.authorityLevel
    };
    const aiProposal = this._mapCouncilCommandToAIValidatorProposal(cmd, s);
    if (aiProposal && this.sim) {
      const evalOut = evaluateProposedAIActions(
        this.sim,
        [aiProposal],
        { actorId: motion.advisorId || 'eldar_garamov', recommendOnly: true },
        { recommendOnly: true }
      );
      const rejectedEntry = evalOut?.rejected?.[0] || null;
      const queuedEntry = evalOut?.pendingConfirmation?.[0] || evalOut?.recommendations?.[0] || null;
      validatorCheck = {
        proposalType: aiProposal.type,
        passed: !rejectedEntry,
        reason: rejectedEntry?.reason || null,
        confirmationStatus: queuedEntry?.status || (rejectedEntry ? 'rejected' : 'ready'),
        actorId: advisorAuth.actorId,
        authorityLevel: advisorAuth.authorityLevel
      };
    }

    if (cmd.type === 'IMPORT_GRAIN') {
      const rawQty = Number(cmd.tonnes ?? cmd.tons ?? 350);
      const grainPreview = previewGrainImportOrder(eco, rawQty, s);
      if (!grainPreview.ok) {
        return {
          executable: false,
          status: 'rejected',
          costSM: grainPreview.costSM,
          blockedReason: grainPreview.reason,
          validatorCheck
        };
      }
      if (validatorCheck && !validatorCheck.passed) {
        return {
          executable: false,
          status: 'rejected',
          costSM: grainPreview.costSM,
          blockedReason: validatorCheck.reason,
          validatorCheck
        };
      }
      return { executable: true, status: 'ready', costSM: grainPreview.costSM, blockedReason: null, validatorCheck };
    }

    if (cmd.type === 'BUY_IRON_STOCK') {
      const amt = Math.max(1, Math.min(25, Math.round(Number(cmd.tonnes ?? cmd.tons ?? 5))));
      const ironCorridor = routes.find(r => r.id === 'route_ironvale_blackthorne' || (Array.isArray(r.nodes) && r.nodes.includes('ironvale')));
      const disrupted = Boolean(ironCorridor && (ironCorridor.status === 'blockaded' || ironCorridor.currentFlowRatio < 0.35));
      const unitPrice = Number(eco.marketHistory?.ironvaleSteelPrice || 68) * (disrupted ? 1.45 : 1.0);
      const liveCostSM = Math.round(amt * unitPrice);
      const currentIronT = Number(log.equipment?.ironRepairStockT ?? 0);
      if (currentIronT >= 180) {
        return {
          executable: false,
          status: 'rejected',
          costSM: liveCostSM,
          blockedReason: 'Armoury iron stock is already at maximum capacity (180 t).',
          validatorCheck
        };
      }
      if (treasurySM < liveCostSM) {
        return {
          executable: false,
          status: 'rejected',
          costSM: liveCostSM,
          blockedReason: `Insufficient treasury for ${amt} t Ironvale iron (${liveCostSM.toLocaleString()} SM required, ${treasurySM.toLocaleString()} SM available).`,
          validatorCheck
        };
      }
      return { executable: true, status: 'ready', costSM: liveCostSM, blockedReason: null, validatorCheck };
    }

    if (cmd.type === 'MUSTER_BANNER' || cmd.type === 'MUSTER_BLACK_BANNER') {
      const targetStage = String(cmd.tier || cmd.targetTier || '24h');
      const currentStage = String(log.blackBanner?.musterStage || 'cadre');
      if (currentStage === targetStage && !log.blackBanner?.musterInProgress) {
        return {
          executable: false,
          status: 'duplicate',
          costSM: 0,
          blockedReason: `Black Banner is already mustered at stage ${targetStage}.`,
          validatorCheck
        };
      }
      if (validatorCheck && !validatorCheck.passed) {
        return {
          executable: false,
          status: 'rejected',
          costSM: 0,
          blockedReason: validatorCheck.reason,
          validatorCheck
        };
      }
      return { executable: true, status: 'ready', costSM: 0, blockedReason: null, validatorCheck };
    }

    if (cmd.type === 'RESOLVE_ANOMALY') {
      const anom = (s.intelligence?.anomalies || []).find(a => a && a.id === cmd.anomalyId);
      if (!anom || anom.status === 'resolved' || anom.resolved) {
        return {
          executable: false,
          status: 'rejected',
          costSM: 0,
          blockedReason: 'Counter-intelligence anomaly already resolved or unavailable.',
          validatorCheck
        };
      }
      return { executable: true, status: 'ready', costSM: 0, blockedReason: null, validatorCheck };
    }

    return { executable: true, status: 'ready', costSM: Number(motion.costSM || 0), blockedReason: null, validatorCheck };
  }

  /**
   * Revalidate and execute a War Council motion through EngineCore's authoritative command pipeline,
   * returning the true execution status ('applied'/'executed', 'queued', 'duplicate', 'rejected', or 'open_parley').
   */
  sealCouncilMotion(motion) {
    if (!motion || !motion.command) {
      return {
        ok: false,
        status: 'rejected',
        reason: 'Invalid council motion.',
        message: 'Invalid council motion.'
      };
    }

    motion.requiredAuthority = motion.requiredAuthority || 'player_sovereign';
    motion.createdDay = motion.createdDay ?? Number(this.sim?.state?.day || 1);

    if (motion.command.type === 'OPEN_PARLEY' && motion.command.characterId) {
      const out = {
        ok: true,
        status: 'open_parley',
        characterId: motion.command.characterId,
        message: `Opened parley with ${motion.command.characterId}.`
      };
      motion.status = 'executed';
      motion.executionResult = out;
      return out;
    }

    const reval = this.revalidateCouncilMotion(motion);
    motion.costSM = reval.costSM;
    motion.executable = reval.executable;
    motion.blockedReason = reval.blockedReason;
    motion.validatorCheck = reval.validatorCheck;

    if (!reval.executable) {
      const failStatus = reval.status === 'duplicate' ? 'duplicate' : 'rejected';
      const failOut = {
        ok: false,
        status: failStatus,
        duplicate: failStatus === 'duplicate',
        reason: reval.blockedReason || 'Preconditions are no longer satisfied.',
        message: reval.blockedReason || 'Preconditions are no longer satisfied.'
      };
      motion.status = failStatus;
      motion.executionResult = failOut;
      return failOut;
    }

    const cmdResult = this.sim.enqueueCommand(motion.command);
    const resolved = this.sim.getCommandResult(cmdResult?.commandId) || cmdResult || this.sim.getLastCommandResult();

    // Update motion state post-execution so UI reflects the new live state
    const postReval = this.revalidateCouncilMotion(motion);
    motion.executable = postReval.executable;
    motion.blockedReason = postReval.blockedReason;

    if (!resolved) {
      const failOut = {
        ok: false,
        status: 'rejected',
        reason: reval.blockedReason || 'Command could not be processed.',
        message: reval.blockedReason || 'Command could not be processed.'
      };
      motion.status = 'rejected';
      motion.executionResult = failOut;
      return failOut;
    }

    const finalOut = {
      ok: Boolean(resolved.ok),
      status: resolved.status || (resolved.ok ? 'executed' : 'rejected'),
      commandId: resolved.commandId,
      duplicate: Boolean(resolved.duplicate),
      queued: Boolean(resolved.queued),
      reason: resolved.reason || reval.blockedReason || null,
      message: resolved.message || reval.blockedReason || motion.label
    };
    motion.commandId = resolved.commandId || null;
    motion.status = finalOut.status;
    motion.executionResult = finalOut;
    return finalOut;
  }

  /**
   * Multi-NPC War Council Group Parley: queries 2-5 advisors on one strategic question.
   */
  async conveneWarCouncil(memberIds = ['aliya_jamiyeva', 'cedric_ravenshield', 'lucien_veyne', 'odran_voss'], playerQuestion = '', onAdvisorReady = null) {
    const cleanQ = String(playerQuestion || '').trim() || 'Advise House Garamov on our winter frontier, granary margin, and Valedorn posture.';
    const list = memberIds.slice(0, 5);
    const ordered = new Array(list.length);
    await Promise.all(
      list.map(async (cid, idx) => {
        const ch = this.brain.getCharacter(cid);
        const rec = this.brain.getRecord(cid);
        const out = await generateCognitiveResponse({
          character: ch,
          record: rec,
          simState: this.sim.state,
          stanceId: cid === 'cedric_ravenshield' ? 'black_warrant' : 'sovereign_law',
          topicLabel: 'Blackthorne War Council',
          playerPrompt: cleanQ
        });
        const entry = {
          characterId: ch.id,
          name: ch.name,
          title: ch.title,
          mode: out.mode || 'OFFLINE_FALLBACK',
          reply: out.reply_text || out.text,
          motion: this._finalizeCouncilMotion(this.buildAdvisorCouncilMotion(ch.id, cleanQ))
        };
        ordered[idx] = entry;
        if (typeof onAdvisorReady === 'function') {
          try { onAdvisorReady(entry, ordered.filter(Boolean)); } catch {}
        }
        return entry;
      })
    );
    const responses = ordered.filter(Boolean);
    const rebuttals = generateCouncilCrossRebuttals(this.sim.state, cleanQ, responses);
    this.sim.logChronicle('War Council', `Convened ${responses.length} advisors (${rebuttals.length} cross-rebuttals): "${cleanQ.slice(0, 70)}"`);
    return { question: cleanQ, responses, rebuttals, arbitration: null };
  }

  /**
   * Generate a grounded tactical/political companion whisper anchored to active co-located companions.
   */
  askCoLocatedCompanionWhisper(targetCharId, topicHint = '') {
    const counsel = this.getCompanionInterjection(targetCharId);
    if (!counsel) return null;
    const location = /\b(Frostgate|Blackfen|Veyrmark|Blackthorne)\b/i.exec(String(topicHint || ''))?.[1];
    return location ? { ...counsel, note: 'Regarding ' + location + ': ' + counsel.note } : counsel;

  }

  /**
   * Interactive Compact Writ & Wax-Seal Stamper: routes through EngineCore's authoritative
   * STAMP_FRONTIER_WRIT command so Widow's Notch hard-locks, permits, parties, and causal events stay atomic.
   */
  stampFrontierWrit({ recipientName = 'King Rovan III Envoy', polityId = 'garam', crossingId = 'frostgate', durationDays = 14, tariffPct = 3, grantAccess = true } = {}) {
    const cleanCrossing = resolveLocationId(crossingId);
    const queued = this.sim.enqueueCommand({
      type: 'STAMP_FRONTIER_WRIT',
      recipientName,
      polityId,
      crossingId: cleanCrossing,
      durationDays: Number(durationDays) || 14,
      tariffPct: Number(tariffPct) || 0,
      grantAccess: Boolean(grantAccess)
    });
    if (this.sim.commandQueue.length > 0) {
      this.sim.flushCommandQueue();
    }
    const execRes = this.sim.getCommandResult(queued?.commandId) || this.sim.getLastCommandResult();
    if (!execRes?.ok) {
      return { ok: false, reason: execRes?.reason || execRes?.message || 'Frontier writ rejected.' };
    }
    const latestWrit = this.sim.state.politics.writs?.[0] || null;
    return latestWrit ? { ...latestWrit, ok: true, commandId: execRes.commandId } : { ok: true, commandId: execRes.commandId };
  }

  /**
   * Present a physical Story Card from the right-hand Evidence Table mid-conversation.
   */
  presentEvidenceCard(charId, cardId) {
    const card = STORY_CARDS.find(c => c.id === Number(cardId));
    const character = this.brain.getCharacter(charId);
    if (!card) return null;

    const evidenceKey = `evidence_card_${card.id}`;
    if (this.brain.isTopicResolved(charId, evidenceKey)) {
      return {
        alreadyPresented: true,
        reply: `${character.name} gestures to the already-logged folio: "You already placed ${card.evidenceTag} on the record, Grand Duke. That point stands settled."`,
        record: this.brain.getRecord(charId)
      };
    }

    let dTrust = 4;
    let dStanding = 9;
    let dDeterrence = 3;
    let reply = '';

    if (card.id === 2) {
      dStanding = 14;
      dDeterrence = 6;
      reply = `You lay the authenticated ${card.evidenceTag} across the table. ${character.name} inspects the 121-pillar seal: "Unimpeachable. No crown can claim routine entry across your 565-kilometre frontier."`;
    } else if (card.id === 3) {
      dDeterrence = 15;
      dStanding = 6;
      reply = `Presenting the Black Banner Founding Oath shifts every eye in the room. ${character.name} acknowledges the roster: "One thousand sworn, answering solely to you—no foreign marshal commands them."`;
    } else if (card.id === 4 || card.id === 7) {
      dStanding = 12;
      dTrust = 6;
      reply = `Citing the Law of the Seven Electors and Continental Compact narrows the dispute to hard legal thresholds. ${character.name} nods: "Four of seven Electors confer Recognition—not mere loud speeches in Lion Square."`;
    } else if (card.id === 9) {
      dTrust = 7;
      dStanding = 8;
      reply = `You place the Elyrath & Hollow Crown dossier beside the modern Ashen dispatches. ${character.name} frowns in concentration: "Separating Darius Varkhan's modern legions from Vhalzareth's ancient citadel clears away dangerous confusion."`;
    } else {
      reply = `You present Story Card #${card.id} (${card.evidenceTag}). ${character.name} examines the corroborated record carefully: "Solid evidence—this strengthens House Garamov's standing in our negotiations."`;
    }

    const updated = this.brain.adjustRelations(charId, { trust: dTrust, standing: dStanding, deterrence: dDeterrence }, `Presented ${card.evidenceTag}`);
    this.brain.markTopicResolved(charId, evidenceKey, `Confronted with Story Card #${card.id}: ${card.evidenceTag}.`);
    this.sim.awardSkillXp('archive', 14);

    // Authenticated Story Card evidence strengthens legal case (up to 68) without unilaterally flipping formal Elector vote without formal embassy/legitimacy
    const elector = this.sim.state.politics.electors.find(e => e.characterId === charId);
    if (elector) {
      const cap = elector.leaning === 'eldar_garamov' ? 100 : 68;
      elector.eldarSupport = Math.min(cap, Math.max(elector.eldarSupport, elector.eldarSupport + 6));
    }

    this.sim.logChronicle('Evidence Presented', `Presented Card #${card.id} (${card.evidenceTag}) to ${character.name}.`);
    this.sim.emit('stateChanged', this.sim.state);

    return {
      alreadyPresented: false,
      card,
      reply,
      deltas: { trust: dTrust, standing: dStanding, deterrence: dDeterrence },
      record: updated
    };
  }

  /**
   * Direct evidentiary confrontation mid-parley (enforces Sovereign Law >= 2 distinct verified sources).
   */
  confrontWithEvidence(charId, options = {}) {
    const character = this.brain.getCharacter(charId);
    if (charId === 'cassian_garamov') {
      const res = confrontCassian(this.sim.state, this.sim.graph, {
        approach: options.stance || options.approach || 'private_accountability',
        witnesses: Array.isArray(options.witnessIds) ? options.witnessIds : []
      });
      this.sim.awardSkillXp('espionage', res.confessed ? 14 : 6);
      this.sim.logChronicle('Cassian Confrontation', `${res.confessed ? 'Corroborated confession' : 'Deflected rumor claim'}: ${res.reply}`);
      this.sim.emit('stateChanged', this.sim.state);
      return {
        ok: true,
        character,
        confessed: Boolean(res.confessed),
        stage: res.stage,
        inquiry: res.inquiry,
        evidenceEvaluation: evaluateCassianEvidence(this.sim.state),
        reply: res.reply,
        record: this.brain.getRecord(charId)
      };
    }

    const attached = Array.isArray(options.attachedEvidenceIds) ? options.attachedEvidenceIds : [];
    if (attached.length === 0) {
      return {
        ok: true,
        character,
        confessed: false,
        reply: `${character.name} sets down the unsigned accusation calmly. "Sovereign Law demands verified documents, not court suspicion."`,
        record: this.brain.getRecord(charId)
      };
    }
    const cardRes = this.presentEvidenceCard(charId, attached[0]);
    return {
      ok: true,
      character,
      confessed: false,
      reply: cardRes?.reply || `${character.name} reviews your dossier under Compact law.`,
      record: this.brain.getRecord(charId)
    };
  }
}
