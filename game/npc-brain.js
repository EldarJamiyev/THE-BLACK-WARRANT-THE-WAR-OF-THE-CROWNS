/**
 * Module 5.1 & Stage 4 (v2.0): Cognitive NPC Engine (54 Profiles · 7 Axes · 3-Tier Memory)
 * Zero external API keys required for deterministic offline play; seamlessly pairs
 * with live multi-provider AI when running locally.
 *   - Supports all 42 Canonical NPCs + 12 Regional Leaders (54 total)
 *   - Isolated Per-NPC 3-Tier Memory:
 *       1. Short-Term Buffer (last 8 verbatim exchanges)
 *       2. Episodic Promise & Event Ledger (promises, deadlines, disputes, evidence)
 *       3. Long-Term Rolling Summary (auto-compressed every 12 turns)
 *   - 7-Axis Relationships: trust, standing, deterrence, respect, loyalty, affection, resentment
 *   - Anti-Loop Topic Registry so resolved conversations never repeat verbatim
 */

import { ALL_COGNITIVE_NPCS, getFullCharacterProfile } from './npc-dossiers.js';

export class CognitiveNPCBrain {
  constructor(simState) {
    this.state = simState;
    this.ensureInitialized();
  }

  ensureInitialized() {
    if (!this.state.npcMemories) this.state.npcMemories = {};
    if (!this.state.resolvedTopics) this.state.resolvedTopics = {};

    for (const c of ALL_COGNITIVE_NPCS) {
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
            c.polityId === 'garamov_domain'
              ? 'Sworn to House Garamov at Blackthorne Keep.'
              : 'Received initial reports of King Aldric III\'s death in Valedorn.'
          ],
          shortTerm: [],
          episodic: [],
          archiveLog: [],
          longTermSummary: '',
          turnCount: 0,
          innerThoughtRevealed: false,
          leverageHook: c.id === 'cassian_garamov' ? { strength: 'Weak', detail: 'Veiled Court correspondence' } : null
        };
      } else {
        const rec = this.state.npcMemories[c.id];
        if (!Array.isArray(rec.shortTerm)) rec.shortTerm = [];
        if (!Array.isArray(rec.episodic)) rec.episodic = [];
        if (!Array.isArray(rec.archiveLog)) rec.archiveLog = [];
        if (typeof rec.longTermSummary !== 'string') rec.longTermSummary = '';
        if (typeof rec.turnCount !== 'number') rec.turnCount = 0;
        if (rec.respect == null) rec.respect = rec.standing ?? 50;
        if (rec.loyalty == null) rec.loyalty = 50;
        if (rec.affection == null) rec.affection = 45;
        if (rec.fear == null) rec.fear = Math.round((rec.deterrence ?? 50) * 0.5);
        if (rec.resentment == null) rec.resentment = 10;
      }
      if (!this.state.resolvedTopics[c.id]) {
        this.state.resolvedTopics[c.id] = [];
      }
    }
  }

  getCharacter(charId) {
    const base = ALL_COGNITIVE_NPCS.find(c => c.id === charId) || ALL_COGNITIVE_NPCS[1];
    return getFullCharacterProfile(base, this.state);
  }

  getAllCharacters() {
    return ALL_COGNITIVE_NPCS.map(c => getFullCharacterProfile(c, this.state));
  }

  getRecord(charId) {
    this.ensureInitialized();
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
   * Compresses short-term history into longTermSummary automatically every 12 turns.
   */
  recordExchange(charId, { playerText = '', npcReply = '', day = 1, episodicWrites = [] } = {}) {
    const rec = this.getRecord(charId);
    rec.turnCount = (rec.turnCount || 0) + 1;
    if (!Array.isArray(rec.archiveLog)) rec.archiveLog = [];

    if (playerText) {
      rec.shortTerm.push({ day, speaker: 'Eldar', text: String(playerText).slice(0, 260) });
    }
    if (npcReply) {
      rec.shortTerm.push({ day, speaker: charId, text: String(npcReply).slice(0, 320) });
    }
    if (playerText || npcReply) {
      rec.archiveLog.push({
        turn: rec.turnCount,
        day,
        player: String(playerText || '').slice(0, 320),
        npc: String(npcReply || '').slice(0, 380)
      });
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

    if (Array.isArray(episodicWrites)) {
      for (const ew of episodicWrites.slice(0, 4)) {
        if (!ew?.summary) continue;
        rec.episodic.unshift({
          id: `ep_${rec.turnCount}_${rec.episodic.length}`,
          kind: String(ew.kind || 'NOTE').toUpperCase(),
          summary: String(ew.summary).slice(0, 220),
          issuedDay: day,
          deadlineDay: ew.deadline_days ? day + Number(ew.deadline_days) : null,
          resolved: false,
          importance: Number(ew.importance ?? 0.6)
        });
        rec.memories.unshift(`[${String(ew.kind || 'NOTE').toUpperCase()}] ${String(ew.summary).slice(0, 160)}`);
      }
      if (rec.episodic.length > 500) rec.episodic.length = 500;
      if (rec.memories.length > 100) rec.memories.length = 100;
    }

    return rec;
  }

  /**
   * Retrieve keyword-matched memories across the unlimited historical archiveLog & episodic ledger
   * so events from hundreds of turns/days ago remain recallable.
   */
  getRelevantMemories(charId, queryText = '', limit = 5) {
    const rec = this.getRecord(charId);
    const terms = String(queryText || '').toLowerCase().split(/\W+/).filter(w => w.length >= 4);
    if (!terms.length || !Array.isArray(rec.archiveLog) || !rec.archiveLog.length) {
      return (rec.memories || []).slice(0, limit);
    }
    const scored = rec.archiveLog.map((entry, idx) => {
      const hay = `${entry.player} ${entry.npc}`.toLowerCase();
      let score = 0;
      for (const t of terms) if (hay.includes(t)) score += 2;
      return { idx, score, line: `Day ${entry.day} (Turn ${entry.turn}): Eldar "${entry.player.slice(0, 80)}" -> ${entry.npc.slice(0, 110)}` };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score || b.idx - a.idx);
    return scored.slice(0, limit).map(x => x.line);
  }

  /**
   * Reset a single character's accumulated chat transcript/memories back to clean canon Day 1 state
   * (useful after an out-of-character or aligned cloud reply pollutes a character's ledger).
   */
  clearCharacterMemory(charId) {
    this.ensureInitialized();
    const base = ALL_COGNITIVE_NPCS.find(c => c.id === charId);
    const initRel = base?.initialRelation || { trust: 50, standing: 50, deterrence: 50 };
    const prev = this.state.npcMemories[charId] || {};
    this.state.npcMemories[charId] = {
      ...prev,
      id: charId,
      trust: initRel.trust,
      standing: initRel.standing,
      deterrence: initRel.deterrence,
      respect: initRel.respect ?? Math.round((initRel.trust + initRel.standing) * 0.5),
      loyalty: initRel.loyalty ?? (base?.polityId === 'garamov_domain' ? 78 : 42),
      affection: initRel.affection ?? (charId === 'aliya_jamiyeva' ? 86 : 45),
      fear: initRel.fear ?? Math.round((initRel.deterrence ?? 50) * 0.5),
      resentment: initRel.resentment ?? 8,
      memories: [
        base?.polityId === 'garamov_domain'
          ? 'Sworn to House Garamov at Blackthorne Keep.'
          : 'Received initial reports of King Aldric III\'s death in Valedorn.'
      ],
      shortTerm: [],
      episodic: [],
      archiveLog: [],
      longTermSummary: '',
      turnCount: 0,
      innerThoughtRevealed: false
    };
    this.state.resolvedTopics[charId] = [];
    return this.state.npcMemories[charId];
  }

  adjustRelations(
    charId,
    { trust = 0, standing = 0, deterrence = 0, respect = 0, loyalty = 0, affection = 0, resentment = 0 },
    modifierLabel = null
  ) {
    const rec = this.getRecord(charId);
    const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
    rec.trust = clamp(rec.trust + trust);
    rec.standing = clamp(rec.standing + standing);
    rec.deterrence = clamp(rec.deterrence + deterrence);
    rec.respect = clamp((rec.respect ?? 50) + (respect || Math.round(standing * 0.5)));
    rec.loyalty = clamp((rec.loyalty ?? 50) + loyalty);
    rec.affection = clamp((rec.affection ?? 45) + affection);
    rec.fear = clamp(Math.round(rec.deterrence * 0.65));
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
}
