import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  listLocales,
  setLocale,
  getLocale,
  getTextDirection,
  t,
  formatCanonicalNumber,
  auditMissingKeys,
  hydrateDocumentI18n
} from '../game/i18n.js';
import { EN_MESSAGES } from '../game/locales/en.js';
import { TR_MESSAGES } from '../game/locales/tr.js';

const ROOT = process.cwd();

test('Phase 4.6 — Zero missing i18n keys across en, tr, pseudo & pseudo-rtl and 100% game.html data-i18n coverage', () => {
  const locales = listLocales();
  assert.ok(locales.some(l => l.code === 'en'));
  assert.ok(locales.some(l => l.code === 'tr'));
  assert.ok(locales.some(l => l.code === 'pseudo'));
  assert.ok(locales.some(l => l.code === 'pseudo-rtl' && l.dir === 'rtl'));

  const audit = auditMissingKeys();
  assert.equal(audit.ok, true, `Missing i18n keys: ${JSON.stringify(audit.missingByLocale)}`);
  assert.equal(Object.keys(TR_MESSAGES).length, Object.keys(EN_MESSAGES).length);

  // Every data-i18n attribute in game.html must exist in EN_MESSAGES and TR_MESSAGES
  const html = fs.readFileSync(path.join(ROOT, 'game.html'), 'utf8');
  const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]);
  assert.ok(keys.length >= 20, `Expected >= 20 data-i18n chrome hooks in game.html, got ${keys.length}`);
  for (const k of keys) {
    assert.ok(Object.prototype.hasOwnProperty.call(EN_MESSAGES, k), `Missing EN key for game.html hook: ${k}`);
    assert.ok(Object.prototype.hasOwnProperty.call(TR_MESSAGES, k), `Missing TR key for game.html hook: ${k}`);
  }
});

test('Phase 4.6 — Switching to Turkish (tr) and pseudo-rtl translates DOM cleanly while pinning canonical numbers to en-US', () => {
  setLocale('tr');
  assert.equal(getLocale(), 'tr');
  assert.equal(getTextDirection(), 'ltr');
  assert.equal(t('ui.topbar.treasury'), 'Hazine');
  assert.equal(t('ui.topbar.black_banner'), 'Kara Sancak');
  // Canonical numbers MUST remain en-US pinned even under Turkish locale
  assert.equal(formatCanonicalNumber(38500), '38,500');

  // Mock DOM hydration check
  const fakeNodes = [
    { key: 'ui.topbar.treasury', textContent: 'Treasury', getAttribute(a) { return a === 'data-i18n' ? this.key : null; } },
    { key: 'ui.menu.resume', textContent: 'Resume Campaign', getAttribute(a) { return a === 'data-i18n' ? this.key : null; } }
  ];
  const fakeDoc = {
    querySelectorAll(sel) { return sel === '[data-i18n]' ? fakeNodes : []; }
  };
  const updated = hydrateDocumentI18n(fakeDoc);
  assert.equal(updated, 2);
  assert.equal(fakeNodes[0].textContent, 'Hazine');
  assert.equal(fakeNodes[1].textContent, 'Sefere Devam Et');

  setLocale('pseudo-rtl');
  assert.equal(getTextDirection(), 'rtl');
  assert.ok(t('ui.topbar.treasury').startsWith('['));

  // Restore canonical English for remaining tests
  setLocale('en');
});

test('P1-2 — Zero dead i18n keys across runtime HTML/JS surfaces', () => {
  const runtimeFiles = [
    'game.html',
    'showcase.html',
    'index.html',
    ...fs.readdirSync(path.join(ROOT, 'game')).filter(f => f.endsWith('.js')).map(f => path.join('game', f)),
    ...fs.readdirSync(path.join(ROOT, 'game/ui')).filter(f => f.endsWith('.js')).map(f => path.join('game/ui', f))
  ];
  const corpus = runtimeFiles.map(rel => fs.readFileSync(path.join(ROOT, rel), 'utf8')).join('\n');
  const deadKeys = Object.keys(EN_MESSAGES).filter(k => !corpus.includes(k));
  assert.deepEqual(deadKeys, [], `Found dead/unwired i18n keys: ${deadKeys.join(', ')}`);
});
