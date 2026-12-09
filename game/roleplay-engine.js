/**
 * Module 5.2 & Stage 4: Literary Legal-Political CRPG Stage (Suzerain / Pentiment Style)
 * 3-Column Dialogue Engine:
 *   - 5 Roleplay Stances: Sovereign Law, Black Warrant, Honour Without Vanity, Archive & Evidence, Private Candor
 *   - Live Companion Interjections (Aliya, Cedric, Serella, Cassian)
 *   - Interactive Evidence & 10-Story-Card Table to confront NPCs mid-parley
 *   - Strict Anti-Loop Topic Registry: once a topic or evidence confrontation is resolved, it never repeats verbatim
 */

import { STORY_CARDS, resolveLocationId } from './canon-data.js';
import { CognitiveNPCBrain } from './npc-brain.js';
import { buildCognitivePromptPacket, synthesizeOfflineDialogue, generateCognitiveResponse } from './gemini-bridge.js';
import { storyCardBridge } from './story-card-bridge.js';
import { evaluateProposedAIActions, confirmProposedAIAction } from './ai-action-validator.js';

export const ROLEPLAY_STANCES = [
  { id: 'sovereign_law', label: 'Sovereign Law', desc: 'Cite the Garamov Compact, written charters, and formal jurisdiction.' },
  { id: 'black_warrant', label: 'Black Warrant', desc: 'Speak with cold military deterrence backed by the 1,000 sworn Banner.' },
  { id: 'honour_without_vanity', label: 'Honour Without Vanity', desc: 'Ground the parley in duty, restraint, and verifiable deeds.' },
  { id: 'archive_evidence', label: 'Archive & Evidence', desc: 'Demand corroboration, sealed ledgers, and authenticated records.' },
  { id: 'private_candor', label: 'Private Candor', desc: 'Set aside court protocol to test personal motive and trust.' }
];

const OPENING_PROSE = {
  aliya_jamiyeva: {
    scene: 'The High Ledger Room above Blackthorne Ward smells of cedar ink and hearth peat. Grand Duchess Aliya sets aside the Goldmere grain weighbills as you step from the snow-dusted parapet.',
    speech: '"Our granaries hold nineteen hundred tonnes, Eldar—enough for sixteen weeks at full ration, not a full northern winter. Before you answer any seal from Valedorn, tell me how we keep Frostgate Exchange Yard moving."'
  },
  cedric_ravenshield: {
    scene: 'At the Black Banner Bastion, Cedric Ravenshield lays five wax-coded company slates across the oak war-table. Outside, snow curls along the crenellations.',
    speech: '"Four hundred twenty sworn blades can ride in twenty-four hours, Eldar; six hundred fifty in seventy-two; the full eight hundred field billets in seven days. Tell me our doctrine before the southern couriers reach the Outer Hall."'
  },
  serella_garamov: {
    scene: 'Serella Garamov closes the iron-bound Dynastic Register beside the hearth, her eyes sharp on the unsealed southern letters resting on the desk.',
    speech: '"King Aldric III is dead, and half the continent already speaks as though your seat belongs in Isolde\'s hall. Our Compact copy is authenticated—let no one draft your choices by rumour."'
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
    const intro = OPENING_PROSE[charId] || {
      scene: `${character.title} meets you under Compact protocol. ${character.openerAction || ''}`.trim(),
      speech: `${character.openerAction ? character.openerAction + ' ' : ''}"${character.openerLine || character.publicStance}"`
    };

    const interjection = this.getCompanionInterjection(charId, character);
    const extendedCards = storyCardBridge.getCardsForEntity(character.name, 4);
    const directedRelation = this.brain.getDirectedState(charId, 'eldar_garamov');
    const agentProfile = this.sim.state.livingRealm?.npcAgents?.[charId] || null;
    const epistemicView = this.brain.getEpistemicBoundary(charId);
    const salientMemories = this.brain.getTopSalientMemories(charId, 5);
    return {
      character,
      record,
      directedRelation,
      agentProfile,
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
      aliya_jamiyeva: { speaker: 'Steward Garran Holt', note: 'Yearly receipts stand at 137,000 SM against 132,000 SM spending—our 5,000 SM surplus leaves zero room for unbudgeted vanity.' },
      rovan_iii: { speaker: 'Serella Garamov', note: 'Remind his envoy gently: geographic inclusion within Garam never makes House Garamov a vassal fief.' },
      isolde_valemont: { speaker: 'Cedric Ravenshield', note: 'Her writ assumes you will ride south immediately. Never move the Banner before verifying who holds Blackfen Bridge.' },
      cassian_garamov: { speaker: 'Grand Duchess Aliya', note: 'Listen to Cassian\'s intelligence, Eldar, but corroborate every Veiled Court whisper before acting.' },
      edric_aldricson: { speaker: 'Serella Garamov', note: 'Prince Edric carries Aldric III\'s legitimate name—yet ask cleanly whether his western captains obey him or Cedric Ashbourne.' },
      roderic_vael: { speaker: 'Cedric Ravenshield', note: 'Roderic respects only pike ratios and closed flanks. Never speak vague threats where steel can back them up.' },
      maerwynn_solmere: { speaker: 'Lady Ysabet Marlowe', note: 'Her elder Solmere charter predates two royal seals—let Blackthorne\'s archive clerk weigh every wax stamp.' },
      veyra_sorn: { speaker: 'Master Lucien Veyne', note: 'Every sack of spoiled wheat north of Blackfen puts twenty more angry villagers behind the Ashen Voice.' },
      vhalzareth: { speaker: 'Master Odran Voss', note: 'Speak carefully: Vhalzareth exploits divided southern kings far faster than border patrols.' },
      pale_marshal: { speaker: 'Cedric Ravenshield', note: 'Note every route name he lets slip—his strength lies in ambush logistics, never open fair ground.' },
      darius_varkhan: { speaker: 'Master Lucien Veyne', note: 'Remember: Aurevannis builds roads and tax bureaus, completely separate from Vhalzareth\'s eastern wastes.' }
    };
    if (custom[charId]) return custom[charId];
    if (ch?.polityId === 'garamov_domain') {
      return { speaker: 'Serella Garamov', note: `${ch.name} answers to your Black Hawthorne household roll; bind any order cleanly to ${(ch.vocabulary || 'domain duty').split(',')[0].trim()}.` };
    }
    if (ch?.role === 'elector') {
      return { speaker: 'Grand Duchess Aliya', note: `${ch.name} holds one of the Seven Elector hands (${ch.toneTag || 'Elector'})—weigh their fear cleanly: ${ch.fears || 'stability'}.` };
    }
    if (ch?.role === 'champion') {
      return { speaker: 'Ser Kael Draven', note: `${ch.name} tests steel and nerve before words; watch their ${(ch.vocabulary || 'pride').split(',')[0].trim()}.` };
    }
    return { speaker: 'Master Odran Voss', note: `Keep an eye on ${ch?.name}'s main lever—${ch?.fears || 'their political rivals'}. Story Card evidence carries weight.` };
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
      // private_candor
      dTrust = p.cynicism > 75 ? 4 : 10;
      moralityDelta = { mercy: 3 };
      reply = `*Lowering their voice far below any scribe's earshot, ${character.name} drops courtly guard:* "${character.hiddenThought}"`;
      this.brain.getRecord(charId).innerThoughtRevealed = true;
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
    if (elector && (dTrust + dStanding) > 0) {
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
      rankedMemories,
      baselineReply: reply
    });
    const bridgeOut = synthesizeOfflineDialogue(packet);
    const enrichedReply = bridgeOut?.reply_text || reply;
    this.sim.logChronicle('Parley', `Spoke with ${character.name} (${stanceId.replace(/_/g, ' ')}): Trust ${updated.trust}, Standing ${updated.standing}.`);
    this.sim.emit('stateChanged', this.sim.state);

    return {
      reply: enrichedReply,
      mode: bridgeOut?.mode || 'OFFLINE_FALLBACK',
      followUpHooks: bridgeOut?.follow_up_hooks || [],
      deltas: { trust: dTrust, standing: dStanding, deterrence: dDeterrence },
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

    const attachedEvidence = (attachedEvidenceIds || [])
      .map(cid => STORY_CARDS.find(c => c.id === Number(cid)))
      .filter(Boolean)
      .map(c => `Card #${c.id} (${c.evidenceTag}): ${c.summary}`);

    const rankedMemories = this.brain.getRelevantMemories(charId, cleanText, 5);
    const aiOut = await generateCognitiveResponse({
      character,
      record,
      simState: this.sim.state,
      graph: this.sim.graph,
      stanceId,
      topicLabel: options.topicLabel || 'Free-Form Sovereign Parley',
      playerPrompt: cleanText,
      rpMode,
      variationSeed,
      attachedEvidence,
      rankedMemories,
      allowOfflineFallback: Boolean(options.allowOfflineFallback)
    });

    if (aiOut?.error) {
      return {
        error: true,
        errorCode: aiOut.errorCode || 503,
        errorMessage: aiOut.errorMessage || 'Upstream AI provider unavailable.',
        mode: 'LIVE_ERROR'
      };
    }

    const deltas = aiOut.relationship_deltas || {};
    const clampDelta = (v) => Math.max(-12, Math.min(12, Math.round(Number(v) || 0)));

    // Anti-farming & diminishing returns guard: empty continuations, trivial greetings,
    // and recycled duplicate prompts do not farm unlimited diplomacy XP or trust.
    const normalizedPromptKey = cleanText.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    const isTrivialGreeting = Boolean(options.allowEmptyContinue)
      || normalizedPromptKey.length < 4
      || /^(hi|hey|hello|greetings|good day|good morning|good evening|well met|hail|yes|no|ok|okay|continue|wait|nods|silence|pauses for another angle)$/.test(normalizedPromptKey);

    if (!Array.isArray(record.recentPromptKeys)) record.recentPromptKeys = [];
    const isDuplicatePrompt = Boolean(normalizedPromptKey && record.recentPromptKeys.includes(normalizedPromptKey));
    const currentDay = (this.sim.state.meta.totalDaysElapsed || 0) + 1;
    if (record.lastParleyXpDay !== currentDay) {
      record.lastParleyXpDay = currentDay;
      record.meaningfulParleyCountToday = 0;
    }

    let deltaScale = 1.0;
    let xpAward = 8;
    if (isTrivialGreeting || isDuplicatePrompt) {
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
      // Negative consequences (insults/threats/breaches) still apply; only positive farming is dampened
      return clamped > 0 ? Math.round(clamped * deltaScale) : clamped;
    };

    const dTrust = scalePos(deltas.trust);
    const dStanding = scalePos(deltas.standing);
    const dDeterrence = scalePos(deltas.deterrence);
    const dRespect = scalePos(deltas.respect);
    const dLoyalty = scalePos(deltas.loyalty);
    const dResentment = clampDelta(deltas.resentment);

    const updated = (dTrust || dStanding || dDeterrence || dRespect || dLoyalty || dResentment)
      ? this.brain.adjustRelations(
          charId,
          { trust: dTrust, standing: dStanding, deterrence: dDeterrence, respect: dRespect, loyalty: dLoyalty, resentment: dResentment },
          `Free parley: "${cleanText.slice(0, 48)}"`
        )
      : record;

    const replyText = aiOut.reply_text || aiOut.text;
    this.brain.recordExchange(charId, {
      playerText: cleanText,
      npcReply: replyText,
      day: currentDay,
      episodicWrites: aiOut.memory_writes || []
    });

    // Casual free-form chat warms personal trust & political sympathy (capped at 68) — NEVER auto-grants formal Elector endorsement!
    const elector = this.sim.state.politics.electors.find(e => e.characterId === charId);
    if (elector && (dTrust + dStanding) > 0 && deltaScale > 0) {
      const cap = elector.leaning === 'eldar_garamov' ? 100 : 68;
      const sympathyGain = Math.min(3, Math.max(1, Math.round((dTrust + dStanding) * 0.25)));
      elector.eldarSupport = Math.min(cap, Math.max(elector.eldarSupport, elector.eldarSupport + sympathyGain));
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
      emotionalState: aiOut.emotional_state,
      hiddenThought: aiOut.hidden_thought || '',
      followUpHooks: aiOut.follow_up_hooks || [],
      proposedActions: aiOut.proposed_actions || [],
      evaluatedProposals: evaluatedProposals.proposals,
      proposalSummary: evaluatedProposals,
      xpAwarded: xpAward,
      diminishedReturn: deltaScale < 1,
      deltas: { trust: dTrust, standing: dStanding, deterrence: dDeterrence },
      record: updated
    };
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
    const s = this.sim?.state || {};
    const q = String(question || '').toLowerCase();
    const granary = s.economy?.granary || {};
    const grainSurplus = (granary.storedT || 0) - (granary.winterNeedT || 5500);
    const bb = s.logistics?.blackBanner || {};
    const unresolvedAnomaly = (s.intelligence?.anomalies || []).find(a => !a.resolved);
    const undecidedElector = (s.politics?.electors || []).find(e => e.backing !== 'eldar' && e.characterId);

    if (characterId === 'cedric_ravenshield') {
      if ((bb.mobilizedStrength || 200) < 420 || q.includes('banner') || q.includes('muster') || q.includes('siege') || q.includes('valedorn')) {
        return {
          id: 'motion_cedric_muster',
          label: 'Muster 24h Black Banner Cadre (420 Arms)',
          summary: 'Raises Blackthorne active readiness from 200 to 420 sworn arms within 24 hours.',
          costSM: 0,
          command: { type: 'MUSTER_BANNER', targetTier: '24h' }
        };
      }
      return {
        id: 'motion_cedric_iron',
        label: 'Requisition 120t Northern Iron Stock',
        summary: 'Secures forge-grade iron for lance tips, brigandines, and Frostgate bolts.',
        costSM: 1800,
        command: { type: 'BUY_IRON_STOCK', tons: 120 }
      };
    }

    if (characterId === 'aliya_jamiyeva') {
      if (grainSurplus < 800 || q.includes('grain') || q.includes('winter') || q.includes('granary')) {
        return {
          id: 'motion_aliya_grain',
          label: 'Contract 400t Ordel River Winter Grain',
          summary: 'Adds 400t to Blackthorne Reserve Granaries before winter snow closes the roads.',
          costSM: 2400,
          command: { type: 'IMPORT_GRAIN', tons: 400 }
        };
      }
      return {
        id: 'motion_aliya_frontier',
        label: 'Enforce Strict Frostgate Domain Permit Seal',
        summary: 'Toggles sovereign Garamov permit enforcement along the 565 km border.',
        costSM: 0,
        command: { type: 'TOGGLE_DOMAIN_PERMIT', polityId: 'garam' }
      };
    }

    if (characterId === 'lucien_veyne') {
      if (unresolvedAnomaly) {
        return {
          id: 'motion_lucien_anomaly',
          label: `Audit Intelligence Anomaly: ${unresolvedAnomaly.title || 'Ledger Discrepancy'}`,
          summary: 'Orders the Chancery to formally inspect and log this suspected Veiled Court trace.',
          costSM: 0,
          command: { type: 'RESOLVE_ANOMALY', anomalyId: unresolvedAnomaly.id, resolution: 'archive_for_leverage' }
        };
      }
      return {
        id: 'motion_lucien_parley',
        label: `Open Private Parley with ${undecidedElector?.name || 'High Chancery Envoy'}`,
        summary: 'Opens direct 3-column diplomatic parley to build Elector recognition toward 4/7.',
        costSM: 0,
        command: { type: 'OPEN_PARLEY', characterId: undecidedElector?.characterId || 'rovan_iii' }
      };
    }

    if (characterId === 'odran_voss') {
      return {
        id: 'motion_odran_iron',
        label: 'Purchase 100t Timber & Iron Depot Stock',
        summary: 'Bolsters frontier workshops and siege-engine readiness at Frostgate.',
        costSM: 1500,
        command: { type: 'BUY_IRON_STOCK', tons: 100 }
      };
    }

    return {
      id: `motion_${characterId}_parley`,
      label: `Confer Directly with ${undecidedElector?.name || 'Electoral Envoy'}`,
      summary: 'Opens direct diplomatic parley to advance House Garamov standing.',
      costSM: 0,
      command: { type: 'OPEN_PARLEY', characterId: undecidedElector?.characterId || 'corwin_valedorn' }
    };
  }

  /**
   * Multi-NPC War Council Group Parley: queries 2-5 advisors on one strategic question.
   */
  async conveneWarCouncil(memberIds = ['aliya_jamiyeva', 'cedric_ravenshield', 'lucien_veyne', 'odran_voss'], playerQuestion = '') {
    const cleanQ = String(playerQuestion || '').trim() || 'Advise House Garamov on our winter frontier, granary margin, and Valedorn posture.';
    const responses = await Promise.all(
      memberIds.slice(0, 5).map(async (cid) => {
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
        return {
          characterId: ch.id,
          name: ch.name,
          title: ch.title,
          mode: out.mode || 'OFFLINE_FALLBACK',
          reply: out.reply_text || out.text,
          motion: this.buildAdvisorCouncilMotion(ch.id, cleanQ)
        };
      })
    );
    this.sim.logChronicle('War Council', `Convened ${responses.length} advisors: "${cleanQ.slice(0, 70)}"`);
    return { question: cleanQ, responses };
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
}
