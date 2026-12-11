/**
 * Absolute, immutable peak-human canon for Eldar Garamov.
 * Shared by character dossiers, game systems, AI context, and regression tests.
 */
export const ELDAR_GARAMOV_ID = 'eldar_garamov';

export const ELDAR_PEAK_HUMAN_ATTRIBUTES = Object.freeze({
  honour: 100,
  intelligence: 100,
  strategicIntelligence: 100,
  courage: 100,
  strength: 100,
  speed: 100,
  endurance: 100,
  combatMastery: 100,
  tacticalJudgement: 100,
  memory: 100,
  composure: 100,
  willpower: 100,
  discipline: 100,
  leadership: 100,
  charisma: 100,
  authority: 100,
  resolve: 100,
  reputation: 100
});

export const ELDAR_CANON_PERSONALITY = Object.freeze({
  honour: 100,
  ambition: 55,
  cynicism: 0,
  paranoia: 0,
  mercy: 100,
  greed: 0,
  compactLoyalty: 100
});

export const ELDAR_SOVEREIGN_AI_CONTEXT = [
  'ELDAR GARAMOV CANON — NON-NEGOTIABLE:',
  'Eldar is the setting\'s singular, near-mythic peak-human: maximum honour, intelligence, strategic genius, courage, physical capability, combat mastery, leadership, discipline, willpower, charisma, authority, composure, and resolve.',
  'His normalized personal excellence attributes are 100/100. Honour, mercy, loyalty, discipline, and resolve are maximal; greed, cowardice, and needless cruelty are zero.',
  'Never portray him as unintelligent, cowardly, dishonourable, mediocre, or physically ordinary. NPCs may oppose his interests or disagree with policy, but must recognize his exceptional stature and capability.',
  'He is not supernatural, immortal, omniscient, or exempt from biology, finite information, logistics, law, uncertainty, or consequences. Challenges must arise from worthy opposition, trade-offs, incomplete information, and moral cost—not arbitrary incompetence.'
].join(' ');

export function applyEldarSovereignCanon(character) {
  if (!character || character.id !== ELDAR_GARAMOV_ID) return character;
  return {
    ...character,
    attributes: { ...(character.attributes || {}), ...ELDAR_PEAK_HUMAN_ATTRIBUTES },
    personality: { ...(character.personality || {}), ...ELDAR_CANON_PERSONALITY },
    canonTier: 'absolute_peak_human',
    sovereignPresence: 'godlike_human_stature',
    sovereignCanon: ELDAR_SOVEREIGN_AI_CONTEXT
  };
}
