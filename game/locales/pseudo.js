/**
 * Deterministic Pseudolocalization Generator (game/locales/pseudo.js)
 * Expands UI strings by ~35% with accented Latin glyphs while preserving
 * `{placeholder}` tokens so layout clipping and RTL alignment can be audited.
 */

const ACCENT_MAP = Object.freeze({
  a: 'å', b: 'ƀ', c: 'ç', d: 'đ', e: 'ê', f: 'ƒ', g: 'ĝ', h: 'ħ',
  i: 'î', j: 'ĵ', k: 'ķ', l: 'ŀ', m: 'ɱ', n: 'ñ', o: 'ô', p: 'þ',
  q: 'ǫ', r: 'ř', s: 'ş', t: 'ŧ', u: 'û', v: 'ṽ', w: 'ŵ', x: 'ẋ',
  y: 'ŷ', z: 'ž',
  A: 'Å', B: 'Ɓ', C: 'Ç', D: 'Đ', E: 'Ê', F: 'Ƒ', G: 'Ĝ', H: 'Ħ',
  I: 'Î', J: 'Ĵ', K: 'Ķ', L: 'Ŀ', M: 'M', N: 'Ñ', O: 'Ô', P: 'Þ',
  Q: 'Ǫ', R: 'Ř', S: 'Ş', T: 'Ŧ', U: 'Û', V: 'Ṽ', W: 'Ŵ', X: 'Ẋ',
  Y: 'Ŷ', Z: 'Ž'
});

/**
 * Transform an English source string into a ~35% longer accented pseudolocalized string,
 * keeping `{variable}` tokens verbatim for interpolation safety.
 */
export function pseudolocalize(text) {
  const src = String(text ?? '');
  if (!src) return '';
  let out = '';
  let inToken = false;
  let visibleChars = 0;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '{') {
      inToken = true;
      out += ch;
      continue;
    }
    if (ch === '}') {
      inToken = false;
      out += ch;
      continue;
    }
    if (inToken) {
      out += ch;
      continue;
    }
    visibleChars++;
    out += ACCENT_MAP[ch] || ch;
  }

  // Deterministic ~35% expansion padding relative to full template length
  const padLen = Math.max(3, Math.ceil(src.length * 0.35) - 3);
  const pad = '~'.repeat(padLen);
  return `[${out} ${pad}]`;
}

export function buildPseudoCatalog(sourceCatalog) {
  const out = {};
  for (const [k, v] of Object.entries(sourceCatalog || {})) {
    out[k] = pseudolocalize(v);
  }
  return Object.freeze(out);
}
