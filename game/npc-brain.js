/**
 * Module 5.1 & Stage 4 (v2.1): Cognitive NPC Engine (138 Canonical/Regional Profiles + Supplemental Profiles · 7 Axes · 3-Tier Memory)
 * Zero external API keys required for deterministic offline play; seamlessly pairs
 * with live multi-provider AI when running locally.
 *   - Supports all 126 Canonical Characters + 12 Regional Leaders (138 canonical cognitive NPCs), plus separately registered supplemental profiles
 *   - Isolated Per-NPC 3-Tier Memory:
 *       1. Short-Term Buffer (last 8 verbatim exchanges)
 *       2. Episodic Promise, Grievance & Event Ledger (promises, deadlines, betrayals, evidence)
 *       3. Long-Term Rolling Summary & Consolidated Semantic Beliefs
 *   - 7-Axis Relationships: trust, standing, deterrence, respect, loyalty, affection, resentment
 *   - Anti-Loop Topic Registry so resolved conversations never repeat verbatim
 */

import { dialogueConceptTerms } from './dialogue-runtime.js';
import { embedDialogueText, embeddingSimilarity, cachedMemoryEmbedding } from './dialogue-embeddings.js';
import { ALL_COGNITIVE_NPCS, SUPPLEMENTAL_COGNITIVE_NPCS, getFullCharacterProfile } from './npc-dossiers.js';
const COGNITIVE_NPCS = [...ALL_COGNITIVE_NPCS, ...SUPPLEMENTAL_COGNITIVE_NPCS];
import { CANON_SETTLEMENTS, POLITIES, POLITY_STEWARD_PORTRAITS } from './canon-data.js';
import { selectTerritorialStatus } from './territorial-engine.js';
import {
  recordDirectedRelationshipDelta,
  writeNpcEpisodicMemory,
  getDirectedRelationship,
  getNpcEpistemicView,
  isNpcMemoryVisible
} from './living-realm.js';

import { VANE_GARAMOV_CHARACTER, ensurePersistentNpcMemories } from './persistent-npc-memory.js';
import { getCharacterLiteraryProfile } from './character-literary-canon.js';

export function buildLocalAuthorityCharacter(charId, simState = null) {
  if (!charId || !String(charId).startsWith('steward_')) return null;
  const settlementId = String(charId).slice('steward_'.length);
  const settlement = CANON_SETTLEMENTS.find(s => s.id === settlementId);
  if (!settlement) return null;
  const terr = simState ? selectTerritorialStatus(simState, settlementId) : null;
  const liveOwnerId = terr?.legalOwnerId || settlement.polityId;
  const liveControllerId = terr?.controllerId || liveOwnerId;
  const liveGarrison = Math.round(terr?.garrisonStrength ?? settlement.garrison ?? 0);
  const isDomainControlled = liveControllerId === 'garamov_domain' || liveOwnerId === 'garamov_domain';
  const pol = POLITIES.find(p => p.id === liveOwnerId) || POLITIES[0];
  const controllerPol = POLITIES.find(p => p.id === liveControllerId) || pol;
  const gov = simState?.livingRealm?.governedContinent?.settlementGovernance?.[settlementId] || null;
  const titleRole = terr?.isOccupied
    ? `Military Castellan (${controllerPol.shortName || controllerPol.name})`
    : (gov?.authority?.title || (isDomainControlled || settlement.isDomainInterior ? 'Domain Warden-Reeve' : 'Resident Steward'));
  const displayName = `${titleRole} of ${settlement.name}`;
  const activeCrisis = (gov?.activeCrises || []).find(c => c.status === 'active') || null;
  const granaryPct = Math.round(gov?.infrastructure?.granaryConditionPct ?? 78);
  const roadPct = Math.round(gov?.infrastructure?.roadRepairPct ?? 76);
  const opener = terr?.isOccupied
    ? `Your Grace, ${settlement.name} stands under temporary military occupation by ${controllerPol.name} (legal sovereignty still recorded to ${pol.name}). Garrison strength holds at ${liveGarrison.toLocaleString()} and granaries at ${granaryPct}%.`
    : (activeCrisis
        ? `Your Grace, ${settlement.name} stands at its post under ${pol.name}, though ${activeCrisis.title.toLowerCase()} presses our ledger (${activeCrisis.source}). Our granaries hold at ${granaryPct}% and roads at ${roadPct}%.`
        : `Your Grace, ${settlement.name} holds orderly watch under ${pol.name}. Granary reserves stand at ${granaryPct}% and approach roads at ${roadPct}%; the station ledger is open to inspection.`);
  return {
    id: charId,
    name: displayName,
    title: `${titleRole} · ${controllerPol.shortName || controllerPol.name}`,
    role: 'local_steward',
    polityId: liveControllerId,
    legalOwnerPolityId: liveOwnerId,
    isOccupied: Boolean(terr?.isOccupied),
    locationId: settlement.id,
    isLocalAuthority: true,
    settlementId: settlement.id,
    art: POLITY_STEWARD_PORTRAITS[liveControllerId] || POLITY_STEWARD_PORTRAITS[liveOwnerId] || POLITY_STEWARD_PORTRAITS.valedorn,
    gender: 'neutral',
    personality: {
      honour: isDomainControlled ? 82 : 66,
      ambition: 34,
      paranoia: settlement.closedFrontier || terr?.isOccupied ? 58 : 38,
      mercy: 64,
      pragmatism: 84
    },
    initialRelation: {
      trust: isDomainControlled ? 78 : 54,
      standing: isDomainControlled ? 82 : 55,
      deterrence: 68,
      respect: 86,
      loyalty: isDomainControlled ? 84 : 46,
      affection: 45,
      resentment: 8
    },
    voice: `Measured, practical ${controllerPol.shortName || controllerPol.name} civic official focused on local granary weights, bridge maintenance, watch rotations, and lawful writ compliance.`,
    openingSpeech: opener,
    bio: `Lawful resident ${titleRole.toLowerCase()} stationed at ${settlement.name} (${settlement.kind}, pop. ${settlement.population.toLocaleString()}, live garrison ${liveGarrison.toLocaleString()}) under ${pol.name}${terr?.isOccupied ? ` (temporarily occupied by ${controllerPol.name})` : ''}.`,
    knownTopics: ['local_conditions', 'granary_audit', 'corridor_security', 'regional_rumors']
  };
}

export class CognitiveNPCBrain {
  constructor(simState) {
    this.state = simState;
    this.ensureInitialized();
  }

  ensureInitialized() {
    if (!this.state.npcMemories) this.state.npcMemories = {};
    if (!this.state.resolvedTopics) this.state.resolvedTopics = {};

    for (const c of COGNITIVE_NPCS) {
      if (!this.state.npcMemories[c.id]) {
        const initRel = c.initialRelation || { trust: 50, standing: 50, deterrence: 50 };
        this.state.npcMemories[c.id] = {
          id: c.id,
          trust: initRel.trust,
          standing: initRel.standing,
          deterrence: initRel.deterrence,
          respect: initRel.respect ?? Math.round((initRel.trust + initRel.standing) * 0.5),
          loyalty: initRel.loyalty ?? (c.polityId === 'garamov_domain' ? 78 : 42),
          affection: initRel.affection ?? (c.id === 'aliya_jamiyeva' ? 86 : 45),
          fear: initRel.fear ?? Math.round((initRel.deterrence ?? 50) * 0.5),
          resentment: initRel.resentment ?? 8,
          opinionModifiers: [
            { label: 'Garamov Compact Standing', value: c.polityId === 'garamov_domain' ? 20 : 8, decayPerMonth: 0 }
          ],
          memories: [
            this._buildInitialMemoryLine(c)
          ],
          shortTerm: [],
          episodic: [],
          semanticMemories: [],
          archiveLog: [],
          archiveIndex: {},
          longTermSummary: '',
          turnCount: 0,
          innerThoughtRevealed: false,
          leverageHook: c.id === 'cassian_garamov' ? { strength: 'Weak', detail: 'Veiled Court correspondence' } : null
        };
      } else {
        const rec = this.state.npcMemories[c.id];
        if (!Array.isArray(rec.shortTerm)) rec.shortTerm = [];
        if (!Array.isArray(rec.episodic)) rec.episodic = [];
        if (!Array.isArray(rec.semanticMemories)) rec.semanticMemories = [];
        if (!Array.isArray(rec.archiveLog)) rec.archiveLog = [];
        if (!rec.archiveIndex || typeof rec.archiveIndex !== 'object' || Array.isArray(rec.archiveIndex)) {
          rec.archiveIndex = {};
        }
        if (typeof rec.longTermSummary !== 'string') rec.longTermSummary = '';
        if (typeof rec.turnCount !== 'number') rec.turnCount = 0;
        if (rec.respect == null) rec.respect = rec.standing ?? 50;
        if (rec.loyalty == null) rec.loyalty = 50;
        if (rec.affection == null) rec.affection = 45;
        if (rec.fear == null) rec.fear = Math.round((rec.deterrence ?? 50) * 0.5);
        if (rec.resentment == null) rec.resentment = 10;
      }
      if (c.id === 'togrul_garamov') {
        // Canonical directed loyalty to Eldar is immutable, including migrated save memories.
        this.state.npcMemories[c.id].loyalty = 100;
      }
      if (!this.state.resolvedTopics[c.id]) {
        this.state.resolvedTopics[c.id] = [];
      }
    }
  }

  _buildInitialMemoryLine(character) {
    if (character?.id === 'togrul_garamov') {
      return 'Younger full brother of Eldar Garamov; household champion with exclusive personal loyalty to Eldar. Not a Black Banner member, officer or commander.';
    }
    const polityId = character?.polityId || '';
    const locationId = character?.locationId || '';
    const currentDay = (this.state?.meta?.totalDaysElapsed || 0) + 1;
    if (polityId === 'garamov_domain') {
      return 'Sworn to House Garamov at Blackthorne Keep.';
    }
    if (polityId === 'valedorn' || locationId === 'valedorn_city' || locationId === 'valedorn') {
      return 'Present in Valedorn at Dawn Watch as palace bells toll the death of King Aldric III.';
    }
    if (currentDay >= 4) {
      return 'Received courier reports of King Aldric III\'s death in Valedorn.';
    }
    const seatLabel = locationId ? locationId.replace(/_/g, ' ') : 'their regional seat';
    return `Standing late-autumn watch at ${seatLabel}; awaiting sealed couriers from Valedorn.`;
  }

  _normalizeArchiveToken(raw) {
    let t = String(raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (t.length >= 6 && t.endsWith('ies')) t = `${t.slice(0, -3)}y`;
    else if (t.length >= 6 && t.endsWith('ing')) t = t.slice(0, -3);
    else if (t.length >= 5 && t.endsWith('ed')) t = t.slice(0, -2);
    else if (t.length >= 5 && /(?:sh|ch|x|z|ss|o)es$/.test(t)) t = t.slice(0, -2);
    else if (t.length >= 4 && t.endsWith('s') && !t.endsWith('ss')) t = t.slice(0, -1);
    return t;
  }

  _isSecretMemoryAllowed(m, charId, knownSecretIds, currentDay = null) {
    return isNpcMemoryVisible(this.state, charId, m, knownSecretIds, currentDay);
  }

  _indexArchiveTurn(rec, idx, entry) {
    if (!rec.archiveIndex || typeof rec.archiveIndex !== 'object' || Array.isArray(rec.archiveIndex)) {
      rec.archiveIndex = {};
    }
    if (!rec.archiveStemIndex || typeof rec.archiveStemIndex !== 'object' || Array.isArray(rec.archiveStemIndex)) {
      rec.archiveStemIndex = {};
    }
    const tokens = new Set(
      `${entry.player || ''} ${entry.npc || ''}`
        .toLowerCase()
        .split(/\W+/)
        .filter(w => w.length >= 3)
    );
    for (const tok of tokens) {
      if (!Array.isArray(rec.archiveIndex[tok])) {
        rec.archiveIndex[tok] = [];
      }
      const list = rec.archiveIndex[tok];
      if (list[list.length - 1] !== idx) {
        list.push(idx);
      }
      const stem = this._normalizeArchiveToken(tok);
      if (stem.length >= 3) {
        if (!Array.isArray(rec.archiveStemIndex[stem])) {
          rec.archiveStemIndex[stem] = [];
        }
        const sList = rec.archiveStemIndex[stem];
        if (sList[sList.length - 1] !== idx) {
          sList.push(idx);
        }
      }
    }
  }

  _ensureArchiveIndex(rec) {
    if (!rec.archiveIndex || typeof rec.archiveIndex !== 'object' || Array.isArray(rec.archiveIndex)) {
      rec.archiveIndex = {};
    }
    if (!rec.archiveStemIndex || typeof rec.archiveStemIndex !== 'object' || Array.isArray(rec.archiveStemIndex)) {
      rec.archiveStemIndex = {};
    }
    const logLen = Array.isArray(rec.archiveLog) ? rec.archiveLog.length : 0;
    if (logLen > 0 && (rec._archiveIndexedCount !== logLen || Object.keys(rec.archiveStemIndex).length === 0)) {
      rec.archiveIndex = {};
      rec.archiveStemIndex = {};
      for (let i = 0; i < logLen; i++) {
        this._indexArchiveTurn(rec, i, rec.archiveLog[i]);
      }
      rec._archiveIndexedCount = logLen;
    }
    return { exact: rec.archiveIndex, stem: rec.archiveStemIndex };
  }

  getCharacter(charId) {
    if (charId === 'vane_garamov') {
      return {
        ...VANE_GARAMOV_CHARACTER,
        personality: { ...VANE_GARAMOV_CHARACTER.personality },
        initialRelation: { ...VANE_GARAMOV_CHARACTER.initialRelation },
        literaryProfile: getCharacterLiteraryProfile('vane_garamov')
      };
    }
    if (charId && String(charId).startsWith('steward_')) {
      const localAuth = buildLocalAuthorityCharacter(charId, this.state);
      if (localAuth) return localAuth;
    }
    const base = COGNITIVE_NPCS.find(c => c.id === charId) || COGNITIVE_NPCS[1];
    return getFullCharacterProfile(base, this.state);
  }

  getAllCharacters() {
    return COGNITIVE_NPCS.map(c => getFullCharacterProfile(c, this.state));
  }

  getRecord(charId) {
    this.ensureInitialized();
    if (charId === 'vane_garamov') {
      ensurePersistentNpcMemories(this.state);
      if (!this.state.npcMemories.vane_garamov) {
        const initRel = VANE_GARAMOV_CHARACTER.initialRelation;
        this.state.npcMemories.vane_garamov = {
          trust: initRel.trust,
          standing: initRel.standing,
          deterrence: initRel.deterrence,
          respect: initRel.respect,
          loyalty: initRel.loyalty,
          affection: initRel.affection,
          fear: 12,
          resentment: initRel.resentment,
          opinionModifiers: [{ label: 'House Garamov Kinship', value: 25, decayPerMonth: 0 }],
          memories: ['Senior House elder residing privately within Blackthorne Keep household.'],
          shortTerm: [],
          episodic: [],
          semanticMemories: [],
          archiveLog: [],
          archiveIndex: {},
          longTermSummary: '',
          turnCount: 0,
          innerThoughtRevealed: false,
          leverageHook: null
        };
      }
      return this.state.npcMemories.vane_garamov;
    }
    if (charId && String(charId).startsWith('steward_')) {
      if (!this.state.npcMemories[charId]) {
        const localAuth = buildLocalAuthorityCharacter(charId, this.state);
        const initRel = localAuth?.initialRelation || { trust: 55, standing: 55, deterrence: 65, respect: 80, loyalty: 55, affection: 45, resentment: 8 };
        this.state.npcMemories[charId] = {
          id: charId,
          trust: initRel.trust,
          standing: initRel.standing,
          deterrence: initRel.deterrence,
          respect: initRel.respect,
          loyalty: initRel.loyalty,
          affection: initRel.affection,
          fear: 18,
          resentment: initRel.resentment,
          opinionModifiers: [{ label: 'Lawful Station Duty', value: 12, decayPerMonth: 0 }],
          memories: [`Stationed on active civic duty at ${(localAuth?.settlementId || 'station').replace(/_/g, ' ')}.`],
          shortTerm: [],
          episodic: [],
          semanticMemories: [],
          archiveLog: [],
          archiveIndex: {},
          longTermSummary: '',
          turnCount: 0,
          innerThoughtRevealed: false,
          leverageHook: null
        };
      }
      return this.state.npcMemories[charId];
    }
    return this.state.npcMemories[charId] || this.state.npcMemories.aliya_jamiyeva;
  }

  isTopicResolved(charId, topicKey) {
    this.ensureInitialized();
    return (this.state.resolvedTopics[charId] || []).includes(topicKey);
  }

  markTopicResolved(charId, topicKey, memoryLine) {
    this.ensureInitialized();
    if (!this.state.resolvedTopics[charId]) this.state.resolvedTopics[charId] = [];
    if (!this.state.resolvedTopics[charId].includes(topicKey)) {
      this.state.resolvedTopics[charId].push(topicKey);
    }
    if (memoryLine) {
      const rec = this.getRecord(charId);
      rec.memories.unshift(memoryLine);
      if (rec.memories.length > 20) rec.memories.length = 20;
    }
  }

  /**
   * Append an exchange into per-NPC 3-tier persistent memory.
   * Compresses short-term history into longTermSummary automatically every 12 turns
   * and indexes the new archiveLog entry into rec.archiveIndex for O(1) keyword recall.
   */
  recordExchange(charId, { playerText = '', npcReply = '', day = 1, episodicWrites = [] } = {}) {
    const rec = this.getRecord(charId);
    rec.turnCount = (rec.turnCount || 0) + 1;
    if (!Array.isArray(rec.archiveLog)) rec.archiveLog = [];
    this._ensureArchiveIndex(rec);

    if (playerText) {
      rec.shortTerm.push({ day, speaker: 'Eldar', text: String(playerText).slice(0, 260) });
    }
    if (npcReply) {
      rec.shortTerm.push({ day, speaker: charId, text: String(npcReply).slice(0, 320) });
    }
    if (playerText || npcReply) {
      const entry = {
        turn: rec.turnCount,
        day,
        player: String(playerText || '').slice(0, 320),
        npc: String(npcReply || '').slice(0, 380)
      };
      const newIdx = rec.archiveLog.length;
      rec.archiveLog.push(entry);
      this._indexArchiveTurn(rec, newIdx, entry);
      rec._archiveIndexedCount = rec.archiveLog.length;
    }

    // Compress older entries into Long-Term Rolling Summary cleanly while keeping unlimited archiveLog intact
    while (rec.shortTerm.length > 8) {
      const evicted = rec.shortTerm.shift();
      const snippet = `${evicted.speaker === 'Eldar' ? 'Eldar' : 'Reply'} (D${evicted.day}): ${evicted.text.slice(0, 100)}`;
      rec.longTermSummary = rec.longTermSummary
        ? `${rec.longTermSummary} | ${snippet}`.slice(-3600)
        : snippet;
    }
    if (rec.turnCount % 12 === 0 && rec.shortTerm.length) {
      const digest = rec.shortTerm.slice(0, 2).map(x => x.text.slice(0, 70)).join(' / ');
      rec.longTermSummary = `${rec.longTermSummary} [T${rec.turnCount}: ${digest}]`.trim().slice(-3600);
    }

    if (!rec.conversationThread || typeof rec.conversationThread !== 'object') {
      rec.conversationThread = {
        activeTopic: '',
        lastIntent: 'opening',
        openCounteroffer: null,
        unresolvedGrievances: [],
        praiseCountToday: 0,
        lastPraiseDay: 0,
        lastTurnDay: day
      };
    }
    rec.conversationThread.lastTurnDay = day;

    if (Array.isArray(episodicWrites)) {
      const existingKeys = new Set(
        (rec.episodic || [])
          .filter(e => Math.abs((Number(e.day ?? 1)) - day) <= 2)
          .map(e => `${String(e.kind || '').toUpperCase()}::${String(e.summary || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').slice(0, 44)}`)
      );
      for (const ew of episodicWrites.slice(0, 4)) {
        if (!ew?.summary) continue;
        const cleanSummary = String(ew.summary).slice(0, 220);
        const normKind = String(ew.kind || 'NOTE').toUpperCase();
        const dedupeKey = `${normKind}::${cleanSummary.toLowerCase().replace(/[^a-z0-9\s]/g, '').slice(0, 44)}`;
        if (existingKeys.has(dedupeKey)) continue;
        existingKeys.add(dedupeKey);

        writeNpcEpisodicMemory(this.state, charId, {
          day,
          tick: this.state.livingRealm?.tickCounter || rec.turnCount,
          kind: normKind,
          actorIds: Array.isArray(ew.actorIds) ? ew.actorIds : ['eldar_garamov', charId],
          summary: cleanSummary,
          emotionalImpact: Number(ew.emotionalImpact ?? 0),
          salience: Number(ew.salience ?? ew.importance ?? 0.62),
          decayRate: Number(ew.decayRate ?? 0.04),
          tags: Array.isArray(ew.tags) ? ew.tags : ['parley']
        });

        // Consolidate high-salience grievances or recurring themes into durable semantic beliefs
        const salienceVal = Number(ew.salience ?? ew.importance ?? 0.62);
        if (salienceVal >= 0.78 || normKind === 'GRIEVANCE' || normKind === 'BETRAYAL') {
          if (!Array.isArray(rec.semanticMemories)) rec.semanticMemories = [];
          const beliefType = (normKind === 'GRIEVANCE' || normKind === 'BETRAYAL') ? 'grievance' : 'parley_commitment';
          const existingSem = rec.semanticMemories.find(
            sm => sm.beliefType === beliefType && String(sm.summary || '').toLowerCase().slice(0, 40) === cleanSummary.toLowerCase().slice(0, 40)
          );
          if (existingSem) {
            existingSem.evidenceCount = (Number(existingSem.evidenceCount) || 1) + 1;
            existingSem.day = day;
            existingSem.salience = Math.min(0.98, Math.max(Number(existingSem.salience || 0.78), salienceVal));
          } else {
            rec.semanticMemories.unshift({
              id: `sem_${beliefType}_d${day}_${rec.turnCount}`,
              day,
              category: normKind.toLowerCase(),
              beliefType,
              contradicted: normKind === 'BETRAYAL',
              salience: Math.min(0.96, Math.max(0.76, salienceVal)),
              confidence: 0.9,
              evidenceCount: 1,
              epistemicStatus: 'verified',
              summary: cleanSummary
            });
            if (rec.semanticMemories.length > 24) rec.semanticMemories.length = 24;
          }
        }
      }
    }

    return rec;
  }

  /**
   * Retrieve top-K salient episodic & consolidated semantic memories for AI context & UI dossiers.
   */
  getTopSalientMemories(charId, limit = 6) {
    const rec = this.getRecord(charId);
    const currentDay = (this.state.meta?.totalDaysElapsed || 0) + 1;
    const ep = getNpcEpistemicView(this.state, charId, currentDay);
    const knownSecretIds = new Set((ep?.knownSecrets || []).map(s => s.eventId).filter(Boolean));
    const episodic = [...(rec.episodic || [])]
      .filter(m => this._isSecretMemoryAllowed(m, charId, knownSecretIds, currentDay))
      .sort((a, b) => (b.salience ?? b.importance ?? 0.5) - (a.salience ?? a.importance ?? 0.5) || (b.day ?? b.issuedDay ?? 0) - (a.day ?? a.issuedDay ?? 0))
      .slice(0, limit);
    const semantic = [...(rec.semanticMemories || [])]
      .filter(sm => this._isSecretMemoryAllowed(sm, charId, knownSecretIds, currentDay))
      .sort((a, b) => (b.salience ?? 0.7) - (a.salience ?? 0.7) || (b.day ?? 0) - (a.day ?? 0))
      .slice(0, Math.max(3, Math.ceil(limit * 0.75)));
    return { episodic, semantic };
  }

  getDirectedState(charId, targetId = 'eldar_garamov') {
    return getDirectedRelationship(this.state, charId, targetId);
  }

  getEpistemicBoundary(charId) {
    return getNpcEpistemicView(this.state, charId);
  }

  /**
   * Retrieve contextually relevant memories across episodic ledger, semantic memories, and indexed archiveLog.
   * Ranks by keyword match, actor overlap, relationship/contradiction boost, recency, salience,
   * emotional impact, confidence, unresolved promises, and epistemic boundary.
   */
  getRelevantMemories(charId, queryText = '', limit = 5) {
    const rec = this.getRecord(charId);
    const currentDay = (this.state.meta?.totalDaysElapsed || 0) + 1;
    const terms = [...new Set(String(queryText || '').toLowerCase().split(/\W+/).filter(w => w.length >= 3))];
    const conceptTerms = dialogueConceptTerms(queryText).filter(t => !terms.includes(t));
    const queryVector = embedDialogueText(queryText);
    const embeddingCache = rec.dialogueEmbeddingCache ||= {};
    const ep = getNpcEpistemicView(this.state, charId);
    const knownSecretIds = new Set((ep?.knownSecrets || []).map(s => s.eventId).filter(Boolean));
    const candidates = [];

    const scoreTextMatch = (text) => {
      if (!terms.length) return 0;
      const hay = String(text || '').toLowerCase();
      let hits = 0;
      for (const t of terms) {
        if (hay.includes(t)) hits++;
      }
      const related = conceptTerms.filter(t => hay.includes(t)).length;
      const similarity = embeddingSimilarity(queryVector, cachedMemoryEmbedding(embeddingCache, String(text || '')));
      return hits * 3.2 + Math.min(2, related * 0.7) + Math.max(0, similarity - 0.12) * 4;
    };

    const recencyBoost = (day, salience = 0.6) => {
      const age = Math.max(0, currentDay - (Number(day) || 1));
      // Major historical events (broken oaths, betrayals, defeats, vows: salience >= 0.80) retain lasting recall past 30+ days
      if (salience >= 0.8) {
        return Math.max(0.85, 2.2 - age * 0.02);
      }
      return Math.max(0, 2.0 - age * 0.065);
    };

    // 1. Episodic memories (promises, grievances, betrayals, disputes, events, exchanges)
    for (const m of (rec.episodic || [])) {
      const summary = String(m.summary || '').trim();
      if (!summary) continue;
      // Strict fail-closed epistemic secret boundary (even when sourceEventId is missing)
      if (!this._isSecretMemoryAllowed(m, charId, knownSecretIds)) continue;

      const kindUp = String(m.kind || '').toUpperCase();
      const salience = Number(m.salience ?? m.importance ?? 0.6);
      const emo = Math.abs(Number(m.emotionalImpact ?? 0));
      const day = Number(m.day ?? m.issuedDay ?? 1);
      const dueDay = (m.dueDay !== null && m.dueDay !== undefined && Number.isFinite(Number(m.dueDay))) ? Number(m.dueDay) : null;
      const isUnresolvedPromise = kindUp === 'PROMISE' && !m.resolved;
      const isOverduePromise = isUnresolvedPromise && dueDay !== null && currentDay > dueDay;
      const isBrokenPromise = m.resolutionStatus === 'broken' || kindUp === 'BROKEN_PROMISE' || kindUp === 'DIPLOMATIC_PACT_BREACHED';
      const isGrievanceOrBetrayal = isBrokenPromise || kindUp === 'BETRAYAL' || kindUp === 'GRIEVANCE' || kindUp === 'MILITARY_DEFEAT_SHOCK' || /betray|breach|oath-breach|defeat|marriage promise/i.test(summary);
      const isCasualGreeting = salience <= 0.45 && emo <= 0.15 && !isUnresolvedPromise && !isGrievanceOrBetrayal;
      const resolvedPenalty = m.resolved && !isBrokenPromise ? -1.8 : 0;
      const actorOverlapBoost = Array.isArray(m.actorIds) && m.actorIds.includes('eldar_garamov') && m.actorIds.includes(charId) ? 0.65 : 0.25;
      const kw = scoreTextMatch(`${summary} ${m.kind || ''} ${m.topicCategory || ''} ${(m.tags || []).join(' ')}`);
      const score = kw
        + salience * 4.4
        + emo * 2.6
        + recencyBoost(day, (isGrievanceOrBetrayal || isOverduePromise) ? Math.max(salience, 0.85) : salience)
        + actorOverlapBoost
        + (isUnresolvedPromise ? 4.4 : 0)
        + (isOverduePromise ? 2.4 : 0)
        + (isBrokenPromise ? 3.2 : 0)
        + (isGrievanceOrBetrayal && !isBrokenPromise ? 2.0 : 0)
        + (isCasualGreeting ? -1.4 : 0)
        + resolvedPenalty;
      const statusLabel = isOverduePromise
        ? ` · Overdue Promise (due Day ${dueDay})`
        : isUnresolvedPromise
          ? ' · Unresolved Promise'
          : isBrokenPromise
            ? ' · Broken Oath'
            : isGrievanceOrBetrayal
              ? ' · Lasting Grievance'
              : m.resolutionStatus === 'fulfilled'
                ? ' · Fulfilled Promise'
                : m.epistemicStatus === 'claim'
                  ? ' · Claim'
                  : m.epistemicStatus === 'rumor'
                    ? ' · Rumor'
                    : '';
      candidates.push({
        score,
        day,
        key: summary.toLowerCase().slice(0, 64),
        line: `[Day ${day}${statusLabel}] ${summary}`
      });
    }

    // 2. Consolidated semantic memories (lasting beliefs, contradictions & major milestones)
    for (const sm of (rec.semanticMemories || [])) {
      const summary = String(sm.summary || '').trim();
      if (!summary) continue;
      if (!this._isSecretMemoryAllowed(sm, charId, knownSecretIds)) continue;
      const salience = Number(sm.salience ?? 0.78);
      const confidence = Number(sm.confidence ?? 0.8);
      const evidenceBoost = Math.min(1.5, ((Number(sm.evidenceCount) || 1) - 1) * 0.45);
      const contradictionBoost = sm.contradicted || sm.beliefType === 'broken_oath' ? 2.8 : 0;
      const day = Number(sm.day ?? 1);
      const kw = scoreTextMatch(`${summary} ${sm.category || ''} ${sm.beliefType || ''}`);
      const score = kw + salience * 4.4 + confidence * 0.9 + evidenceBoost + contradictionBoost + recencyBoost(day) * 0.8 + 0.8;
      const badge = sm.contradicted || sm.beliefType === 'broken_oath'
        ? 'Contradicted Oath'
        : sm.beliefType === 'fulfilled_oath'
          ? 'Fulfilled Oath'
          : sm.epistemicStatus === 'claim'
            ? 'Claim'
            : sm.epistemicStatus === 'rumor'
              ? 'Rumor'
              : 'Belief';
      candidates.push({
        score,
        day,
        key: summary.toLowerCase().slice(0, 64),
        line: `[${badge} · Day ${day}] ${summary}`
      });
    }

    // 3. Historical verbatim archiveLog turns via O(1) exact + normalized stem index (zero full-vocabulary scan)
    const archive = Array.isArray(rec.archiveLog) ? rec.archiveLog : [];
    if (archive.length > 0) {
      const { exact: indexMap, stem: stemMap } = this._ensureArchiveIndex(rec);
      let candidateIndices = [];
      if (terms.length > 0) {
        const matchedSet = new Set();
        for (const t of [...terms, ...conceptTerms]) {
          const direct = indexMap[t];
          if (Array.isArray(direct)) {
            for (const idx of direct) matchedSet.add(idx);
          }
          const stem = this._normalizeArchiveToken(t);
          const stemHits = stemMap[stem];
          if (Array.isArray(stemHits)) {
            for (const idx of stemHits) matchedSet.add(idx);
          }
        }
        // Include a bounded recent window so paraphrases can enter semantic ranking.
        for (let i = Math.max(0, archive.length - 128); i < archive.length; i++) matchedSet.add(i);
        candidateIndices = [...matchedSet];
      } else {
        // When no query terms are supplied, consider only the most recent 6 archive turns
        const startIdx = Math.max(0, archive.length - 6);
        for (let i = startIdx; i < archive.length; i++) candidateIndices.push(i);
      }

      for (const idx of candidateIndices) {
        const entry = archive[idx];
        if (!entry) continue;
        const day = Number(entry.day || 1);
        if (day > currentDay) continue;
        const hay = `${entry.player || ''} ${entry.npc || ''}`;
        const kw = scoreTextMatch(hay);
        if (terms.length && kw === 0) continue;
        const score = kw + recencyBoost(day) + 1.2;
        const line = `Day ${day} (Turn ${entry.turn}): Eldar "${String(entry.player || '').slice(0, 80)}" -> ${String(entry.npc || '').slice(0, 110)}`;
        candidates.push({
          score,
          day,
          key: `arch_${entry.turn}_${idx}`,
          line
        });
      }
    }

    if (!candidates.length) {
      return (rec.memories || []).filter(line => {
        const m = String(line || '').match(/\[Day\s+(\d+)\]/i);
        return !m || Number(m[1]) <= currentDay;
      }).slice(0, limit);
    }

    candidates.sort((a, b) => b.score - a.score || b.day - a.day);
    const seen = new Set();
    const out = [];
    for (const c of candidates) {
      if (seen.has(c.key)) continue;
      seen.add(c.key);
      out.push(c.line);
      if (out.length >= limit) break;
    }
    return out;
  }

  /**
   * Clear ONLY the conversational transcript (shortTerm, archiveLog, archiveIndex, longTermSummary)
   * while preserving world-earned episodic memories, semantic beliefs, trust, and epistemic state.
   */
  clearConversationTranscript(charId) {
    return this.clearCharacterMemory(charId, { scope: 'transcript_only' });
  }

  /**
   * Reset a single character's memory state without affecting any other NPC or global world history.
   * Supports options.scope:
   *   - 'transcript_only': clears chat transcript buffers while keeping episodic/semantic/relationship state.
   *   - 'full_reset' (default): resets chat transcript, episodic/semantic memories, opinion modifiers,
   *     and directed relationship toward Eldar back to clean canon Day 1 state.
   */
  clearCharacterMemory(charId, options = {}) {
    this.ensureInitialized();
    const scope = options?.scope === 'transcript_only' ? 'transcript_only' : 'full_reset';
    if (scope === 'transcript_only') {
      const rec = this.getRecord(charId);
      rec.shortTerm = [];
      delete rec.lastDialogueTurn;
      delete rec.dialogueScene;
      delete rec.dialogueEmbeddingCache;
      rec.archiveLog = [];
      rec.archiveIndex = {};
      rec.archiveStemIndex = {};
      rec._archiveIndexedCount = 0;
      rec.longTermSummary = '';
      rec.turnCount = 0;
      rec.conversationThread = {
        activeTopic: '',
        lastIntent: 'opening',
        openCounteroffer: null,
        unresolvedGrievances: [],
        praiseCountToday: 0,
        lastPraiseDay: 0,
        lastTurnDay: (this.state.meta?.totalDaysElapsed || 0) + 1
      };
      return rec;
    }

    const base = COGNITIVE_NPCS.find(c => c.id === charId);
    const initRel = base?.initialRelation || { trust: 50, standing: 50, deterrence: 50 };
    const defaultRespect = initRel.respect ?? Math.round((initRel.trust + initRel.standing) * 0.5);
    const defaultLoyalty = charId === 'togrul_garamov' ? 100 : (initRel.loyalty ?? (base?.polityId === 'garamov_domain' ? 78 : 42));
    const defaultAffection = initRel.affection ?? (charId === 'aliya_jamiyeva' ? 86 : 45);
    const defaultFear = initRel.fear ?? Math.round((initRel.deterrence ?? 50) * 0.5);
    const defaultResentment = initRel.resentment ?? 8;

    this.state.npcMemories[charId] = {
      id: charId,
      trust: initRel.trust,
      standing: initRel.standing,
      deterrence: initRel.deterrence,
      respect: defaultRespect,
      loyalty: defaultLoyalty,
      affection: defaultAffection,
      fear: defaultFear,
      resentment: defaultResentment,
      memories: [
        this._buildInitialMemoryLine(base)
      ],
      shortTerm: [],
      episodic: [],
      semanticMemories: [],
      archiveLog: [],
      archiveIndex: {},
      _archiveIndexedCount: 0,
      longTermSummary: '',
      turnCount: 0,
      conversationThread: {
        activeTopic: '',
        lastIntent: 'opening',
        openCounteroffer: null,
        unresolvedGrievances: [],
        praiseCountToday: 0,
        lastPraiseDay: 0,
        lastTurnDay: (this.state.meta?.totalDaysElapsed || 0) + 1
      },
      opinionModifiers: [
        {
          label: base?.polityId === 'garamov_domain' ? 'Blackthorne Oath' : 'Initial Diplomatic Stance',
          delta: 0
        }
      ],
      innerThoughtRevealed: false
    };
    this.state.resolvedTopics[charId] = [];

    // Also reset the Living Realm directed relationship edge (charId -> eldar_garamov) without touching other NPCs
    const directedMap = this.state.livingRealm?.directedRelationships;
    const edgeKey = `${charId}->eldar_garamov`;
    if (directedMap && directedMap[edgeKey]) {
      directedMap[edgeKey] = {
        ...directedMap[edgeKey],
        trust: initRel.trust,
        respect: defaultRespect,
        loyalty: defaultLoyalty,
        affection: defaultAffection,
        fear: defaultFear,
        rivalry: defaultResentment,
        activeModifiers: []
      };
    }

    return this.state.npcMemories[charId];
  }

  /**
   * Record an explicit sovereign promise or commitment to an NPC with optional deadline (`dueDay`).
   */
  recordPromise(charId, {
    id = null,
    summary = '',
    dueDay = null,
    category = 'oath',
    stakes = '',
    day = null,
    emotionalImpact = 0.55
  } = {}) {
    const cleanSummary = String(summary || '').trim().slice(0, 220);
    if (!cleanSummary) return null;
    const rec = this.getRecord(charId);
    const issuedDay = (day !== null && day !== undefined && Number.isFinite(Number(day))) ? Number(day) : ((this.state.meta?.totalDaysElapsed || 0) + 1);
    const parsedDueDay = (dueDay !== null && dueDay !== undefined && Number.isFinite(Number(dueDay))) ? Number(dueDay) : null;
    const promiseId = id || `prom_${charId}_d${issuedDay}_${(rec.episodic?.length || 0) + 1}`;
    const entry = {
      id: promiseId,
      promiseId,
      day: issuedDay,
      issuedDay,
      dueDay: parsedDueDay,
      tick: this.state.livingRealm?.tickCounter || rec.turnCount || 0,
      kind: 'PROMISE',
      topicCategory: category,
      stakes: String(stakes || '').slice(0, 160),
      actorIds: ['eldar_garamov', charId],
      summary: cleanSummary,
      emotionalImpact: Number(emotionalImpact ?? 0.55),
      salience: 0.88,
      decayRate: 0.005,
      resolved: false,
      resolutionStatus: 'active',
      tags: ['promise', category]
    };
    if (this.state?.livingRealm) {
      writeNpcEpisodicMemory(this.state, charId, entry);
      const stored = (rec.episodic || []).find(e => e.summary === cleanSummary && String(e.kind || '').toUpperCase() === 'PROMISE' && !e.resolved);
      if (stored) {
        stored.promiseId = promiseId;
        stored.dueDay = parsedDueDay;
        stored.stakes = entry.stakes;
        stored.resolutionStatus = 'active';
        return stored;
      }
    }
    if (!Array.isArray(rec.episodic)) rec.episodic = [];
    rec.episodic.unshift(entry);
    return entry;
  }

  /**
   * Classify an NPC's promises into active, overdue, fulfilled, and broken commitments.
   */
  getPromiseLedger(charId, currentDayOverride = null) {
    const rec = this.getRecord(charId);
    const currentDay = (currentDayOverride !== null && currentDayOverride !== undefined && Number.isFinite(Number(currentDayOverride)))
      ? Number(currentDayOverride)
      : ((this.state.meta?.totalDaysElapsed || 0) + 1);
    const active = [];
    const overdue = [];
    const fulfilled = [];
    const broken = [];
    const all = [];

    for (const m of (rec.episodic || [])) {
      const kindUp = String(m?.kind || '').toUpperCase();
      if (kindUp !== 'PROMISE' && kindUp !== 'BROKEN_PROMISE') continue;
      const dueDay = (m.dueDay !== null && m.dueDay !== undefined && Number.isFinite(Number(m.dueDay))) ? Number(m.dueDay) : null;
      const isBroken = m.resolutionStatus === 'broken' || kindUp === 'BROKEN_PROMISE';
      const isFulfilled = m.resolutionStatus === 'fulfilled' || (m.resolved && !isBroken);
      const isOverdue = !m.resolved && !isBroken && dueDay !== null && currentDay > dueDay;
      const item = {
        promiseId: m.promiseId || m.id || null,
        summary: m.summary || '',
        day: Number(m.day ?? m.issuedDay ?? 1),
        dueDay,
        resolvedDay: m.resolvedDay ?? null,
        stakes: m.stakes || '',
        status: isBroken ? 'broken' : (isFulfilled ? 'fulfilled' : (isOverdue ? 'overdue' : 'active')),
        isOverdue
      };
      all.push(item);
      if (item.status === 'broken') broken.push(item);
      else if (item.status === 'fulfilled') fulfilled.push(item);
      else if (item.status === 'overdue') overdue.push(item);
      else active.push(item);
    }

    return { active, overdue, fulfilled, broken, all };
  }

  /**
   * Resolve an active/overdue promise as either 'fulfilled' or 'broken', updating episodic memory,
   * durable semantic beliefs, and directed relationship axes deterministically.
   */
  resolvePromise(charId, promiseIdOrText, outcome = 'fulfilled', dayOverride = null) {
    const rec = this.getRecord(charId);
    const day = (dayOverride !== null && dayOverride !== undefined && Number.isFinite(Number(dayOverride)))
      ? Number(dayOverride)
      : ((this.state.meta?.totalDaysElapsed || 0) + 1);
    const needle = String(promiseIdOrText || '').trim().toLowerCase();
    const target = (rec.episodic || []).find(m => {
      if (String(m?.kind || '').toUpperCase() !== 'PROMISE' || m.resolved) return false;
      if (!needle) return true;
      return String(m.promiseId || m.id || '').toLowerCase() === needle
        || String(m.summary || '').toLowerCase().includes(needle);
    });
    if (!target) {
      return { ok: false, reason: 'No matching unresolved promise found.' };
    }
    const normalizedOutcome = outcome === 'broken' ? 'broken' : 'fulfilled';
    target.resolved = true;
    target.resolutionStatus = normalizedOutcome;
    target.resolvedDay = day;

    if (!Array.isArray(rec.semanticMemories)) rec.semanticMemories = [];
    const beliefSummary = normalizedOutcome === 'broken'
      ? `Eldar Garamov broke the pledge: ${target.summary}`
      : `Eldar Garamov fulfilled the pledge: ${target.summary}`;
    rec.semanticMemories.unshift({
      id: `sem_${normalizedOutcome}_${target.promiseId || day}`,
      day,
      category: 'oath',
      beliefType: normalizedOutcome === 'broken' ? 'broken_oath' : 'fulfilled_oath',
      contradicted: normalizedOutcome === 'broken',
      salience: normalizedOutcome === 'broken' ? 0.94 : 0.84,
      confidence: 0.95,
      evidenceCount: 1,
      epistemicStatus: 'verified',
      summary: beliefSummary
    });
    if (rec.semanticMemories.length > 24) rec.semanticMemories.length = 24;

    if (normalizedOutcome === 'broken') {
      this.adjustRelations(
        charId,
        { trust: -14, standing: -6, respect: -8, loyalty: -6, resentment: 14 },
        `Broken Promise: ${target.summary.slice(0, 48)}`
      );
      const edge = this.state?.livingRealm ? getDirectedRelationship(this.state, charId, 'eldar_garamov') : null;
      if (edge) {
        edge.betrayalMemory = {
          count: (edge.betrayalMemory?.count || 0) + 1,
          lastDay: day,
          reason: `Broken pledge: ${target.summary.slice(0, 120)}`
        };
      }
    } else {
      this.adjustRelations(
        charId,
        { trust: 6, standing: 3, respect: 4, loyalty: 3, resentment: -3 },
        `Fulfilled Promise: ${target.summary.slice(0, 48)}`
      );
    }

    return { ok: true, outcome: normalizedOutcome, promise: target, record: rec };
  }

  adjustRelations(
    charId,
    { trust = 0, standing = 0, deterrence = 0, respect = undefined, loyalty = 0, affection = 0, fear = undefined, resentment = 0 } = {},
    modifierLabel = null
  ) {
    const rec = this.getRecord(charId);
    const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
    // Preserve explicit 0 deltas rather than clobbering them with derived standing/deterrence fallbacks.
    const resolvedRespect = Number.isFinite(respect) ? respect : Math.round(standing * 0.5);
    const resolvedFear = Number.isFinite(fear) ? fear : Math.round(deterrence * 0.6);

    if (this.state?.livingRealm) {
      recordDirectedRelationshipDelta(
        this.state,
        charId,
        'eldar_garamov',
        {
          trust,
          standing,
          deterrence,
          loyalty,
          affection,
          respect: resolvedRespect,
          fear: resolvedFear,
          rivalry: resentment
        },
        modifierLabel ? { label: modifierLabel, axis: trust < 0 ? 'rivalry' : 'trust', delta: trust + standing, decayPerMonth: 1 } : null
      );
      return rec;
    }

    rec.trust = clamp(rec.trust + trust);
    rec.standing = clamp(rec.standing + standing);
    rec.deterrence = clamp(rec.deterrence + deterrence);
    rec.respect = clamp((rec.respect ?? 50) + resolvedRespect);
    rec.loyalty = charId === 'togrul_garamov' ? 100 : clamp((rec.loyalty ?? 50) + loyalty);
    rec.affection = clamp((rec.affection ?? 45) + affection);
    rec.fear = clamp((rec.fear ?? Math.round((rec.deterrence ?? 50) * 0.5)) + resolvedFear);
    rec.resentment = clamp((rec.resentment ?? 10) + resentment);

    if (modifierLabel) {
      const delta = trust + standing;
      rec.opinionModifiers.unshift({ label: modifierLabel, value: delta, decayPerMonth: 1 });
      if (rec.opinionModifiers.length > 8) rec.opinionModifiers.length = 8;
    }

    return rec;
  }

  readInnerThought(charId) {
    const c = this.getCharacter(charId);
    const rec = this.getRecord(charId);
    rec.innerThoughtRevealed = true;
    const p = c.personality || {};
    const dominant = p.honour > 80 ? 'Bound by strict personal oath'
      : p.ambition > 80 ? 'Calculating leverage over the Lion Crown'
        : p.cynicism > 75 ? 'Expecting betrayal before honour'
          : 'Weighing winter logistics against court politics';
    return {
      thought: c.hiddenThought,
      vectorSummary: `${dominant} (Honour ${p.honour} · Ambition ${p.ambition} · Compact Loyalty ${p.compactLoyalty})`
    };
  }

  getDiplomaticThresholdStatus(charIdOrRec, relOverride = null) {
    const isId = typeof charIdOrRec === 'string';
    const rec = isId ? this.getRecord(charIdOrRec) : (charIdOrRec || {});
    const directed = relOverride || (isId && this.state?.livingRealm ? getDirectedRelationship(this.state, charIdOrRec, 'eldar_garamov') : null);
    return evaluateDiplomaticThresholds(rec, directed || {});
  }

  /**
   * Epistemically-filtered bundle of an NPC's active commitments, overdue promises,
   * broken oaths, unresolved grievances, and current conversation thread.
   */
  getActiveCommitmentsAndGrievances(charId) {
    const rec = this.getRecord(charId);
    const currentDay = (this.state.meta?.totalDaysElapsed || 0) + 1;
    const ep = getNpcEpistemicView(this.state, charId, currentDay);
    const knownSecretIds = new Set((ep?.knownSecrets || []).map(s => s.eventId).filter(Boolean));
    const ledger = this.getPromiseLedger(charId, currentDay);
    const activeGrievances = (rec.episodic || [])
      .filter(m => this._isSecretMemoryAllowed(m, charId, knownSecretIds, currentDay))
      .filter(m => {
        const k = String(m.kind || '').toUpperCase();
        return !m.resolved && (k === 'GRIEVANCE' || k === 'BETRAYAL' || k === 'BROKEN_PROMISE' || Number(m.emotionalImpact ?? 0) <= -0.45);
      })
      .slice(0, 4)
      .map(m => ({
        day: Number(m.day ?? 1),
        kind: String(m.kind || 'GRIEVANCE').toUpperCase(),
        summary: String(m.summary || '').slice(0, 160)
      }));

    const thread = rec.conversationThread && typeof rec.conversationThread === 'object'
      ? rec.conversationThread
      : { activeTopic: '', lastIntent: 'opening', openCounteroffer: null, unresolvedGrievances: [], praiseCountToday: 0, lastPraiseDay: 0, lastTurnDay: currentDay };

    return {
      overduePromises: ledger.overdue,
      activePromises: ledger.active,
      brokenOaths: ledger.broken,
      fulfilledPromises: ledger.fulfilled,
      activeGrievances,
      openCounteroffer: thread.openCounteroffer || null,
      activeTopic: thread.activeTopic || '',
      lastIntent: thread.lastIntent || 'opening',
      recentTurns: (rec.shortTerm || []).slice(-6)
    };
  }

  /**
   * Classify a player's utterance against this character's cognitiveIdentity reaction triggers,
   * enforce anti-flattery / earned-trust discipline, and detect explicit promises or grievances.
   */
  evaluateReactionToUtterance(charId, playerText = '', { stanceId = 'sovereign_law', attachedEvidenceCount = 0, currentDay = null } = {}) {
    const character = this.getCharacter(charId);
    const rec = this.getRecord(charId);
    const day = Number.isFinite(Number(currentDay)) ? Number(currentDay) : ((this.state.meta?.totalDaysElapsed || 0) + 1);
    const cog = character?.cognitiveIdentity || {};
    const triggers = cog.reactionTriggers || {};
    const raw = String(playerText || '').trim();
    const low = raw.toLowerCase();

    if (!rec.conversationThread || typeof rec.conversationThread !== 'object') {
      rec.conversationThread = {
        activeTopic: '',
        lastIntent: 'opening',
        openCounteroffer: null,
        unresolvedGrievances: [],
        praiseCountToday: 0,
        lastPraiseDay: 0,
        lastTurnDay: day
      };
    }
    const thread = rec.conversationThread;
    if (thread.lastPraiseDay !== day) {
      thread.lastPraiseDay = day;
      thread.praiseCountToday = 0;
    }

    const hasDisrespect = /\b(fool|coward|weak|pathetic|idiot|beggar|dog|traitor|worthless|shut up|kneel|grovel|incompetent|liar)\b/.test(low);
    const hasThreat = /\b(burn|hang|execute|crush|destroy|slaughter|blade at your throat|seize your|march on your|raze|kill you|threaten)\b/.test(low) || stanceId === 'black_warrant';
    const hasBetrayalRef = /\b(break our pact|void the treaty|abandon you|rescind my oath|break my word)\b/.test(low);
    const hasPromise = /\b(i promise|i swear|you have my word|i pledge|on my honour|i guarantee|by day \d+)\b/.test(low);
    const hasEvidenceAppeal = attachedEvidenceCount > 0 || /\b(seal|charter|ledger|proof|evidence|witness|tally|compact|documented)\b/.test(low);
    const hasSubstance = /\b(grain|silver|toll|wagon|convoy|elector|valedorn|garrison|frontier|treaty|pact|winter|iron|coalition|cassian|monolith|audit|relief|escort|bridge|border|supply)\b/.test(low) || attachedEvidenceCount > 0;
    const hasPraise = /\b(wonderful|brilliant|magnificent|wise|admire|flatter|greatest|splendid|finest|dear friend|you are the best|truly noble|generous soul|charming)\b/.test(low);
    const isHollowFlattery = hasPraise && !hasSubstance && !hasPromise && !hasEvidenceAppeal;
    const hasGrievanceRedress = /\b(apologize|regret|make amends|repay|compensate|restore|honour my word|fulfill|deliver the)\b/.test(low);

    let intent = 'strategic_inquiry';
    let triggerKey = null;
    let flatteryRejected = false;
    let promiseCandidate = null;
    let grievanceNote = null;

    if (hasBetrayalRef) {
      intent = 'betrayal';
      triggerKey = 'betrayal';
      grievanceNote = `Eldar threatened or declared a breach of pledged terms: "${raw.slice(0, 110)}"`;
    } else if (hasDisrespect) {
      intent = 'disrespect';
      triggerKey = 'disrespect';
      grievanceNote = `Eldar spoke with open disrespect in parley: "${raw.slice(0, 110)}"`;
    } else if (hasThreat) {
      intent = 'threat';
      triggerKey = 'threat';
      if (cog.archetype !== 'martial') {
        grievanceNote = `Eldar used overt intimidation during parley: "${raw.slice(0, 110)}"`;
      }
    } else if (isHollowFlattery) {
      intent = 'hollow_flattery';
      triggerKey = 'praise';
      thread.praiseCountToday = (thread.praiseCountToday || 0) + 1;
      flatteryRejected = Boolean(cog.skepticalOfFlattery || thread.praiseCountToday >= 2);
    } else if (hasPromise) {
      intent = 'promise_offer';
      triggerKey = 'promise';
      const dueMatch = low.match(/by day\s+(\d+)/i);
      const dueDay = dueMatch ? Number(dueMatch[1]) : (day + 10);
      promiseCandidate = {
        summary: raw.slice(0, 180),
        dueDay: Math.max(day + 1, dueDay),
        category: hasSubstance ? 'diplomatic_pledge' : 'oath',
        stakes: cog.vulnerabilities || 'Winter standing between courts'
      };
    } else if (hasEvidenceAppeal) {
      intent = 'evidence_appeal';
      triggerKey = 'evidence';
    } else if (hasGrievanceRedress) {
      intent = 'grievance_redress';
      triggerKey = 'evidence';
    }

    const trig = triggerKey && triggers[triggerKey] ? triggers[triggerKey] : null;
    const deltas = {
      trust: trig ? Number(trig.trust || 0) : 0,
      standing: trig ? Number(trig.standing || 0) : 0,
      deterrence: trig ? Number(trig.deterrence || 0) : 0,
      resentment: trig ? Number(trig.resentment || 0) : 0
    };

    if (flatteryRejected) {
      deltas.trust = Math.min(0, deltas.trust);
      deltas.standing = Math.min(0, deltas.standing);
      if (thread.praiseCountToday >= 2) {
        deltas.resentment = Math.max(1, deltas.resentment + 1);
      }
    }

    return {
      intent,
      archetype: cog.archetype || 'diplomat',
      negotiationStyle: cog.negotiationStyle || 'oath_and_precedent',
      reactionNote: trig?.note || '',
      flatteryRejected,
      deltas,
      promiseCandidate,
      grievanceNote
    };
  }
}

/**
 * Evaluate 7-axis diplomatic thresholds governing parley concession gates,
 * deterrence compliance, resentment stalls, and loyal dissent.
 */
export function evaluateDiplomaticThresholds(rec = {}, rel = {}) {
  const trust = Number(rel.trust ?? rec.trust ?? 50);
  const respect = Number(rel.respect ?? rec.respect ?? 50);
  const loyalty = Number(rel.loyalty ?? rec.loyalty ?? 50);
  const affection = Number(rel.affection ?? rec.affection ?? 45);
  const fear = Number(rel.fear ?? rec.fear ?? 25);
  const standing = Number(rec.standing ?? 50);
  const deterrence = Number(rec.deterrence ?? 50);
  const resentment = Number(rec.resentment ?? rel.rivalry ?? 10);
  const rivalry = Number(rel.rivalry ?? resentment);

  const stalledByResentment = Boolean((resentment >= 65 || rivalry >= 68) && trust < 45);
  const reluctantDeterrenceCompliance = Boolean(!stalledByResentment && (fear >= 65 || deterrence >= 72) && trust < 48 && loyalty < 55);
  const confidentialConcessionUnlocked = Boolean(!stalledByResentment && trust >= 70 && respect >= 60 && resentment < 40);
  const loyalDissentActive = Boolean(loyalty >= 65 && (trust < 48 || resentment >= 45));

  const posture = stalledByResentment
    ? 'hostile_stall'
    : loyalDissentActive
      ? 'loyal_dissent'
      : confidentialConcessionUnlocked
        ? 'confidential_partner'
        : reluctantDeterrenceCompliance
          ? 'reluctant_compliance'
          : respect >= 68 && trust < 48
            ? 'guarded_respect'
            : 'neutral_envoy';

  const concessionCap = stalledByResentment
    ? 0
    : confidentialConcessionUnlocked
      ? 3
      : reluctantDeterrenceCompliance
        ? 1
        : 2;

  return {
    trust,
    respect,
    loyalty,
    affection,
    fear,
    standing,
    deterrence,
    resentment,
    rivalry,
    stalledByResentment,
    reluctantDeterrenceCompliance,
    confidentialConcessionUnlocked,
    loyalDissentActive,
    posture,
    concessionCap
  };
}

