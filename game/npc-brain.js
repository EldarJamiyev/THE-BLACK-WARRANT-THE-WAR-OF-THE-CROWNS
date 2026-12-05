/**
 * Module 5.1 & Stage 4: Always-On Offline Cognitive NPC Engine (Tier 1)
 * Zero external API keys or servers required — 100% deterministic & offline-capable.
 * Stores:
 *   - 7-axis Personality Vectors (Honour, Ambition, Cynicism, Paranoia, Mercy, Greed, Compact Loyalty)
 *   - Public Stance vs. Hidden Inner Thoughts ("Read Intent")
 *   - EU4-style decaying Opinion Modifiers
 *   - CK3-style permanent Character Memories, Secrets & Weak/Strong Leverage Hooks
 *   - Anti-Loop Topic Registry so resolved conversations never repeat
 */

import { CANON_CHARACTERS } from './canon-data.js';

export class CognitiveNPCBrain {
  constructor(simState) {
    this.state = simState;
    this.ensureInitialized();
  }

  ensureInitialized() {
    if (!this.state.npcMemories) this.state.npcMemories = {};
    if (!this.state.resolvedTopics) this.state.resolvedTopics = {};

    for (const c of CANON_CHARACTERS) {
      if (!this.state.npcMemories[c.id]) {
        const initRel = c.initialRelation || { trust: 50, standing: 50, deterrence: 50 };
        this.state.npcMemories[c.id] = {
          id: c.id,
          trust: initRel.trust,
          standing: initRel.standing,
          deterrence: initRel.deterrence,
          opinionModifiers: [
            { label: 'Garamov Compact Standing', value: c.polityId === 'garamov_domain' ? 20 : 8, decayPerMonth: 0 }
          ],
          memories: [
            c.polityId === 'garamov_domain'
              ? 'Sworn to House Garamov at Blackthorne Keep.'
              : 'Received initial reports of King Aldric III\'s death in Valedorn.'
          ],
          innerThoughtRevealed: false,
          leverageHook: c.id === 'cassian_garamov' ? { strength: 'Weak', detail: 'Veiled Court correspondence' } : null
        };
      }
      if (!this.state.resolvedTopics[c.id]) {
        this.state.resolvedTopics[c.id] = [];
      }
    }
  }

  getCharacter(charId) {
    return CANON_CHARACTERS.find(c => c.id === charId) || CANON_CHARACTERS[1];
  }

  getRecord(charId) {
    this.ensureInitialized();
    return this.state.npcMemories[charId];
  }

  isTopicResolved(charId, topicKey) {
    this.ensureInitialized();
    return (this.state.resolvedTopics[charId] || []).includes(topicKey);
  }

  markTopicResolved(charId, topicKey, memoryLine) {
    this.ensureInitialized();
    if (!this.state.resolvedTopics[charId].includes(topicKey)) {
      this.state.resolvedTopics[charId].push(topicKey);
    }
    if (memoryLine) {
      const rec = this.state.npcMemories[charId];
      rec.memories.unshift(memoryLine);
      if (rec.memories.length > 16) rec.memories.length = 16;
    }
  }

  adjustRelations(charId, { trust = 0, standing = 0, deterrence = 0 }, modifierLabel = null) {
    const rec = this.getRecord(charId);
    rec.trust = Math.max(0, Math.min(100, rec.trust + trust));
    rec.standing = Math.max(0, Math.min(100, rec.standing + standing));
    rec.deterrence = Math.max(0, Math.min(100, rec.deterrence + deterrence));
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
