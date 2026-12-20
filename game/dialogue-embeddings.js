// Local distributional word embeddings. Training text is public, hand-authored
// domain vocabulary. No player text is sent to a provider.
const DIM = 96;
export const MEMORY_EMBEDDING_VERSION = 'court-ppmi-rp-v1';
const CORPUS = [
  'A parent cares for a child. A mother and father discuss their son and his education.',
  'A family worries about children. The daughter needs a teacher and the boy attends lessons.',
  'A promise is a pledge. An oath commits someone to a future obligation.',
  'A broken vow damages trust. Keeping a commitment restores confidence.',
  'A spouse is a husband or wife. Marriage and a former companion have different histories.',
  'A diplomat carries a dispatch. An envoy negotiates with delegated authority.',
  'A treaty requires ratification. A representative may propose terms without authority to sign.',
  'A merchant trades goods at a market. Commerce depends on roads and contracts.',
  'Grain feeds people. Bread and food shortages cause hunger after a poor harvest.',
  'A granary stores wheat. Winter supply and harvest yields affect food prices.',
  'A ruler collects taxes. Treasury revenue pays for roads and public works.',
  'A governor manages a province. Local petitions concern civil administration.',
  'A traveler walks from the hall to the study. A companion follows into another room.',
  'A guest sits in a chair. Standing and sitting change posture without changing location.',
  'A letter is private. A witness knows what they saw and a courier reports what they heard.',
  'A rumor is unverified. Evidence and testimony establish a claim.',
  'A disagreement causes resentment. An apology can repair a damaged relationship.',
  'A person refuses a request. Consent must be voluntary and can be withdrawn.',
  'A succession concerns inheritance. An heir inherits a title after the ruler dies.',
  'An alliance is a diplomatic pact. Negotiations may end in an agreement or refusal.',
  'A rebellion challenges a ruler. Unrest grows when taxes and shortages rise.',
  'A campaign changes territorial control. Occupation differs from permanent ownership.'
];
function tokens(text) {
  return String(text || '').toLowerCase().match(/[a-z0-9]+/g)?.filter(t => t.length > 1) || [];
}
function hash(text, seed = 2166136261) {
  let h = seed >>> 0;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h;
}
function normalize(v) {
  const norm = Math.sqrt(v.reduce((sum, n) => sum + n * n, 0));
  return norm ? v.map(n => n / norm) : v;
}
let model;
function train() {
  const counts = new Map(), contexts = new Map(), frequency = new Map();
  let total = 0;
  for (const sentence of CORPUS) {
    const words = tokens(sentence);
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      frequency.set(word, (frequency.get(word) || 0) + 1);
      for (let j = Math.max(0, i - 4); j <= Math.min(words.length - 1, i + 4); j++) {
        if (j === i || words[j] === word) continue;
        const ctx = words[j], key = word + ':' + ctx;
        counts.set(key, (counts.get(key) || 0) + 1);
        contexts.set(ctx, (contexts.get(ctx) || 0) + 1);
        total++;
      }
    }
  }
  const vectors = new Map();
  for (const [key, count] of counts) {
    const [word, ctx] = key.split(':');
    const pmi = Math.max(0, Math.log(count * total / ((frequency.get(word) || 1) * 7 * (contexts.get(ctx) || 1))));
    if (!pmi) continue;
    const vector = vectors.get(word) || Array(DIM).fill(0);
    const h = hash(ctx);
    vector[h % DIM] += (h & 0x80000000 ? 1 : -1) * pmi;
    vectors.set(word, vector);
  }
  for (const [word, vector] of vectors) vectors.set(word, normalize(vector));
  return { vectors, frequency };
}
export function embedDialogueText(text) {
  model ||= train();
  const vector = Array(DIM).fill(0);
  for (const word of tokens(text)) {
    const known = model.vectors.get(word);
    if (known) {
      const weight = 1 / Math.sqrt(1 + Math.log(1 + (model.frequency.get(word) || 1)));
      for (let i = 0; i < DIM; i++) vector[i] += known[i] * weight;
    }
    // Stable subword features retain names and unseen words.
    const padded = '^' + word + '$';
    for (let i = 0; i < padded.length - 2; i++) {
      const h = hash(padded.slice(i, i + 3));
      vector[h % DIM] += (h & 0x80000000 ? 1 : -1) * 0.055;
    }
  }
  return normalize(vector);
}
export function embeddingSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== DIM || b.length !== DIM) return 0;
  return a.reduce((sum, n, i) => sum + n * b[i], 0);
}
export function cachedMemoryEmbedding(cache, text) {
  const key = MEMORY_EMBEDDING_VERSION + ':' + hash(String(text));
  const existing = cache[key];
  if (existing?.text === text && Array.isArray(existing.vector)) return existing.vector;
  const vector = embedDialogueText(text).map(n => Math.round(n * 10000) / 10000);
  cache[key] = { text: String(text), vector };
  const keys = Object.keys(cache);
  if (keys.length > 192) for (const old of keys.slice(0, keys.length - 192)) delete cache[old];
  return vector;
}
