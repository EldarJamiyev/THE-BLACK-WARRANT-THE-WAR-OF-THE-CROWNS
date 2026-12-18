import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  RIVAL_EMPIRE_CRESTS,
  renderRivalEmpireCoatOfArmsSvg,
  renderRivalEmpireBadgeSvg,
  buildHistoricalCodexEntries,
  filterAndHighlightCodexEntries,
  formatCodexEntryText
} from '../game/heraldry-codex-utils.js';
import { POLITIES, SEVEN_ELECTORS } from '../game/canon-data.js';
import { CHRONICLE_SURVEY_SECTORS } from '../game/chronicle-book.js';

test('Seven Rival Living Empires have unique animated coats of arms, custom badges, and canonical capitals', () => {
  assert.equal(RIVAL_EMPIRE_CRESTS.length, 7);
  const ids = RIVAL_EMPIRE_CRESTS.map(c => c.id);
  assert.deepEqual(ids, ['garam', 'ashen', 'steppe', 'avarran', 'ordel', 'skeld', 'thornwald']);

  const ashen = RIVAL_EMPIRE_CRESTS.find(c => c.id === 'ashen');
  assert.equal(ashen.capital, 'Aurevannis', 'Ashen Empire capital must be Aurevannis');
  assert.ok(!JSON.stringify(RIVAL_EMPIRE_CRESTS).includes('Ashenspire'), 'Never emit non-canonical Ashenspire');

  for (const spec of RIVAL_EMPIRE_CRESTS) {
    const coaSvg = renderRivalEmpireCoatOfArmsSvg(spec);
    const badgeSvg = renderRivalEmpireBadgeSvg(spec);
    assert.match(coaSvg, /<svg[^>]+class="rival-coa-svg"/, `Missing coat-of-arms SVG for ${spec.id}`);
    assert.match(coaSvg, /class="rival-coa-sheen"/, `Missing animated sheen layer for ${spec.id}`);
    assert.match(badgeSvg, /<svg[^>]+class="rival-badge-svg"/, `Missing badge emblem SVG for ${spec.id}`);
    assert.ok(spec.blazon.length > 10 && spec.motto.length > 4);
  }
});

test('Historical Codex covers all Seven Electors (4 of 7 quorum) and House Garamov Closed Frontier Writs', () => {
  const entries = buildHistoricalCodexEntries({
    electors: SEVEN_ELECTORS,
    surveySectors: CHRONICLE_SURVEY_SECTORS,
    polities: POLITIES
  });

  const electorEntries = entries.filter(e => e.category === 'electors');
  const writEntries = entries.filter(e => e.category === 'frontier_writs');
  const glossaryEntries = entries.filter(e => e.category === 'glossary');

  assert.equal(electorEntries.length, 8, 'Expected 1 Conclave Quorum statute + all 7 individual Electors');
  assert.ok(writEntries.length >= 11, 'Expected 4 core Closed Frontier Writs + 7 individual surveyed sectors');
  assert.ok(glossaryEntries.length >= 6, 'Expected at least 6 Political Glossary constitutional records');

  // Verify every canonical Elector appears
  for (const el of SEVEN_ELECTORS) {
    assert.ok(
      electorEntries.some(e => e.title === el.name && e.body.includes(el.holder)),
      `Elector missing from codex: ${el.name}`
    );
  }

  // Verify Great Survey canon figures (18,240 km², 565.0 km, 121 pillars, 387 cairns, 31 watch stations, 7 sectors)
  const survey = entries.find(e => e.id === 'codex_writ_great_survey');
  assert.ok(survey);
  assert.match(survey.body, /18,240 km²/);
  assert.match(survey.body, /565\.0 km/);
  assert.match(survey.body, /121 carved stone boundary pillars/);
  assert.match(survey.body, /387 trail cairns/);
  assert.match(survey.body, /31 watch stations/);
  for (const sec of CHRONICLE_SURVEY_SECTORS) {
    assert.ok(
      writEntries.some(e => e.title.includes(sec.sector)),
      `Survey sector missing from Closed Frontier Writs: ${sec.sector}`
    );
  }

  // Search filtering and highlighting
  const hits565 = filterAndHighlightCodexEntries(entries, { category: 'frontier_writs', query: '565.0 km' });
  assert.ok(hits565.length >= 1);
  assert.ok(hits565.some(h => h.highlightedTitleHtml.includes('<mark class="lore-hl">') || h.highlightedExcerptHtml.includes('<mark class="lore-hl">')));

  const hitsElector = filterAndHighlightCodexEntries(entries, { category: 'electors', query: 'Goldmere' });
  assert.equal(hitsElector.length, 1);
  assert.match(hitsElector[0].highlightedTitleHtml, /<mark class="lore-hl">Goldmere<\/mark>/);

  const exported = formatCodexEntryText(survey);
  assert.match(exported, /THE BLACK WARRANT: THE WAR OF THE CROWNS/);
  assert.match(exported, /565\.0 km/);
});

test('Main landing page index.html includes rival empires header crest bar and searchable Historical Codex drawer', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<header class="landing-hero-header"/);
  assert.match(html, /id="rivalEmpiresHeaderBar"/);
  assert.match(html, /id="openHistoricalCodexBtn"/);
  assert.match(html, /id="historicalCodexDrawer"/);
  assert.match(html, /id="codexSearchInput"/);
  assert.match(html, /id="codexCatTabs"/);
  assert.match(html, /id="codexEntryList"/);
  assert.match(html, /id="codexReaderPane"/);
  assert.match(html, /__BW_HISTORICAL_CODEX__/);

  const gameHtml = fs.readFileSync(new URL('../game.html', import.meta.url), 'utf8');
  assert.match(gameHtml, /id="titleRivalEmpiresBar"/);
  assert.match(gameHtml, /id="titleOpenHistoricalCodexBtn"/);
  assert.match(gameHtml, /id="titleHistoricalCodexDrawer"/);
});

