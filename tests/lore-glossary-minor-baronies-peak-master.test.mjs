import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  escapeHtmlText,
  tokenizeSearchQuery,
  highlightMatchingText,
  buildHighlightedExcerpt,
  matchesFullTextQuery,
  loadLoreBookmarks,
  saveLoreBookmarks,
  toggleLoreBookmark,
  buildLegalAppendices,
  normalizeAllStoryCardsForGlossary,
  MINOR_BARONIES_AND_ORDERS,
  renderMinorBannerSvg,
  buildRealmStripTooltipData
} from '../game/lore-glossary-utils.js';
import {
  STORY_CARDS,
  SEVEN_ELECTORS,
  CANON_SETTLEMENTS,
  POLITIES
} from '../game/canon-data.js';
import { CHRONICLE_SURVEY_SECTORS } from '../game/chronicle-book.js';
import { GameSimulation } from '../game/engine-core.js';
import { establishMilitaryOccupation } from '../game/territorial-engine.js';
import { resolveFriendlyDepots } from '../game/logistics.js';
import { renderSettlementHubHTML } from '../game/ui-modals.js';
import { renderMapLegendHTML } from '../game/ui-chrome.js';
import { buildSovereignAnnalsMarkdown } from '../game/annals-exporter.js';
import { recordTimelapseKeyframe } from '../game/timelapse.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); }
  };
}

test('Full-text search highlighting safely escapes HTML and wraps multi-term matches', () => {
  assert.equal(escapeHtmlText('<script>"x&y"</script>'), '&lt;script&gt;&quot;x&amp;y&quot;&lt;/script&gt;');
  const tokens = tokenizeSearchQuery('  Black   Warrant ');
  assert.ok(tokens.includes('Black'));
  assert.ok(tokens.includes('Warrant'));

  const res = highlightMatchingText('Eldar holds the Black Warrant <seal> over Blackthorne.', 'Black Warrant');
  assert.equal(res.matchCount, 2, 'Phrase "Black Warrant" + "Black" in Blackthorne = 2 matches');
  assert.match(res.html, /<mark class="lore-hl">Black Warrant<\/mark>/);
  assert.match(res.html, /<mark class="lore-hl">Black<\/mark>thorne/);
  assert.match(res.html, /&lt;seal&gt;/);

  const excerpt = buildHighlightedExcerpt(
    'A long chronicle prologue before the critical clause regarding the Standing Regency and the 565.0 km Closed Frontier boundary stones.',
    'Standing Regency',
    110
  );
  assert.ok(excerpt.matchCount >= 1);
  assert.match(excerpt.html, /<mark class="lore-hl">Standing Regency<\/mark>/);
  assert.equal(matchesFullTextQuery('Standing Regency of Eldar Garamov', 'standing eldar'), true);
  assert.equal(matchesFullTextQuery('Standing Regency of Eldar Garamov', 'standing ashenspire'), false);
});

test('All 1,010 Story Cards (10 Core + 1,000 Extended) and 6 Legal Appendices normalize cleanly', () => {
  const extPath = path.resolve(process.cwd(), 'adventure-USN2mtkSgpdm-story-cards-548.json');
  const extendedCards = JSON.parse(fs.readFileSync(extPath, 'utf8'));
  assert.equal(STORY_CARDS.length, 10, '10 Core Story Cards must exist');
  assert.equal(extendedCards.length, 1000, '1,000 Extended Story Cards must exist');

  const allCards = normalizeAllStoryCardsForGlossary(STORY_CARDS, extendedCards);
  assert.equal(allCards.length, 1010, 'Glossary must index all 1,010 Story Cards');
  assert.equal(allCards.filter(c => c.isCoreCard).length, 10);
  assert.equal(allCards.filter(c => !c.isCoreCard).length, 1000);
  assert.equal(new Set(allCards.map(c => c.id)).size, 1010, 'All 1,010 Story Card IDs must be unique');

  const appendices = buildLegalAppendices(SEVEN_ELECTORS, CHRONICLE_SURVEY_SECTORS);
  assert.equal(appendices.length, 6, '6 canonical Legal Appendices expected');
  assert.ok(appendices.every(a => a.category === 'legal_appendices' && a.body.length > 80));
  assert.ok(appendices.some(a => a.body.includes('18,240 km²') && a.body.includes('565.0 km')));
});

test('Direct bookmarking persists to storage and recovers from malformed JSON', () => {
  const storage = createMemoryStorage();
  assert.deepEqual(loadLoreBookmarks(storage), []);

  const afterAdd = toggleLoreBookmark([], 'sc_c01', storage);
  assert.equal(afterAdd.bookmarked, true);
  assert.deepEqual(afterAdd.bookmarks, ['sc_c01']);

  const afterAdd2 = toggleLoreBookmark(afterAdd.bookmarks, 'legal_appendix_i_compact', storage);
  assert.equal(afterAdd2.bookmarked, true);
  assert.deepEqual(loadLoreBookmarks(storage), ['legal_appendix_i_compact', 'sc_c01']);

  const afterRemove = toggleLoreBookmark(afterAdd2.bookmarks, 'sc_c01', storage);
  assert.equal(afterRemove.bookmarked, false);
  assert.deepEqual(loadLoreBookmarks(storage), ['legal_appendix_i_compact']);

  storage.setItem('bw_lore_bookmarks_v1', '{not-valid-json');
  assert.deepEqual(loadLoreBookmarks(storage), []);
  saveLoreBookmarks(['a', 'a', 'b'], storage);
  assert.deepEqual(loadLoreBookmarks(storage), ['a', 'b']);
});

test('Minor baronies and knightly orders provide 12 unique animated SVG banners and tooltip payloads', () => {
  assert.equal(MINOR_BARONIES_AND_ORDERS.length, 12);
  const ids = new Set(MINOR_BARONIES_AND_ORDERS.map(m => m.id));
  assert.equal(ids.size, 12);

  const polityById = new Map(POLITIES.map(p => [p.id, p]));
  for (const entry of MINOR_BARONIES_AND_ORDERS) {
    const svg = renderMinorBannerSvg(entry);
    assert.match(svg, /^<svg\b/);
    assert.match(svg, /realm-banner-svg--minor/);
    assert.match(svg, /<\/svg>$/);

    const tip = buildRealmStripTooltipData(entry.id, { polityById });
    assert.ok(tip && tip.name.length > 2);
    assert.ok(tip.seat.length > 2);
    assert.ok(tip.dynasticHistory.length > 20);
    assert.ok(tip.troopComposition.length > 20);
  }

  const majorTip = buildRealmStripTooltipData('ashen', { polityById });
  assert.ok(majorTip && majorTip.seat.includes('Aurevannis'), 'Ashen Empire capital must be Aurevannis');
});

test('Peak Master unification: war declaration, occupation, dynamic depots, APPOINT_STEWARD, Settlement Hub, Legend, Annals, and Timelapse stay synchronized', () => {
  const sim = new GameSimulation({ seed: 20260412 });
  const blackfen = CANON_SETTLEMENTS.find(s => s.id === 'blackfen');
  assert.ok(blackfen, 'Blackfen canonical settlement must exist');

  // 1. Declare war on Valedorn with Blackfen as war goal
  const warRes = sim.enqueueCommand({
    type: 'DECLARE_WAR',
    defenderPolityId: 'valedorn',
    casusBelli: 'border_claim',
    warGoals: ['blackfen']
  });
  assert.equal(warRes.ok, true, `DECLARE_WAR should succeed: ${warRes.message}`);
  const activeWar = sim.state.livingRealm.activeWars.find(w => w.status === 'active');
  assert.ok(activeWar, 'Active war must be registered in livingRealm.activeWars');

  // 2. Establish military occupation of Blackfen
  const occRes = establishMilitaryOccupation(sim.state, sim.graph, 'blackfen', 'garamov_domain', {
    warId: activeWar.id
  });
  assert.equal(occRes.ok, true, 'Blackfen occupation should succeed');

  // 3. Dynamic friendly supply depots must now include occupied Blackfen
  const depots = resolveFriendlyDepots(sim.state, 'garamov_domain');
  assert.equal(depots.has('blackfen'), true, 'Occupied Blackfen must resolve as a friendly forward depot');

  // 4. Appoint Steward command reduces resistance/unrest and deducts 120 SM
  const treasuryBefore = sim.state.economy.treasurySM;
  const resistBefore = sim.state.livingRealm.settlementStates.blackfen.occupation.resistancePct;
  const stewardRes = sim.enqueueCommand({
    type: 'APPOINT_STEWARD',
    settlementId: 'blackfen'
  });
  assert.equal(stewardRes.ok, true, `APPOINT_STEWARD should succeed: ${stewardRes.message}`);
  assert.equal(sim.state.economy.treasurySM, treasuryBefore - 120);
  assert.ok(sim.state.livingRealm.settlementStates.blackfen.interimSteward?.name);
  assert.ok(sim.state.livingRealm.settlementStates.blackfen.occupation.resistancePct <= Math.max(0, resistBefore - 14));

  // 5. Settlement Hub renders authoritative occupation + working actions (zero dead legacy actions)
  const hubHtml = renderSettlementHubHTML(blackfen, 'lords_hall', sim);
  assert.match(hubHtml, /Under Black Banner Military Occupation/);
  assert.match(hubHtml, /data-action="open-peace-conference"/);
  assert.match(hubHtml, /data-action="appoint-steward"/);
  assert.doesNotMatch(hubHtml, /data-action="declare-war-polity"/);
  assert.doesNotMatch(hubHtml, /data-action="propose-peace-war"/);
  assert.match(hubHtml, /Provost-Steward Halen Thorne/);

  // 6. Map legend for wars_occupation shows proper Wars & Occ. title and live counts
  const legendHtml = renderMapLegendHTML('wars_occupation', sim);
  assert.match(legendHtml, /Wars &amp; Occ\. Lens/);
  assert.match(legendHtml, /1 War · 1 Occupied/);

  // 7. Annals Markdown export includes authoritative active war and Blackfen occupation + steward
  const md = buildSovereignAnnalsMarkdown(sim.state);
  assert.match(md, /## Active & Concluded Wars \(1\)/);
  assert.match(md, /\[ACTIVE\]/);
  assert.match(md, /\[OCCUPIED\]: valedorn → garamov_domain/);
  assert.match(md, /Provost-Steward Halen Thorne/);

  // 8. Timelapse keyframe captures live war and occupation transfer
  const kf = recordTimelapseKeyframe(sim.state, 'occupation', 'Blackfen occupied');
  assert.ok(kf);
  assert.equal(kf.activeWars, 1);
  assert.ok(kf.territorialTransfers >= 1);
});
