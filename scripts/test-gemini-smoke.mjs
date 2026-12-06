import { loadLocalEnv, queryProvidersWithFailover } from '../server.mjs';

const env = loadLocalEnv();
const hasAny = Boolean(env.GEMINI_API_KEY || env.GROQ_API_KEY || env.OPENROUTER_API_KEY);

if (!hasAny) {
  console.warn('⚠ test:gemini-smoke skipped: no GEMINI_API_KEY / GROQ_API_KEY / OPENROUTER_API_KEY in .env');
  process.exit(0);
}

const t0 = Date.now();
const packet = {
  speaker: {
    id: 'rovan_iii',
    name: 'King Rovan III',
    title: 'King of Garam · The Winter Crown',
    publicStance: 'Respects the Garamov Compact while pressing for winter grain and Monolith readiness.',
    hiddenThought: 'Winter storms leave zero margin for wasted garrisons.'
  },
  relation: { trust: 52, standing: 60, deterrence: 58, recentMemories: [] },
  worldContext: { day: 1, season: 'Late Autumn', treasurySM: 38500, grainStoresT: 1900, blackBannerReady: 200 },
  stanceId: 'sovereign_law',
  topicLabel: 'Frostgate Outer Hall Parley',
  playerPrompt: 'King Rovan, your envoys must await my seal at Frostgate Outer Hall under the Compact. What terms does Garam bring for winter grain?',
  canonSnippets: ['Garamov Domain — 565.0 km closed frontier; Rimegard is Garam capital.']
};

const result = await queryProvidersWithFailover(packet);
const latencyMs = Date.now() - t0;

if (!result || !result.reply_text) {
  console.error(`✖ Live AI smoke failed after ${latencyMs} ms: no provider returned valid structured JSON.`);
  process.exit(1);
}

console.log(`✓ Live AI smoke passed (${latencyMs} ms) | mode=${result.mode} | provider=${result.provider} | model=${result.model}`);
console.log(`  reply_text: ${result.reply_text.slice(0, 160)}`);
