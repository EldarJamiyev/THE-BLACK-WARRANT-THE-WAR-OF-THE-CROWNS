/**
 * Zero-Dependency Internationalization & Canonical Number Formatting (game/i18n.js)
 *
 * Dual-Layer Guarantee:
 *   1. `formatCanonicalNumber(n)` ALWAYS uses pinned `en-US` grouping (`1,700`) so
 *      simulation prose, chronicle hashes, and deterministic tests NEVER drift across
 *      European/Asian/US host OS locales.
 *   2. `t(key, vars)` / `setLocale(code)` route player-facing HUD & UI copy through
 *      stable translation keys, supporting `en`, `pseudo` (+35% accented expansion),
 *      and `pseudo-rtl` (RTL layout verification).
 */

import { EN_MESSAGES } from './locales/en.js';
import { TR_MESSAGES } from './locales/tr.js';
import { buildPseudoCatalog, pseudolocalize } from './locales/pseudo.js';

const PSEUDO_MESSAGES = buildPseudoCatalog(EN_MESSAGES);

const CATALOGS = {
  en: EN_MESSAGES,
  tr: TR_MESSAGES,
  pseudo: PSEUDO_MESSAGES,
  'pseudo-rtl': PSEUDO_MESSAGES
};

const RTL_LOCALES = new Set(['pseudo-rtl', 'ar', 'he', 'fa', 'ur']);

const CANONICAL_INT_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0
});

let activeLocale = 'en';

export function listLocales() {
  return [
    { code: 'en', label: 'English (Canonical)', dir: 'ltr' },
    { code: 'tr', label: 'Türkçe (Turkish)', dir: 'ltr' },
    { code: 'pseudo', label: 'Pseudolocale (+35% QA)', dir: 'ltr' },
    { code: 'pseudo-rtl', label: 'Pseudolocale RTL (QA)', dir: 'rtl' }
  ];
}

export function getLocale() {
  return activeLocale;
}

export function getTextDirection(locale = activeLocale) {
  return RTL_LOCALES.has(String(locale || 'en').toLowerCase()) ? 'rtl' : 'ltr';
}

export function setLocale(code) {
  const normalized = String(code || 'en').trim().toLowerCase();
  if (CATALOGS[normalized]) {
    activeLocale = normalized;
  } else {
    activeLocale = 'en';
  }
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem('bw_locale', activeLocale);
  } catch {}
  applyDocumentLocale();
  hydrateDocumentI18n();
  return activeLocale;
}

export function hydrateDocumentI18n(root = (typeof document !== 'undefined' ? document : null)) {
  if (!root || typeof root.querySelectorAll !== 'function') return 0;
  let updated = 0;
  for (const el of root.querySelectorAll('[data-i18n]')) {
    const key = el.getAttribute('data-i18n');
    if (key) {
      el.textContent = t(key, null, el.textContent);
      updated++;
    }
  }
  for (const el of root.querySelectorAll('[data-i18n-placeholder]')) {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) {
      el.setAttribute('placeholder', t(key, null, el.getAttribute('placeholder') || ''));
      updated++;
    }
  }
  return updated;
}

export function applyDocumentLocale() {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const dir = getTextDirection(activeLocale);
  document.documentElement.lang = activeLocale === 'pseudo-rtl' ? 'en' : activeLocale;
  document.documentElement.dir = dir;
  document.documentElement.dataset.locale = activeLocale;
}

export function initLocaleFromEnvironment() {
  try {
    if (typeof window !== 'undefined' && window.location) {
      const params = new URLSearchParams(window.location.search || '');
      const queryLocale = params.get('locale');
      if (queryLocale && CATALOGS[queryLocale.toLowerCase()]) {
        return setLocale(queryLocale);
      }
    }
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('bw_locale');
      if (saved && CATALOGS[saved.toLowerCase()]) {
        return setLocale(saved);
      }
    }
  } catch {
    // Ignore storage/URL access errors in restricted contexts
  }
  return setLocale('en');
}

/**
 * Deterministic `en-US` number formatting for simulation events, ledgers, and canonical text.
 * Prevents host OS locale drift (e.g., `1.700` vs `1,700` on European Windows/Linux).
 */
export function formatCanonicalNumber(value, fractionDigits = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  if (fractionDigits === 0) {
    return CANONICAL_INT_FORMATTER.format(Math.round(num));
  }
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  }).format(num);
}

/**
 * Locale-aware display formatter for HUD presentation.
 */
export function formatNumber(value, opts = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const fmtLocale = (activeLocale === 'pseudo' || activeLocale === 'pseudo-rtl') ? 'en-US' : 'en-US';
  return new Intl.NumberFormat(fmtLocale, opts).format(num);
}

export function formatCurrency(value, unit = 'SM') {
  return `${formatCanonicalNumber(value)} ${unit}`;
}

function interpolate(template, vars) {
  if (!vars || typeof vars !== 'object') return template;
  return String(template).replace(/\{([a-zA-Z0-9_]+)\}/g, (_m, k) => {
    return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : `{${k}}`;
  });
}

/**
 * Translate a stable UI key using the active locale, falling back to `en`,
 * or to `fallbackText` if provided.
 */
export function t(key, vars = null, fallbackText = null) {
  const catalog = CATALOGS[activeLocale] || EN_MESSAGES;
  let raw = catalog[key];
  if (raw === undefined) {
    raw = EN_MESSAGES[key];
    if (raw === undefined) {
      raw = fallbackText != null ? String(fallbackText) : String(key);
      if (activeLocale === 'pseudo' || activeLocale === 'pseudo-rtl') {
        raw = pseudolocalize(raw);
      }
    }
  }
  return interpolate(raw, vars);
}

/**
 * Audit a list of required keys against all registered locale catalogs.
 */
export function auditMissingKeys(requiredKeys = Object.keys(EN_MESSAGES)) {
  const report = {};
  for (const [localeCode, catalog] of Object.entries(CATALOGS)) {
    const missing = requiredKeys.filter(k => !Object.prototype.hasOwnProperty.call(catalog, k));
    if (missing.length > 0) report[localeCode] = missing;
  }
  return {
    ok: Object.keys(report).length === 0,
    checkedKeys: requiredKeys.length,
    missingByLocale: report
  };
}
