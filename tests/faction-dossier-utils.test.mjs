import test from 'node:test';
import assert from 'node:assert/strict';
import { POLITIES, CANON_SETTLEMENTS, CANON_CHARACTERS } from '../game/canon-data.js';
import {
  MILITARY_STRENGTH_FILTERS,
  resolveStandingTroopCount,
  classifyMilitaryStrength,
  filterAndSortFactions,
  buildFactionDossierFilename,
  formatFactionDossierText
} from '../game/faction-dossier-utils.js';

const SELECTABLE_IDS = ['garamov_domain', 'garam', 'ashen', 'steppe', 'avarran', 'ordel', 'skeld', 'thornwald', 'valedorn'];
const SELECTABLE_FACTIONS = SELECTABLE_IDS.map((id) => POLITIES.find((p) => p.id === id)).filter(Boolean);

test('Faction military filter partitions realms cleanly by standing troop size and supports strength sorting', () => {
  assert.equal(MILITARY_STRENGTH_FILTERS.length, 4);

  const all = filterAndSortFactions(SELECTABLE_FACTIONS, { strengthTier: 'all', sortByStrength: false });
  assert.equal(all.length, SELECTABLE_FACTIONS.length);
  assert.equal(all[0].polity.id, 'garamov_domain');

  const major = filterAndSortFactions(SELECTABLE_FACTIONS, { strengthTier: 'major', sortByStrength: true });
  assert.ok(major.length >= 2, 'Expected major powers >= 25,000 troops');
  for (let i = 0; i < major.length; i += 1) {
    assert.ok(major[i].standingTroops >= 25000);
    if (i > 0) assert.ok(major[i - 1].standingTroops >= major[i].standingTroops);
  }
  assert.equal(major[0].polity.id, 'ashen', 'Ashen Empire should lead major hosts when sorted by strength');

  const regional = filterAndSortFactions(SELECTABLE_FACTIONS, { strengthTier: 'regional' });
  assert.ok(regional.length >= 3);
  for (const item of regional) {
    assert.ok(item.standingTroops >= 10000 && item.standingTroops < 25000);
  }

  const cadre = filterAndSortFactions(SELECTABLE_FACTIONS, { strengthTier: 'cadre' });
  assert.ok(cadre.some((item) => item.polity.id === 'garamov_domain'));
  for (const item of cadre) {
    assert.ok(item.standingTroops < 10000);
  }

  const min20k = filterAndSortFactions(SELECTABLE_FACTIONS, { minTroops: 20000, sortByStrength: true });
  assert.ok(min20k.length >= 4);
  assert.ok(min20k.every((item) => item.standingTroops >= 20000));
});

test('Faction text dossier export produces complete canonical summary and safe filename', () => {
  const garamov = POLITIES.find((p) => p.id === 'garamov_domain');
  const ashen = POLITIES.find((p) => p.id === 'ashen');
  assert.ok(garamov && ashen);

  assert.equal(buildFactionDossierFilename(garamov), 'black-warrant-faction-dossier-garamov-domain.txt');
  assert.equal(classifyMilitaryStrength(resolveStandingTroopCount(ashen)).tier, 'major');

  const txt = formatFactionDossierText(garamov, {
    lore: {
      strengthLabel: '1,700 (200 Active Cadre)',
      bonuses: [{ title: 'Black Banner Central Cadre', detail: '200 active sworn veterans on Day 1.' }],
      history: 'Autonomous northern Compact sovereignty at Blackthorne Keep.'
    },
    crest: {
      troopComposition: '200 active Black Banner cadre + 800 field companies + 700 Domain Wardens.'
    },
    settlements: CANON_SETTLEMENTS,
    characters: CANON_CHARACTERS
  });

  assert.match(txt, /IMPERIAL FACTION DOSSIER/);
  assert.match(txt, /18,240 km²/);
  assert.match(txt, /565\.0 km Closed Frontier/);
  assert.match(txt, /Black Banner Central Cadre/);
  assert.match(txt, /Blackthorne Keep/);
  assert.match(txt, /4 of 7 Electors/);
});
