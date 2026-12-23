import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GameSimulation } from '../game/engine-core.js';
import { renderCharacterDossierModalHTML } from '../game/ui/character-dossier.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Sovereign UI Redesign: unified design tokens are linked across all 4 HTML entry points and precached in sw.js', () => {
  const tokensPath = path.join(ROOT, 'game', 'sovereign-tokens.css');
  const redesignPath = path.join(ROOT, 'game', 'sovereign-redesign.css');
  assert.ok(fs.existsSync(tokensPath), 'game/sovereign-tokens.css must exist');
  assert.ok(fs.existsSync(redesignPath), 'game/sovereign-redesign.css must exist');

  for (const page of ['game.html', 'index.html', 'showcase.html', 'black_warrant_fandom_ultimate.html']) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    assert.match(html, /sovereign-tokens\.css/, `${page} must load game/sovereign-tokens.css`);
  }
  const gameHtml = fs.readFileSync(path.join(ROOT, 'game.html'), 'utf8');
  assert.match(gameHtml, /sovereign-redesign\.css/, 'game.html must load game/sovereign-redesign.css');

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(sw, /\.\/game\/sovereign-tokens\.css/, 'sw.js must precache sovereign-tokens.css');
  assert.match(sw, /\.\/game\/sovereign-redesign\.css/, 'sw.js must precache sovereign-redesign.css');
});

test('Sovereign UI Redesign: Character Dossier matches Obsidian/Gold/Parchment architecture with single Close button, 6 ARIA tabs, live filter, and strict canon binding', () => {
  const sim = new GameSimulation({ seed: 20261224 });
  const html = renderCharacterDossierModalHTML(sim, 'eldar_garamov');

  // Single Close button (only in top header, never duplicated in footer)
  const closeMatches = html.match(/data-action="close-modal"/g) || [];
  assert.equal(closeMatches.length, 1, 'Dossier must render exactly ONE Close button');

  // 6 ARIA tabs + filter input
  for (const tab of ['overview', 'chronology', 'intel', 'relationships', 'chronicle', 'matrix']) {
    assert.match(html, new RegExp(`data-action="dossier-tab"[^>]*data-tab="${tab}"`), `Missing dossier tab: ${tab}`);
    assert.match(html, new RegExp(`data-dossier-panel="${tab}"`), `Missing dossier panel: ${tab}`);
  }
  assert.match(html, /id="sdDossierFilterInput"/, 'Dossier must render live filter input');
  assert.match(html, /sd-sidebar/, 'Dossier must render fixed left identity sidebar');
  assert.match(html, /sd-footer/, 'Dossier must render slim archival footer');

  // Strict Canon Data-Binding Guard (never mockup placeholder typos)
  assert.doesNotMatch(html, /\bIdar Garamov\b/, 'Must never copy mockup typo "Idar Garamov"');
  assert.doesNotMatch(html, /Gold\/Mo/, 'Must bind canonical Silver Marks (SM/Mo), never "Gold/Mo"');
  assert.match(html, /SM\/Mo/, 'Eldar metadata must display Silver Marks (SM/Mo)');
  assert.match(html, /ELDAR GARAMOV/, 'Eldar canonical name must render');
  assert.match(html, /Serella Garamov/, 'Serella Garamov must appear in kinship');
  assert.doesNotMatch(html, /Serella Garamov[\s\S]{0,140}Daughter/i, 'Serella Garamov is Eldar\'s sister, NEVER his daughter');
  assert.match(html, /Honour:<\/span>\s*<strong>100<\/strong>/, 'Eldar Honour must be 100/100 peak-human');
  assert.match(html, /Courage:<\/span>\s*<strong>100<\/strong>/, 'Eldar Courage must be 100/100 peak-human');
  assert.match(html, /Discipline:<\/span>\s*<strong>100<\/strong>/, 'Eldar Discipline must be 100/100 peak-human');
  assert.match(html, /Loyalty:<\/span>\s*<strong>100<\/strong>/, 'Eldar Loyalty must be 100/100 peak-human');
});

test('Sovereign UI Redesign: Audio Mixer includes live 40-track filter input and unified crimson close button', async () => {
  const { renderAudioMixerModalHTML, renderAISettingsModalHTML } = await import('../game/ui-modals.js');
  const mixerHtml = renderAudioMixerModalHTML(null, 'all');
  assert.match(mixerHtml, /id="mixerTrackSearchInput"/, 'Audio Mixer must render live track search filter');
  assert.match(mixerHtml, /bw-btn-close-crimson/, 'Audio Mixer must use unified crimson close button');
  const aiHtml = renderAISettingsModalHTML();
  assert.match(aiHtml, /bw-btn-close-crimson/, 'AI Hub must use unified crimson close button');
});
