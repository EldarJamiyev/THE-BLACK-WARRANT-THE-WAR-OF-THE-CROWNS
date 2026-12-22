import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  FANDOM_ARCHIVE_META,
  FANDOM_SOURCE_LINKS,
  FANDOM_HISTORY_STORIES,
  FANDOM_DOMAIN_LOCATION_STORIES,
  FANDOM_DOMAIN_INSTITUTIONAL_STORIES,
  FANDOM_CANONICAL_TIMELINE,
  FANDOM_MANUSCRIPT_TRACKS,
  FANDOM_BOOK_REFERENCE,
  FANDOM_ARCHIVE_REGISTRIES
} from '../fandom-lore-data.js';
import {
  CANON_CORE_STORY_CARD_COUNT,
  CANON_EXTENDED_STORY_CARD_COUNT,
  CANON_TOTAL_STORY_CARD_COUNT
} from '../game/canon-data.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('Fandom archive counts derive from canonical repositories', () => {
  assert.equal(CANON_CORE_STORY_CARD_COUNT, 10);
  assert.equal(CANON_EXTENDED_STORY_CARD_COUNT, 1015);
  assert.equal(CANON_TOTAL_STORY_CARD_COUNT, 1025);
  assert.equal(FANDOM_ARCHIVE_META.coreStoryCards, CANON_CORE_STORY_CARD_COUNT);
  assert.equal(FANDOM_ARCHIVE_META.extendedStoryCards, CANON_EXTENDED_STORY_CARD_COUNT);
  assert.equal(FANDOM_ARCHIVE_META.storyCardTotal, CANON_TOTAL_STORY_CARD_COUNT);
  assert.equal(FANDOM_ARCHIVE_META.surfaceLocations, 120);
  assert.equal(FANDOM_ARCHIVE_META.surfaceRoutes, 190);
});

test('every curated lore source link resolves to a repository file', () => {
  assert.ok(FANDOM_SOURCE_LINKS.length >= 15);
  const paths = FANDOM_SOURCE_LINKS.map(item => item.path);
  assert.equal(new Set(paths).size, paths.length, 'source list has duplicate paths');
  for (const item of FANDOM_SOURCE_LINKS) {
    assert.ok(item.title && item.purpose, `source metadata missing for ${item.path}`);
    assert.ok(fs.existsSync(path.join(root, item.path)), `missing source: ${item.path}`);
    assert.ok(fs.statSync(path.join(root, item.path)).isFile(), `source is not a file: ${item.path}`);
  }
});

test('historical story dossiers have stable unique IDs, sources and related subjects', () => {
  assert.ok(FANDOM_HISTORY_STORIES.length >= 8);
  const ids = FANDOM_HISTORY_STORIES.map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const item of FANDOM_HISTORY_STORIES) {
    assert.ok(item.title && item.era && item.status && item.deck);
    assert.ok(item.paragraphs.length >= 3, `${item.id} is too thin to be a full story dossier`);
    assert.ok(item.facts.length >= 3);
    assert.ok(item.sources.length >= 1);
    assert.ok(item.related.length >= 2);
    for (const source of item.sources) {
      assert.ok(fs.existsSync(path.join(root, source)), `${item.id} references missing source ${source}`);
    }
  }
});

test('Domain location and institutional stories stay navigable and canon-sourced', () => {
  const locationIds = FANDOM_DOMAIN_LOCATION_STORIES.map(item => item.id);
  const institutionIds = FANDOM_DOMAIN_INSTITUTIONAL_STORIES.map(item => item.id);
  assert.ok(locationIds.length >= 9);
  assert.ok(institutionIds.length >= 3);
  assert.equal(new Set(locationIds).size, locationIds.length);
  assert.equal(new Set(institutionIds).size, institutionIds.length);
  for (const item of FANDOM_DOMAIN_LOCATION_STORIES) {
    assert.ok(item.title && item.role && item.paragraph && item.tension && item.mapQuery);
    assert.ok(item.people.length >= 3);
    for (const source of item.sources) assert.ok(fs.existsSync(path.join(root, source)), `missing ${source}`);
  }
  for (const item of FANDOM_DOMAIN_INSTITUTIONAL_STORIES) {
    assert.ok(item.title && item.paragraph && item.people.length >= 3);
    for (const source of item.sources) assert.ok(fs.existsSync(path.join(root, source)), `missing ${source}`);
  }
});

test('Second Founding and age-anchored timeline preserve the chronology', () => {
  const ages = new Map(FANDOM_CANONICAL_TIMELINE.map(item => [item.age, item.title]));
  for (const age of [15,18,20,21,24,25,26,27,28,31,32]) assert.ok(ages.has(age), `missing Eldar age anchor ${age}`);
  const founding = FANDOM_ARCHIVE_REGISTRIES.founding;
  assert.equal(founding.maelor.name, 'Maelor Garamov');
  assert.deepEqual(founding.firstCompact.hands, ['Maelor Garamov','Ysara Venn','Lord Chancellor Odran Vaust']);
  assert.match(founding.firstCompact.status, /breached/i);
  assert.match(founding.roderan.fate, /executed/i);
  assert.match(founding.elira.fate, /custody/i);
  assert.equal(founding.eldar.age20, 'Retook Blackthorne Keep and began de facto provisional administration as Provisional Warden.');
  assert.match(founding.eldar.age25, /Second Garamov Compact/);
  assert.equal(founding.eldar.campaignDay1, 'Age 32; twelve years of de facto restored administration and seven years of formal recognition.');
  assert.equal(founding.togrulAges.campaignStart, 28);
  const byTitle = new Map(FANDOM_CANONICAL_TIMELINE.map(item => [item.title, item.age]));
  assert.equal(byTitle.get('Roderan’s execution and Elira’s seizure'), founding.timeline.execution);
  assert.equal(byTitle.get('Frostgate Relief'), founding.timeline.frostgateRelief);
  assert.equal(byTitle.get('Blackthorne Keep recovered'), founding.timeline.blackthorneRecovery);
  assert.equal(byTitle.get('The Black Banner founded'), founding.timeline.blackBannerFounding);
  assert.equal(byTitle.get('Widow’s Notch'), founding.timeline.widowNotch);
  assert.equal(byTitle.get('Red Thaw and Second Compact'), founding.timeline.redThawAndSecondCompact);
  assert.equal(byTitle.get('The Unforgiven Mistake'), founding.timeline.unforgivenMistake);
  assert.equal(byTitle.get('Elira dies in custody'), founding.timeline.eliraDeath);
  assert.equal(byTitle.get('Greybridge'), founding.timeline.greybridge);
  assert.equal(byTitle.get('Eldar and Aliya marry'), founding.timeline.aliyaMarriage);
  assert.equal(byTitle.get('Late Autumn · 06:00 · Dawn Watch'), founding.timeline.campaignStart);
  assert.equal(FANDOM_HISTORY_STORIES.some(story => story.paragraphs.join(' ').includes('Serella is 19')), false);
});

test('Academy lore comes from its runtime registry and preserves qualification rules', () => {
  const academy = FANDOM_ARCHIVE_REGISTRIES.academy;
  assert.equal(academy.institution.id, 'blackthorne_academy');
  assert.equal(academy.institution.locationId, 'blackthorne_ward');
  assert.equal(academy.headmaster.name, 'Master Edran Thalen');
  assert.equal(academy.qualificationFloor, 91);
  assert.equal(academy.skills.length, 12);
  assert.equal(academy.measures.length, 7);
  assert.equal(academy.facilities.length, 7);
  assert.equal(academy.institution.openingCertifiedSworn, 1000);
  assert.equal(academy.darian.ageAtCampaignStart, 13);
  assert.equal(academy.darian.personalInstructorId, 'edran_thalen');
  assert.equal(academy.darian.academyRecruit, false);
  assert.equal(academy.darian.blackBannerCandidate, false);
  assert.equal(academy.darian.blackBannerMember, false);
  assert.equal(academy.darian.commandAuthority, false);
  assert.equal(academy.darian.sparringRecord.opponentId, 'garrick_vane');
  assert.equal(academy.darian.sparringRecord.score, '3–2');
  assert.match(academy.darian.rogueryBoundary, /Knowledge is not field competence/);
  assert.equal('hiddenThought' in FANDOM_ARCHIVE_REGISTRIES.deepReach.steward, false);
  assert.equal('hiddenKnowledge' in FANDOM_ARCHIVE_REGISTRIES.deepReach.steward, false);
  assert.equal('personality' in academy.headmaster, false);
  assert.equal('hiddenThought' in FANDOM_ARCHIVE_REGISTRIES.deepReach.steward, false);
  assert.equal('hiddenKnowledge' in FANDOM_ARCHIVE_REGISTRIES.deepReach.steward, false);
  assert.equal('personality' in FANDOM_ARCHIVE_REGISTRIES.academy.headmaster, false);
});

test('Deep Reach remains a distinct five-stratum underground service', () => {
  const deep = FANDOM_ARCHIVE_REGISTRIES.deepReach;
  assert.equal(deep.areaEquivalentKm2, 91200);
  assert.equal(deep.mappedArterialKm, 3400);
  assert.equal(deep.surfaceEntrancesInsideDomain, 0);
  assert.equal(deep.layers.length, 5);
  assert.equal(deep.measures.length, 5);
  assert.equal(deep.organizations.length, 8);
  assert.equal(deep.campaignArcs.length, 10);
  assert.equal(deep.steward.name, 'Korvin Varga');
  assert.match(deep.steward.publicStance, /Eldar Garamov/);
  assert.ok(deep.layers.some(x => x.name === 'The Crownless Deep'));
  assert.match(deep.origin.attribution, /Elyrathi Office of Deep Works/);
  assert.equal(deep.origin.originalFunctions.length, 4);
  assert.match(deep.origin.postCollapse, /not supernatural/);
  assert.match(deep.origin.modernRecovery, /seventeen years/);

  assert.equal(deep.steward.publicKnowledge.includes('complete topology'), true);
  assert.equal(Object.hasOwn(deep.steward, 'hiddenThought'), false);
});

test('Book I reader and Fandom catalog point to the same Chronicle source', () => {
  const book = FANDOM_BOOK_REFERENCE;
  assert.equal(book.stats.parts, 6);
  assert.equal(book.stats.chapters, 19);
  assert.equal(book.chapters.filter(item => Number.isInteger(item.number)).length, 18);
  assert.equal(book.stats.landmarks, book.landmarks.length);
  assert.equal(book.stats.historicalMilestones, book.milestones.length);
  assert.equal(FANDOM_MANUSCRIPT_TRACKS.length, 5);
  assert.ok(FANDOM_MANUSCRIPT_TRACKS.some(x => x.title.includes('Straight Road Through Bone')));
  assert.ok(FANDOM_MANUSCRIPT_TRACKS.some(x => x.title.includes('Complete Life')));
});

test('lore page wires the new codex and removes known contradictory labels', () => {
  const html = read('black_warrant_fandom_ultimate.html');
  assert.match(html, /fandom-lore\.css/);
  assert.match(html, /fandom-lore\.js/);
  const loreJs = read('fandom-lore.js');
  assert.match(loreJs, /codexNav\.dataset\.view = 'garamovcodex'/);
  assert.match(html, /data-jump="garamovcodex"/);
  for (const obsolete of [
    '1,010-card canon archive',
    'Complete canon library <span class="nav-count">1,010</span>',
    'Grand Duke Roderan’s Death & Eldar Garamov’s Confirmation',
    'Following Grand Duke Roderan Garamov’s death from winter illness',
    'hereditary House Garamov stewardship'
  ]) assert.equal(html.includes(obsolete), false, `obsolete lore text remains: ${obsolete}`);
  assert.match(html, /atl_second_compact/);
  assert.match(html, /The Recovery of Blackthorne Keep & Public Mandate/);
  assert.match(html, /The Red Thaw & The Second Garamov Compact/);
  assert.match(html, /First &amp; Second Compacts/);
});

test('codex CSS is page-scoped and client module does not create campaign state', () => {
  const css = read('fandom-lore.css');
  const js = read('fandom-lore.js');
  assert.match(css, /#garamovcodex/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /gc-cross-section/);
  assert.match(js, /FANDOM_ARCHIVE_REGISTRIES/);
  assert.match(js, /window\.setView/);
  assert.match(js, /gcDeepReachCrossSection/);
  assert.match(js, /publicKnowledge/);
  assert.doesNotMatch(js, /hiddenKnowledge/);
  assert.match(js, /Darian Garamov — supervised family instruction/);
  assert.match(js, /Origin, loss and modern recovery/);

  assert.doesNotMatch(js, /localStorage|sessionStorage|EngineCore|applyDeepReachOrder|tickDeepReach/);
});
