/**
 * Phase 6.8 — Visual Artisan Transformation ("The Illuminated Sovereign Edition")
 * Certification Suite: verifies Artisan theme registration, SW precache,
 * 3-column Settlement Hub, Open Book Character Dossier, Candlelit Parley Stage
 * (with 7-axis gauges & wax-sealed Evidence Cards), Tabletop Tactical War-Map,
 * and 3-column Sovereign Audio Mixer (with illustrated biome cards & 40-track scroll).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  renderSettlementHubHTML,
  renderDialogueStageHTML,
  renderAudioMixerModalHTML,
  renderAISettingsModalHTML
} from '../game/ui-modals.js';
import { renderCharacterDossierModalHTML } from '../game/ui/character-dossier.js';
import { renderLeftRailHTML } from '../game/ui-chrome.js';
import { renderCourtPresenceHTML } from '../game/ui/court-presence.js';
import { CANON_SETTLEMENTS, EXTENDED_CHARACTER_PORTRAITS, formatArtUrl, getCharacterPortraitMarkup, resolveCharacterIllustratedArt } from '../game/canon-data.js';
import { ALL_COGNITIVE_NPCS, isDeceasedHistoricalCharacter } from '../game/npc-dossiers.js';
import { GameSimulation } from '../game/engine-core.js';
import { invalidateSelectorCache, selectSettlementPresence } from '../game/selectors/world-intelligence.js';
import { GAZETTEER_LOCATIONS } from '../game/world-gazetteer.js';

const ROOT = process.cwd();

test('Phase 6.8: Artisan theme CSS exists, is linked in game.html, and precached in sw.js', () => {
  const cssPath = path.join(ROOT, 'game', 'artisan-theme.css');
  assert.ok(fs.existsSync(cssPath), 'game/artisan-theme.css must exist');
  const css = fs.readFileSync(cssPath, 'utf8');
  assert.match(css, /--oak-deep:/, 'artisan-theme.css defines dark-oak tokens');
  assert.match(css, /\.artisan-wax-seal/, 'artisan-theme.css defines crimson wax seal styling');
  assert.match(css, /\.artisan-vellum-sheet/, 'artisan-theme.css defines vellum parchment styling');
  assert.match(css, /\.artisan-mixer-grid/, 'artisan-theme.css defines 3-column Sovereign Audio Mixer grid');

  const html = fs.readFileSync(path.join(ROOT, 'game.html'), 'utf8');
  assert.match(html, /href="\.\/game\/artisan-theme\.css"/, 'game.html links artisan-theme.css');
  assert.match(html, /class="artisan-crown-banner"/, 'game.html renders carved-oak crown banner');
  assert.match(html, /class="battle-shell artisan-battle-table artisan-oak-frame"/, 'game.html applies tabletop war-map frame');
  assert.match(html, /Division Selectors/, 'game.html renders grouped tactical command console');

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(sw, /\.\/game\/artisan-theme\.css/, 'sw.js precaches artisan-theme.css');
});

test('Phase 6.8: Left Statecraft Rail preserves all 13 drawers with labeled oak-and-brass styling & wax seal', () => {
  const sim = new GameSimulation({ seed: 6801 });
  const html = renderLeftRailHTML(sim, 'court', { court: 2 });
  const matches = html.match(/data-drawer="/g) || [];
  assert.equal(matches.length, 15, 'All 15 LEFT_DRAWERS, including Blackthorne Academy, the Deep Reach and Blackfrost Frontier, must remain mounted');
  assert.match(html, /artisan-wax-seal/, 'Active drawer renders crimson wax seal');
  assert.match(html, /rail-btn-title/, 'Rail buttons render labeled oak-and-brass text');
});

test('Phase 6.8: Settlement Hub renders 3-column Blackthorne Keep hall with 6+ figures gallery', () => {
  const sim = new GameSimulation({ seed: 6801 });
  const blackthorne = CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
  assert.ok(blackthorne, 'Blackthorne Keep canon settlement exists');

  const html = renderSettlementHubHTML(blackthorne, 'lords_hall', sim);
  assert.match(html, /artisan-settlement-hub/, 'Settlement Hub uses artisan 3-column layout');
  assert.match(html, /data-testid="settlement-hub-governance"/, 'Preserves settlement-hub-governance testid');
  assert.match(html, /Court &amp; Figures Present/i, 'Renders right-column Court & Figures Present gallery');
  assert.match(html, /artisan-vellum-sheet/, 'Renders vellum scroll lore panel');
  assert.match(html, /Eldar Garamov/, 'Displays Eldar Garamov in Blackthorne Keep');
  assert.match(html, /Aliya Jamiyeva/, 'Displays Aliya Jamiyeva in Blackthorne Keep');
  assert.match(html, /Lord Mathias Wrenford/, 'Displays the Seneschal in the Officers, Counsel & Wardens band');
  assert.match(html, /Mistress Isolde Fenwick/, 'Displays the resident physician in the Officers, Counsel & Wardens band');
  assert.match(html, /Ser Tristan Valehart/, 'Displays the Keeper of the Stables in the Officers, Counsel & Wardens band');
  assert.match(html, /Lady Eveline Rosenthal/, 'Eveline Rosenthal appears in the court');
  assert.match(html, /Ser Malcolm Greymark/, 'Malcolm Greymark appears in the court');
  assert.match(html, /Lord Hugh Fenmere/, 'Hugh Fenmere appears in the court');
  assert.match(html, /Lord Alistair Penrose/, 'Alistair Penrose appears in the court');
  assert.match(html, /Ser Roland Ashcombe/, 'Roland Ashcombe appears in the court');
  assert.match(html, /Master Benedict Crownhall/, 'Benedict Crownhall appears in the court');
  assert.match(html, /Master Corvin Steelwright/, 'Corvin Steelwright appears in the court');
  assert.match(html, /Lord Garrick Morn/, 'Garrick Morn appears in the court');
  assert.match(html, /Ser Oswin Fletcher/, 'Oswin Fletcher appears in the court');
  assert.match(html, /Master Edric Stoneward/, 'Edric Stoneward appears in the court');
  assert.match(html, /Lord Roderic Vale/, 'Roderic Vale appears in the court');
  assert.match(html, /Ser Gareth Blackthorn/, 'Gareth Blackthorn appears in the court');
  assert.match(html, /Commander Halric Voss/, 'Halric Voss appears in the court');
  assert.match(html, /Ser Brynn Calder/, 'Brynn Calder appears in the court');
  assert.match(html, /Captain Torren Reed/, 'Torren Reed appears in the court');
  assert.match(html, /Lady Evelyne Marcell/, 'Evelyne Marcell appears in the court');
  assert.match(html, /Lady Beatrice Fenwick/, 'Beatrice Fenwick appears in the court');
  assert.match(html, /Mistress Nella Reed/, 'Nella Reed appears in the court');
  assert.match(html, /Lady Ysoria Vale/, 'Ysoria Vale appears in the court');
  assert.match(html, /The Ladies of Blackthorne Keep/, 'Renders the Ladies of Blackthorne Keep social circle');
});

test('Phase 6.8: Character Dossier renders open two-page archival book with dropcap & epistemic separation', () => {
  const sim = new GameSimulation({ seed: 6801 });
  const html = renderCharacterDossierModalHTML(sim, 'eldar_garamov');
  assert.match(html, /artisan-book-dossier/, 'Dossier uses open-book leather frame');
  assert.match(html, /artisan-book-spread/, 'Dossier renders two-page book spread');
  assert.match(html, /artisan-dropcap/, 'Biography uses illuminated dropcap initial');
  assert.match(html, /Secrets &amp; Intelligence/, 'Preserves Secrets & Intelligence epistemic panel');
  assert.match(html, /100\/100|Peak-Human/i, 'Preserves Eldar Garamov peak-human canon');
});

test('Phase 6.8: Candlelit Sovereign Parley Stage preserves 7-axis gauges and wax-sealed Evidence Cards', () => {
  const sim = new GameSimulation({ seed: 6801 });
  const aliya = ALL_COGNITIVE_NPCS.find(c => c.id === 'aliya_jamiyeva') || ALL_COGNITIVE_NPCS[0];
  const record = sim.state.relationships?.[aliya.id] || {
    trust: 80, standing: 80, deterrence: 50, respect: 95, loyalty: 95, affection: 90, resentment: 0,
    memories: ['Sworn Compact at Blackthorne Keep.']
  };
  const html = renderDialogueStageHTML({
    character: aliya,
    record,
    scene: 'Morning light filters across Blackthorne Keep as maps are unrolled.',
    availableTopics: [{ id: 1, label: 'Compact Law' }],
    stances: [{ id: 'sovereign_law', label: 'Sovereign Law', desc: 'Compact protocol' }],
    evidenceCards: [{ id: 1, evidenceTag: 'Sovereign Standing & Regency Writ', summary: 'Eldar rules the self-governing Garamov Domain.' }],
    interjection: null
  }, 'sovereign_law', ['We hold the Compact by law and by watch.'], null, { sim });
  assert.match(html, /artisan-parley-stage/, 'Parley stage uses candlelit artisan frame');
  assert.match(html, /data-testid="ai-mode-badge"/, 'Parley visibly identifies its active AI mode');
  assert.match(html, /id="parleyQuickModelSelect"/, 'Parley renders the selector wired to the delegated change handler');
  assert.match(html, /data-testid="parley-quick-model-switcher"/, 'Quick model selector has a testable wrapper');
  assert.match(html, /aria-label="Quick Parley AI model"/, 'Quick model selector is accessible');
  assert.match(html, /OFFLINE FALLBACK|LIVE (?:LOCAL|OLLAMA|OPENROUTER|GEMINI|GROQ|MISTRAL|ANTHROPIC|CUSTOM|CLOUD|OPENAI_COMPAT)/i,
    'Parley mode label must remain classifiable by the E2E verifier');
  assert.match(html, /data-testid="parley-7-axis-gauges"/, 'Preserves 7-axis gauges container');
  const gaugeMatches = html.match(/class="rel-gauge"/g) || [];
  assert.equal(gaugeMatches.length, 7, 'All 7 relationship gauges must render');
  assert.match(html, /artisan-evidence-card/, 'Evidence cards use vellum scroll styling');
  assert.match(html, /artisan-evidence-seal/, 'Evidence cards render crimson wax seals');
});

test('Phase 6.8: Sovereign Audio Mixer renders 3-column acoustic console, brass sliders, 4 non-musical atmospheres & 40-track library', () => {
  const html = renderAudioMixerModalHTML(null, 'all');
  assert.match(html, /data-testid="audio-mixer-modal"/, 'Preserves audio-mixer-modal testid');
  assert.match(html, /artisan-mixer-grid/, 'Uses 3-column artisan acoustic grid');
  assert.match(html, /class="mixer-track-list artisan-vellum-sheet"/, 'Preserves .mixer-track-list on vellum scroll');
  assert.match(html, /artisan-brass-slider/, 'Uses tactile metallic brass range sliders');
  assert.match(html, /data-testid="mixer-soundscape-layers"/, 'Preserves soundscape layer tuning testid');
  const biomeCards = html.match(/class="artisan-biome-card/g) || [];
  assert.equal(biomeCards.length, 4, 'Renders all 4 non-musical Environmental Atmosphere cards');
  assert.match(html, /Mountain Wind &amp; Snow/, 'Includes Mountain Wind & Snow atmosphere card');
  assert.match(html, /Marsh Rain &amp; Water/, 'Includes Marsh Rain & Water atmosphere card');
  assert.match(html, /Great Hall Hearth Air/, 'Includes Great Hall Hearth Air atmosphere card');
  assert.match(html, /Steppe Gale &amp; Dust/, 'Includes Steppe Gale & Dust atmosphere card');
});

test('Phase 6.10: Artisan theme covers title screen, bottom dock, minimap, outliner, generic modals, command palette & tooltips', () => {
  const css = fs.readFileSync(path.join(ROOT, 'game', 'artisan-theme.css'), 'utf8');
  const requiredSelectors = [
    '#titleScreen .artisan-ruler-card',
    '#titleScreen #selectedSovereignCard.artisan-vellum-sheet',
    '.bottom-rpg-dock',
    '.selected-force-strip',
    '.zoom-pill',
    '.minimap-hud',
    '.outliner-tabs',
    '.lens-btn',
    '.settlement-hub:not(.artisan-settlement-hub):not(.artisan-mixer-modal)',
    '.dilemma-card',
    '.pause-card',
    '.cmd-palette-modal',
    '.feedback-banner',
    '.map-hover-tooltip',
    '.ck-tooltip'
  ];
  for (const sel of requiredSelectors) {
    assert.ok(css.includes(sel), `artisan-theme.css must style ${sel}`);
  }
});

test('Phase 6.11: Cognitive Engine & Neural Portal Hub renders Artisan cards and sw.js precaches only existing assets', () => {
  const html = renderAISettingsModalHTML();
  assert.match(html, /artisan-ai-modal/, 'Cognitive Engine modal uses artisan-ai-modal');
  assert.match(html, /COGNITIVE ENGINE &amp; NEURAL PORTAL HUB/, 'Renders AI Studio title');
  assert.match(html, /artisan-engine-grid/, 'Renders 2-column Detected Engines status grid');
  assert.match(html, /artisan-arch-grid/, 'Renders Cognitive Architecture preset card grid');
  assert.match(html, /artisan-selected-ribbon/, 'Active preset card displays SELECTED corner ribbon');
  assert.match(html, /id="aiSettingsForm"/, 'Preserves aiSettingsForm ID');

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const precacheSection = sw.slice(sw.indexOf('PRECACHE_URLS'), sw.indexOf('];'));
  const urls = precacheSection.match(/'\.\/[^']+'/g) || [];
  assert.ok(urls.length >= 10, 'sw.js must list core precache URLs');
  for (const qUrl of urls) {
    const relPath = qUrl.slice(3, -1);
    assert.ok(fs.existsSync(path.join(ROOT, relPath)), `Missing precache asset: ${relPath}`);
  }
});

const PEAK_SIX_PORTRAIT_IDS = Object.freeze([
  'ilyan_serat',
  'haldor_skarn',
  'rhela_taryn',
  'berric_kest',
  'tavren_sarven',
  'edran_sarven'
]);

test('Phase 6.12: All six Peak Six authored portraits retain raster gameplay fallbacks', () => {
  const byId = new Map(ALL_COGNITIVE_NPCS.map(character => [character.id, character]));
  for (const id of PEAK_SIX_PORTRAIT_IDS) {
    const character = byId.get(id);
    assert.ok(character, `Peak Six cognitive character missing: ${id}`);

    const sourceSvg = `assets/art/characters/peak-six-${id}.svg`;
    const expectedRaster = EXTENDED_CHARACTER_PORTRAITS[id];
    assert.ok(fs.existsSync(path.join(ROOT, sourceSvg)), `Missing authored Peak Six source portrait: ${sourceSvg}`);
    assert.ok(expectedRaster, `${id} must retain a canonical raster gameplay portrait`);
    assert.doesNotMatch(expectedRaster, /\.svg$/i, `${id} gameplay portrait must remain raster`);
    assert.ok(fs.existsSync(path.join(ROOT, expectedRaster)), `Missing raster gameplay portrait: ${expectedRaster}`);
    assert.equal(resolveCharacterIllustratedArt(character), expectedRaster, `${id} must resolve through the established raster fallback`);

    const markup = getCharacterPortraitMarkup(character, 'portrait-thumb');
    assert.match(markup, /data-portrait-tier="1"/, `${id} must resolve as Tier 1 illustrated art`);
    assert.ok(markup.includes(`data-full-art="${formatArtUrl(expectedRaster)}"`), `${id} dossier must retain its raster portrait source`);
    assert.doesNotMatch(markup, /peak-six-[a-z_]+\.svg/i, `${id} SVG source must not enter the gameplay portrait markup`);
  }
});

test('Phase 6.13: Every registered cognitive character resolves to an existing illustrated portrait asset', () => {
  assert.equal(ALL_COGNITIVE_NPCS.length, 139, 'The authoritative cognitive roster remains 139 characters');
  const unresolved = ALL_COGNITIVE_NPCS
    .filter(character => {
      const art = resolveCharacterIllustratedArt(character);
      return !art || !fs.existsSync(path.join(ROOT, art));
    })
    .map(character => character.id);
  assert.deepEqual(unresolved, [], 'Every registered cognitive character must resolve to an existing character artwork file');
});

test('Phase 6.13a: Darian Garamov resolves to his uploaded House portrait in gameplay', () => {
  const expected = 'assets/art/characters/Darian Garamov — The Acknowledged Son of House Garamov.jpg';
  const darian = ALL_COGNITIVE_NPCS.find(character => character.id === 'darian_garamov');

  assert.ok(darian, 'Darian remains in the registered cognitive character roster');
  assert.equal(darian.art, expected, 'Darian’s family-canon character record must use the uploaded JPEG');
  assert.equal(EXTENDED_CHARACTER_PORTRAITS.darian_garamov, expected, 'The shared portrait fallback must use the same JPEG');
  assert.equal(resolveCharacterIllustratedArt(darian), expected, 'Gameplay portrait resolution must choose Darian’s uploaded JPEG');
  assert.ok(fs.existsSync(path.join(ROOT, expected)), 'The canonical gameplay portrait file must exist');

  const markup = getCharacterPortraitMarkup(darian, 'portrait-thumb');
  assert.ok(markup.includes(`data-full-art="${formatArtUrl(expected)}"`), 'Darian’s character portrait markup must expose the uploaded JPEG as its full artwork');
});

test('Phase 6.14: All 138 registered characters remain visible at their canonical home or as an away/memorial record', () => {
  const sim = new GameSimulation({ seed: 6814 });
  const canonicalIds = new Set(CANON_SETTLEMENTS.map(settlement => settlement.id));

  assert.equal(CANON_SETTLEMENTS.length, 120, 'The canonical location directory remains 120 locations');
  assert.equal(new Set(CANON_SETTLEMENTS.map(settlement => settlement.id)).size, 120, 'Canonical location IDs remain unique');
  assert.equal(GAZETTEER_LOCATIONS.length, 120, 'The authoritative gazetteer remains 120 locations');

  for (const character of ALL_COGNITIVE_NPCS) {
    const life = sim.state.livingRealm?.characterLives?.[character.id] || null;
    const isMemorial = isDeceasedHistoricalCharacter(character) || life?.tier === 'historical_record';
    const homeId = isMemorial
      ? (character.locationId || life?.homeLocationId)
      : (life?.homeLocationId || character.locationId);

    assert.ok(homeId, `${character.id} must have a canonical home location`);
    assert.ok(canonicalIds.has(homeId), `${character.id} has invalid home location: ${homeId}`);

    const presence = selectSettlementPresence(sim, homeId);
    const records = [...presence.present, ...presence.inTransit, ...presence.memorials]
      .filter(entry => entry.id === character.id);
    assert.equal(records.length, 1, `${character.id} must appear exactly once at home or in its away/memorial record`);
  }
});

test('Phase 6.15: Runtime presence tracks a travelling character at both the home and intended destination', () => {
  const sim = new GameSimulation({ seed: 6815 });
  const character = ALL_COGNITIVE_NPCS.find(entry =>
    entry.id !== 'eldar_garamov' && !isDeceasedHistoricalCharacter(entry)
  );
  assert.ok(character, 'A non-player living character is available for the travel test');

  const life = sim.state.livingRealm.characterLives[character.id];
  assert.ok(life, `${character.id} must have a live character record`);
  const homeId = life.homeLocationId || character.locationId;
  const destination = CANON_SETTLEMENTS.find(settlement => settlement.id !== homeId);
  assert.ok(destination, 'A distinct canonical destination is available');

  life.locationId = homeId;
  life.homeLocationId = homeId;
  life.travelStatus = 'traveling';
  life.intendedDestinationId = destination.id;
  invalidateSelectorCache(sim);

  const homePresence = selectSettlementPresence(sim, homeId);
  const destinationPresence = selectSettlementPresence(sim, destination.id);
  assert.ok(homePresence.inTransit.some(entry => entry.id === character.id), 'Home location must show the character away/in transit');
  assert.ok(destinationPresence.inTransit.some(entry => entry.id === character.id), 'Destination must show the character as arriving');
});




test('Phase 6.16: Dossier artwork stretches the identity portrait and bounds landscape memory plates', () => {
  const css = fs.readFileSync(path.join(ROOT, 'game', 'artisan-theme.css'), 'utf8');
  const ruleBody = (selector) => {
    const exact = '\n' + selector + ' {';
    let position = css.lastIndexOf(exact);
    if (position < 0) position = css.lastIndexOf('\n' + selector + ',');
    assert.ok(position >= 0, 'Missing CSS rule: ' + selector);
    const open = css.indexOf('{', position);
    const close = css.indexOf('}', open);
    assert.ok(open >= 0 && close > open, 'Malformed CSS rule: ' + selector);
    return css.slice(open + 1, close);
  };

  const bookPortrait = ruleBody('.artisan-book-portrait');
  assert.match(bookPortrait, /aspect-ratio:\s*3\s*\/\s*4/i);
  assert.match(bookPortrait, /width:\s*clamp\(/i);

  const coverBlock = css.match(/(?:^|\n)\.artisan-book-portrait > \.dossier-portrait-img,[\s\S]*?\.codex-art-card\.is-portrait img\s*\{([^}]*)\}/);
  assert.ok(coverBlock, 'All 3:4 character-image frames must share the full-bleed cover treatment');
  assert.match(coverBlock[1], /object-fit:\s*cover/i);
  assert.ok(
    ruleBody('.artisan-book-portrait > .dossier-portrait-img').includes('object-fit: fill !important;'),
    'Dossier identity artwork must stretch to the full 3:4 frame without black letterboxing'
  );
  for (const selector of [
    '.artisan-book-portrait > .dossier-portrait-img',
    '.dossier-companion-portrait img',
    '.dialogue-portrait-frame .dialogue-portrait-img',
    '.dialogue-portrait-frame svg',
    '.codex-art-card.is-portrait img'
  ]) {
    assert.ok(css.includes(selector), 'Missing portrait fill rule for ' + selector);
  }

  const memoryImage = ruleBody('.artisan-memory-plate > img');
  assert.match(memoryImage, /aspect-ratio:\s*16\s*\/\s*9/i);
  assert.match(memoryImage, /object-fit:\s*cover/i);
  assert.match(ruleBody('.artisan-memory-plates-strip'), /grid-template-columns:/);
});

test('Phase 6.16: Vellum status and metadata colours meet WCAG AA contrast on both parchment tones', () => {
  const css = fs.readFileSync(path.join(ROOT, 'game', 'artisan-theme.css'), 'utf8');
  const ruleBody = (selector) => {
    const exact = '\n' + selector + ' {';
    let position = css.lastIndexOf(exact);
    if (position < 0) position = css.lastIndexOf('\n' + selector + ',');
    assert.ok(position >= 0, 'Missing CSS rule: ' + selector);
    const open = css.indexOf('{', position);
    const close = css.indexOf('}', open);
    assert.ok(open >= 0 && close > open, 'Malformed CSS rule: ' + selector);
    return css.slice(open + 1, close);
  };
  const colorFrom = (selector) => {
    const match = ruleBody(selector).match(/color:\s*(#[0-9a-f]{6})\s*!important/i);
    assert.ok(match, 'Missing explicit accessible colour for ' + selector);
    return match[1];
  };
  const luminance = (hex) => {
    const channels = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255).map(value =>
      value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    );
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const contrast = (foreground, background) => {
    const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
  };
  const parchment = ['#efe3c4', '#e1cfa5'];
  const selectors = [
    '.artisan-book-page-left .intel-row-title',
    '.artisan-book-page-left .intel-meta-line',
    '.artisan-book-page-left .dossier-dir-lbl',
    '.artisan-book-page-left .epistemic-heading.confirmed',
    '.artisan-book-page-left .epistemic-heading.belief',
    '.artisan-book-page-left .epistemic-heading.rumor',
    '.artisan-book-page-left .intel-link:hover',
    '.artisan-book-page-left .dossier-section h3:not(.artisan-book-ribbon)',
    '.artisan-book-page-left .dossier-section .intel-link',
    '.artisan-book-page-left .dossier-trait-item span[style*="--gold"]'
  ];

  for (const selector of selectors) {
    const foreground = colorFrom(selector);
    for (const background of parchment) {
      assert.ok(
        contrast(foreground, background) >= 4.5,
        selector + ' contrast ' + contrast(foreground, background).toFixed(2) + ':1 is below WCAG AA on ' + background
      );
    }
  }

  const heroTitle = colorFrom('.artisan-book-page-left .artisan-book-hero .dossier-name');
  assert.ok(contrast(heroTitle, '#271d14') >= 4.5, 'Identity title remains readable on its dark oak header');
});


test('Phase 6.17: Every settlement court figure uses the same portrait-first sovereign card layout', () => {
  const css = fs.readFileSync(path.join(ROOT, 'game', 'artisan-theme.css'), 'utf8');
  const ruleBody = (selector) => {
    const marker = String.fromCharCode(10) + selector + ' {';
    const position = css.indexOf(marker);
    assert.ok(position >= 0, 'Missing court sizing rule: ' + selector);
    const open = css.indexOf('{', position);
    const close = css.indexOf('}', open);
    assert.ok(open >= 0 && close > open, 'Malformed court sizing rule: ' + selector);
    return css.slice(open + 1, close);
  };

  const card = ruleBody('.artisan-court-card');
  assert.ok(card.includes('display: grid;'));
  assert.ok(card.includes('grid-template-columns: 86px minmax(0, 1fr);'));
  assert.ok(card.includes('grid-template-rows: 1fr auto;'));

  const portrait = ruleBody('.artisan-court-portrait');
  assert.ok(portrait.includes('grid-row: 1 / span 2;'));
  assert.ok(portrait.includes('height: 122px;'));
  assert.ok(portrait.includes('min-height: 122px;'));
  assert.ok(portrait.includes('border-right: 1px solid'));

  const meta = ruleBody('.artisan-court-meta');
  assert.ok(meta.includes('text-align: left;'));
  assert.ok(meta.includes('align-self: center;'));
  assert.ok(meta.includes('min-width: 0;'));

  const actions = ruleBody('.artisan-court-actions');
  assert.ok(actions.includes('grid-column: 2;'));
  assert.ok(actions.includes('grid-template-columns: repeat(2, minmax(0, 1fr));'));

  assert.doesNotMatch(
    css,
    /\.artisan-court-card\.is-compact-seat\s*\{/,
    'Compact-seat figures must not receive a smaller 66px portrait override'
  );

  const sim = new GameSimulation({ seed: 6817 });
  const presence = selectSettlementPresence(sim, 'blackthorne_keep');
  const people = presence.courtSections.flatMap(section =>
    section.subgroups.flatMap(group => group.people)
  );
  const personFor = id => {
    const person = people.find(entry => entry.id === id);
    assert.ok(person, 'Expected opening-state court figure exists: ' + id);
    return person;
  };

  assert.ok(personFor('eldar_garamov').courtIsHero);
  assert.ok(personFor('halric_sorne').courtIsCompact);
  assert.ok(!personFor('aliya_jamiyeva').courtIsHero);

  const html = renderCourtPresenceHTML(presence, {
    variant: 'settlement-hub',
    locationName: 'Blackthorne Keep'
  });
  assert.match(html, /class="artisan-court-card is-sovereign"[^>]*data-character-id="eldar_garamov"/);
  assert.match(html, /class="artisan-court-card"[^>]*data-character-id="aliya_jamiyeva"/);
  assert.match(html, /class="artisan-court-card is-compact-seat"[^>]*data-character-id="halric_sorne"/);

  // The exact same renderer serves every canonical settlement. Confirm that
  // every selected location figure still receives a court card.
  for (const settlement of CANON_SETTLEMENTS) {
    const locationPresence = selectSettlementPresence(sim, settlement.id);
    const expectedCards = (locationPresence.courtSections || []).reduce((total, section) =>
      total + section.subgroups.reduce((subgroupTotal, group) => subgroupTotal + group.people.length, 0), 0
    );
    const locationHtml = renderCourtPresenceHTML(locationPresence, {
      variant: 'settlement-hub',
      locationName: settlement.name
    });
    assert.equal(
      (locationHtml.match(/class="artisan-court-card/g) || []).length,
      expectedCards,
      settlement.id + ' must render every selected court figure through the shared portrait-first card'
    );
  }


  const deepReach = fs.readFileSync(path.join(ROOT, 'game', 'ui', 'deep-reach-drawer.js'), 'utf8');
  assert.ok(
    deepReach.includes('.dr-presence-card{display:grid;grid-template-columns:86px minmax(0,1fr)'),
    'Deep Reach character cards must use the same portrait rail width'
  );
  assert.ok(
    deepReach.includes('.dr-presence-portrait{width:86px;height:122px;box-sizing:border-box'),
    'Deep Reach character portraits must use the same portrait dimensions'
  );
});

test('Phase 6.18: Main menu uses attached key art and keeps Sovereign Overview docked below the unobstructed artwork frame', () => {
  const keyArtRel = 'public/assets/aistudio/main-menu_key_art_5909f077.jpeg';
  assert.ok(fs.existsSync(path.join(ROOT, keyArtRel)), 'Attached main menu key art must exist in public/assets/aistudio/');

  const gameHtml = fs.readFileSync(path.join(ROOT, 'game.html'), 'utf8');
  assert.match(gameHtml, /src="\.\/public\/assets\/aistudio\/main-menu_key_art_5909f077\.jpeg"[^>]*class="title-stage-art"/);

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(sw.includes("'./public/assets/aistudio/main-menu_key_art_5909f077.jpeg'"), 'sw.js must precache the current main menu key art');

  const gameCss = fs.readFileSync(path.join(ROOT, 'game', 'game.css'), 'utf8');
  const artisanCss = fs.readFileSync(path.join(ROOT, 'game', 'artisan-theme.css'), 'utf8');
  assert.match(gameCss, /\.title-stage-right\s*\{[\s\S]*?grid-template-rows:\s*minmax\(0,\s*1fr\)\s+auto;/);
  assert.match(gameCss, /\.title-backdrop\s*\{[\s\S]*?position:\s*relative;/);
  assert.match(artisanCss, /#titleScreen #selectedSovereignCard\.artisan-vellum-sheet\s*\{[\s\S]*?position:\s*relative;/);
});

