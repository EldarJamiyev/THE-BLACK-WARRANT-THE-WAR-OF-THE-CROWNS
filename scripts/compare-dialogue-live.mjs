// Opt-in, bounded live comparison using synthetic dialogue and configured Groq and Gemini models.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { loadLocalEnv, queryProvidersWithFailover } from '../server.mjs';
import { resolveDialogueScene } from '../game/dialogue-runtime.js';

const cases = [
  { id: 'eveline_family', prompts: ['How is Darian getting on with his lessons?', 'Remind me how old he is, and what you want for him.'] },
  { id: 'private_room', prompts: ['Come to the private chambers.', 'What were we discussing before we moved?'] }
];
const args = process.argv.slice(2);
const output = args[args.indexOf('--output') + 1];
if (!args.includes('--live') || !args.includes('--output') || !output) {
  console.error('Usage: node scripts/compare-dialogue-live.mjs --live --output <directory>');
  process.exitCode = 1;
} else {
  const env = loadLocalEnv();
  const candidates = [
    { provider: 'groq', model: 'openai/gpt-oss-120b', env: { GROQ_API_KEY: env.GROQ_API_KEY } },
    { provider: 'mistral', model: 'mistral-small-latest', env: { MISTRAL_API_KEY: env.MISTRAL_API_KEY } }
  ];
  const models = candidates.filter(c => Object.values(c.env).every(Boolean));
  if (models.length < 2) throw new Error('Configured Groq and Mistral keys are required.');
  const ordered = [...models].sort(() => crypto.randomInt(2) ? 1 : -1);
  const review = [], key = {}, metrics = [];
  for (let index = 0; index < ordered.length; index++) {
    const candidate = ordered[index], model = candidate.model, alias = String.fromCharCode(65 + index);
    key[alias] = candidate.provider + ':' + model;
    for (const fixture of cases) {
      const turns = [], history = [];
      let scene = { locationId: 'blackthorne_keep', room: 'audience_chamber', revision: 0 };
      const started = Date.now();
      let failure = null;
      for (const prompt of fixture.prompts) {
        const packet = {
          speaker: { id: 'eveline_rosenthal', name: 'Lady Eveline Rosenthal', title: 'Principal Envoy',
            age: 31, role: 'household_envoy', publicStance: 'Darian’s mother and Eldar’s former companion.',
            relationshipBond: { type: 'former_companion_and_co_parent', status: 'Independent envoy, not Eldar’s wife.' } },
          scene, requestedRoom: fixture.id === 'private_room' && turns.length === 0 ? 'private_chambers' : null,
          canonFacts: [{ name: 'Darian', age: 13 }], relation: { shortTermTurns: history },
          worldContext: { day: 1 }, playerPrompt: prompt, rpMode: 'say'
        };
        const result = await queryProvidersWithFailover(packet, model, candidate.env,
          { preset: candidate.provider, model, strictEndpoint: true });
        if (result.error || !result.reply_text || result.model !== model) {
          failure = 'Provider did not return the requested model (status ' + (result.errorCode || 'mismatch') + ')'; break;
        }
        turns.push({ prompt, reply: result.reply_text });
        history.push({ player: prompt, npc: result.reply_text });
        scene = resolveDialogueScene(scene, result.scene_update, { coLocated: true, requestedRoom: packet.requestedRoom });
      }
      review.push({ alias, caseId: fixture.id, turns, incomplete: Boolean(failure) });
      metrics.push({ alias, caseId: fixture.id, elapsedMs: Date.now() - started, failure });
    }
  }
  fs.mkdirSync(path.resolve(output), { recursive: true });
  fs.writeFileSync(path.join(output, 'review.json'), JSON.stringify(review, null, 2));
  fs.writeFileSync(path.join(output, 'key.json'), JSON.stringify({ key, metrics }, null, 2));
  console.log('Wrote blinded review and separate model key. Completed ' + review.filter(r => !r.incomplete).length + '/' + review.length + ' cases.');
  if (review.some(r => r.incomplete)) process.exitCode = 1;
}
