// Opt-in live play through the actual roleplay engine and save/load path.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import { RoleplayEngine } from '../game/roleplay-engine.js';
import { buildCognitivePromptPacket } from '../game/gemini-bridge.js';
import { loadLocalEnv, queryProvidersWithFailover } from '../server.mjs';

const args = process.argv.slice(2), output = args[args.indexOf('--output') + 1];
if (!args.includes('--live') || !args.includes('--output') || !output) {
  console.error('Usage: node scripts/play-dialogue-live.mjs --live --output <file>');
  process.exitCode = 1;
} else {
  const env = loadLocalEnv();
  if (!env.GROQ_API_KEY) throw new Error('Groq is not configured.');
  const generateResponse = async params => {
    const packet = buildCognitivePromptPacket(params);
    return queryProvidersWithFailover(packet, 'openai/gpt-oss-20b', { GROQ_API_KEY: env.GROQ_API_KEY },
      { preset: 'groq', model: 'openai/gpt-oss-20b', strictEndpoint: true });
  };
  let sim = new GameSimulation({ seed: 90401 }), rp = new RoleplayEngine(sim);
  const transcript = [];
  async function turn(text, rpMode = 'say') {
    const result = await rp.submitPlayerMessage('eveline_rosenthal', text, [], 'private_candor', { rpMode, generateResponse });
    if (result?.error) throw new Error(result.errorMessage);
    transcript.push({ input: text, reply: result.reply, mode: result.mode });
    return result;
  }
  await turn('How is Darian getting on with his lessons?');
  await turn('How old is he now?');
  await turn('I walk to the hall', 'do');
  const snapshot = sim.toJSON();
  sim = new GameSimulation({ seed: 90402 });
  sim.loadFromSnapshot(snapshot);
  rp = new RoleplayEngine(sim);
  const back = await turn('I return to the audience chamber', 'do');
  assert.equal(back.mode, 'SCENE_ACTION');
  await turn('What were we discussing?');
  fs.writeFileSync(output, JSON.stringify({ seed: 90401, transcript, saveReload: true }, null, 2));
  console.log('Live roleplay and save/load completed. Wrote ' + output);
}
