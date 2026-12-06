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

  openParley(charId) {
    const character = this.brain.getCharacter(charId);
    const record = this.brain.getRecord(charId);
    const intro = OPENING_PROSE[charId] || {
      scene: `A formal parley convenes under strict Compact protocol with ${character.name} (${character.title}).`,
      speech: `"Grand Duke Eldar Garamov. ${character.publicStance} State House Garamov's position clearly."`
    };

    const interjection = this.getCompanionInterjection(charId);
    const extendedCards = storyCardBridge.getCardsForEntity(character.name, 4);
    return {
      character,
      record,
      scene: intro.scene,
      speech: intro.speech,
      interjection,
      stances: ROLEPLAY_STANCES,
      availableTopics: this.getAvailableTopics(charId),
      evidenceCards: STORY_CARDS,
      extendedCards
    };
  }

  getCompanionInterjection(charId) {
    if (charId === 'aliya_jamiyeva') {
      return { speaker: 'Steward Garran Holt', note: 'Yearly receipts stand at 137,000 SM against 132,000 SM spending—our 5,000 SM surplus leaves zero room for unbudgeted vanity.' };
    }
    if (charId === 'rovan_iii') {
      return { speaker: 'Serella Garamov', note: 'Remind his envoy gently: geographic inclusion within Garam never makes House Garamov a vassal fief.' };
    }
    if (charId === 'isolde_valemont') {
      return { speaker: 'Cedric Ravenshield', note: 'Her writ assumes you will ride south immediately. Never move the Banner before verifying who holds Blackfen Bridge.' };
    }
    if (charId === 'cassian_garamov') {
      return { speaker: 'Grand Duchess Aliya', note: 'Listen to Cassian\'s intelligence, Eldar, but corroborate every Veiled Court whisper before acting.' };
    }
    return { speaker: 'Grand Duchess Aliya', note: 'Check the Evidence Table on the right—authenticated Story Cards carry decisive legal weight.' };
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

    if (stanceId === 'sovereign_law') {
      dStanding = 8 + regaliaBonus;
      dTrust = p.compactLoyalty > 70 ? 6 : 2;
      moralityDelta = { legality: 5, honour: 2 };
      reply = `${character.name} studies your seal in silence before nodding. "Your citation of written law is exact, Grand Duke. Few lords south of Frostgate still honour ink over steel."`;
    } else if (stanceId === 'black_warrant') {
      dDeterrence = 12;
      dTrust = p.paranoia > 60 ? -4 : 1;
      dStanding = 3;
      moralityDelta = { dread: 6 };
      reply = `The room cools as you invoke the Black Warrant. ${character.name} weighs the silence carefully: "No commander on this continent mistakes eight hundred sworn Banner fighters for a bluff. Your warning is recorded."`;
    } else if (stanceId === 'honour_without_vanity') {
      dTrust = 9;
      dStanding = 5 + regaliaBonus;
      moralityDelta = { honour: 6, mercy: 2 };
      reply = `${character.name}'s posture eases noticeably. "Practical words without courtly boasting—that is the House Garamov I can deal with in winter."`;
    } else if (stanceId === 'archive_evidence') {
      dStanding = 7 + regaliaBonus;
      dTrust = 5;
      moralityDelta = { legality: 4 };
      reply = `${character.name} accepts your request for authenticated verification. "Very well. Let the weighbills, survey sheets, and witness seals decide the matter rather than tavern rumours."`;
    } else {
      // private_candor
      dTrust = p.cynicism > 75 ? 4 : 10;
      moralityDelta = { mercy: 3 };
      reply = `Lowering their voice, ${character.name} drops the ceremonial mask: "${character.hiddenThought}"`;
      this.brain.getRecord(charId).innerThoughtRevealed = true;
    }

    // Apply morality & skill XP
    const m = this.sim.state.morality;
    m.honour = Math.max(-100, Math.min(100, m.honour + (moralityDelta.honour || 0)));
    m.legality = Math.max(-100, Math.min(100, m.legality + (moralityDelta.legality || 0)));
    m.dread = Math.max(-100, Math.min(100, m.dread + (moralityDelta.dread || 0)));
    m.mercy = Math.max(-100, Math.min(100, m.mercy + (moralityDelta.mercy || 0)));
    this.sim.awardSkillXp('diplomacy', 10);

    // If speaking with an Elector, boost their Elector support directly!
    const elector = this.sim.state.politics.electors.find(e => e.characterId === charId);
    if (elector) {
      elector.eldarSupport = Math.min(100, elector.eldarSupport + Math.max(4, Math.round((dTrust + dStanding) * 0.5)));
      if (elector.eldarSupport >= 70) elector.leaning = 'eldar_garamov';
    }

    const updated = this.brain.adjustRelations(charId, { trust: dTrust, standing: dStanding, deterrence: dDeterrence }, `Parley (${stanceId})`);
    this.brain.markTopicResolved(charId, topicId, `Resolved "${topicId.replace('topic_', '')}" via ${stanceId.replace(/_/g, ' ')}.`);
    const packet = buildCognitivePromptPacket({
      character,
      record: updated,
      simState: this.sim.state,
      stanceId,
      topicLabel: topicId.replace('topic_', '').replace(/_/g, ' '),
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
  async submitPlayerMessage(charId, playerText, attachedEvidenceIds = [], stanceId = 'sovereign_law') {
    const cleanText = String(playerText || '').trim();
    if (!cleanText) return null;
    const character = this.brain.getCharacter(charId);
    const record = this.brain.getRecord(charId);

    const attachedEvidence = (attachedEvidenceIds || [])
      .map(cid => STORY_CARDS.find(c => c.id === Number(cid)))
      .filter(Boolean)
      .map(c => `Card #${c.id} (${c.evidenceTag}): ${c.summary}`);

    const aiOut = await generateCognitiveResponse({
      character,
      record,
      simState: this.sim.state,
      graph: this.sim.graph,
      stanceId,
      topicLabel: 'Free-Form Sovereign Parley',
      playerPrompt: cleanText,
      attachedEvidence
    });

    const deltas = aiOut.relationship_deltas || {};
    const clampDelta = (v) => Math.max(-12, Math.min(12, Math.round(Number(v) || 0)));
    const dTrust = clampDelta(deltas.trust);
    const dStanding = clampDelta(deltas.standing);
    const dDeterrence = clampDelta(deltas.deterrence);
    const dRespect = clampDelta(deltas.respect);
    const dLoyalty = clampDelta(deltas.loyalty);
    const dResentment = clampDelta(deltas.resentment);

    const updated = this.brain.adjustRelations(
      charId,
      { trust: dTrust, standing: dStanding, deterrence: dDeterrence, respect: dRespect, loyalty: dLoyalty, resentment: dResentment },
      `Free parley: "${cleanText.slice(0, 48)}"`
    );

    const replyText = aiOut.reply_text || aiOut.text;
    this.brain.recordExchange(charId, {
      playerText: cleanText,
      npcReply: replyText,
      day: (this.sim.state.meta.totalDaysElapsed || 0) + 1,
      episodicWrites: aiOut.memory_writes || []
    });

    const elector = this.sim.state.politics.electors.find(e => e.characterId === charId);
    if (elector && (dTrust + dStanding) > 0) {
      elector.eldarSupport = Math.min(100, elector.eldarSupport + Math.max(1, Math.round((dTrust + dStanding) * 0.4)));
      if (elector.eldarSupport >= 70) elector.leaning = 'eldar_garamov';
    }

    this.sim.awardSkillXp('diplomacy', 8);
    this.sim.logChronicle('Parley', `Free parley with ${character.name} [${aiOut.mode}]: "${cleanText.slice(0, 60)}"`);
    this.sim.emit('stateChanged', this.sim.state);

    return {
      reply: aiOut.reply_text || aiOut.text,
      mode: aiOut.mode || 'OFFLINE_FALLBACK',
      provider: aiOut.provider || 'offline',
      emotionalState: aiOut.emotional_state,
      hiddenThought: aiOut.hidden_thought || '',
      followUpHooks: aiOut.follow_up_hooks || [],
      proposedActions: aiOut.proposed_actions || [],
      deltas: { trust: dTrust, standing: dStanding, deterrence: dDeterrence },
      record: updated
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
          reply: out.reply_text || out.text
        };
      })
    );
    this.sim.logChronicle('War Council', `Convened ${responses.length} advisors: "${cleanQ.slice(0, 70)}"`);
    return { question: cleanQ, responses };
  }

  /**
   * Interactive Compact Writ & Wax-Seal Stamper: grants or revokes Domain frontier transit.
   */
  stampFrontierWrit({ recipientName = 'King Rovan III Envoy', polityId = 'garam', crossingId = 'frostgate', durationDays = 14, tariffPct = 3, grantAccess = true } = {}) {
    const cleanCrossing = resolveLocationId(crossingId);
    if (!this.sim.state.politics.writs) this.sim.state.politics.writs = [];
    const writ = {
      id: `writ_${Date.now()}`,
      recipientName,
      polityId,
      crossingId: cleanCrossing,
      durationDays: Number(durationDays) || 14,
      tariffPct: Number(tariffPct) || 0,
      granted: Boolean(grantAccess),
      issuedDay: this.sim.state.meta.totalDaysElapsed + 1
    };
    this.sim.state.politics.writs.unshift(writ);

    // Update matching courier/party Domain permit directly
    for (const party of this.sim.state.parties) {
      if (party.polityId === polityId) {
        party.hasDomainPermit = Boolean(grantAccess);
      }
    }
    this.sim.enqueueCommand({
      type: 'FREE_TEXT_DECREE',
      text: grantAccess
        ? `Stamped Black Seal Entry Writ for ${recipientName} via ${cleanCrossing} (${durationDays}d, ${tariffPct}% toll).`
        : `Sealed Closed-Frontier Denial against ${recipientName} at ${cleanCrossing} under the Garamov Compact.`
    });
    return writ;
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

    const elector = this.sim.state.politics.electors.find(e => e.characterId === charId);
    if (elector) {
      elector.eldarSupport = Math.min(100, elector.eldarSupport + 8);
      if (elector.eldarSupport >= 70) elector.leaning = 'eldar_garamov';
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
