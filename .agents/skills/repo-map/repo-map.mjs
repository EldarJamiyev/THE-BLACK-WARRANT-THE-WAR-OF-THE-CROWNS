#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..', '..', '..');

const SCAN_DIRS = ['game', 'scripts'];
const ROOT_FILES = ['server.mjs', 'sw.js', 'world-map.js', 'archive-experience.js', 'chronicle-tools.js'];

const IGNORED_METHOD_NAMES = new Set([
  'if', 'for', 'while', 'switch', 'catch', 'return', 'new', 'typeof', 'else', 'try', 'finally', 'await', 'function'
]);

function collectSourceFiles(rootDir) {
  const out = [];
  for (const rel of ROOT_FILES) {
    const full = path.join(rootDir, rel);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      out.push(rel);
    }
  }
  const walk = (dirRel) => {
    const fullDir = path.join(rootDir, dirRel);
    if (!fs.existsSync(fullDir)) return;
    for (const entry of fs.readdirSync(fullDir, { withFileTypes: true })) {
      const childRel = path.posix.join(dirRel.replace(/\\/g, '/'), entry.name);
      if (entry.isDirectory()) {
        walk(childRel);
      } else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) {
        out.push(childRel);
      }
    }
  };
  for (const dir of SCAN_DIRS) walk(dir);
  return out.sort((a, b) => a.localeCompare(b));
}

function extractSymbolsFromSource(source) {
  const lines = source.split(/\r?\n/);
  const symbols = [];
  let currentClass = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    const exportClass = line.match(/^export\s+(?:default\s+)?class\s+([A-Za-z0-9_$]+)/);
    if (exportClass) {
      currentClass = exportClass[1];
      symbols.push({ kind: 'class', name: currentClass, line: lineNum, exported: true });
      continue;
    }

    const plainClass = line.match(/^class\s+([A-Za-z0-9_$]+)/);
    if (plainClass) {
      currentClass = plainClass[1];
      symbols.push({ kind: 'class', name: currentClass, line: lineNum, exported: false });
      continue;
    }

    if (currentClass && line.startsWith('}')) {
      currentClass = null;
      continue;
    }

    const exportFn = line.match(/^export\s+(?:default\s+)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)/);
    if (exportFn) {
      symbols.push({ kind: 'function', name: exportFn[1], line: lineNum, exported: true });
      continue;
    }

    const plainFn = line.match(/^(?:async\s+)?function\s+([A-Za-z0-9_$]+)/);
    if (plainFn) {
      symbols.push({ kind: 'function', name: plainFn[1], line: lineNum, exported: false });
      continue;
    }

    const exportConst = line.match(/^export\s+(?:const|let|var)\s+([A-Za-z0-9_$]+)/);
    if (exportConst) {
      symbols.push({ kind: 'const', name: exportConst[1], line: lineNum, exported: true });
      continue;
    }

    if (currentClass) {
      const methodMatch = line.match(/^  (?:async\s+|static\s+|get\s+|set\s+)*([A-Za-z0-9_$]+)\s*\([^)]*\)\s*\{/);
      if (methodMatch && !IGNORED_METHOD_NAMES.has(methodMatch[1])) {
        symbols.push({ kind: 'method', name: `${currentClass}.${methodMatch[1]}`, line: lineNum, exported: false });
      }
    }
  }

  return { lineCount: lines.length, symbols };
}

/**
 * Generates a compact, deterministic symbol map of the JS/MJS codebase.
 */
export function buildRepoMap(rootDir = DEFAULT_ROOT, { filter = '' } = {}) {
  const filterLower = String(filter || '').trim().toLowerCase();
  const files = collectSourceFiles(rootDir).filter(f => !filterLower || f.toLowerCase().includes(filterLower));
  const entries = [];
  let totalLines = 0;
  let totalRawChars = 0;

  for (const rel of files) {
    const raw = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    totalRawChars += raw.length;
    const { lineCount, symbols } = extractSymbolsFromSource(raw);
    totalLines += lineCount;
    entries.push({ file: rel, lines: lineCount, symbols });
  }

  const compactSummaryChars = entries.reduce(
    (acc, e) => acc + e.file.length + 12 + e.symbols.reduce((sAcc, sym) => sAcc + sym.name.length + 10, 0),
    0
  );
  const compressionRatioPct = totalRawChars > 0
    ? Number((((totalRawChars - compactSummaryChars) / totalRawChars) * 100).toFixed(1))
    : 0;

  return {
    fileCount: entries.length,
    totalLines,
    totalSymbols: entries.reduce((acc, e) => acc + e.symbols.length, 0),
    estimatedRawTokens: Math.max(1, Math.ceil(totalRawChars / 4)),
    estimatedMapTokens: Math.max(1, Math.ceil(compactSummaryChars / 4)),
    compressionRatioPct,
    files: entries
  };
}

/**
 * Finds symbols matching a query string across the entire JS/MJS codebase.
 */
export function findSymbols(query, rootDir = DEFAULT_ROOT, { limit = 40 } = {}) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const map = buildRepoMap(rootDir);
  const matches = [];
  for (const entry of map.files) {
    for (const sym of entry.symbols) {
      if (sym.name.toLowerCase().includes(q)) {
        matches.push({
          file: entry.file,
          line: sym.line,
          kind: sym.kind,
          name: sym.name,
          exported: sym.exported
        });
      }
    }
  }
  return matches
    .sort((a, b) => Number(b.exported) - Number(a.exported) || a.name.length - b.name.length || a.file.localeCompare(b.file))
    .slice(0, limit);
}

function parseArgs(argv) {
  const opts = { filter: '', symbol: '', json: false, exportedOnly: false };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === '--filter' && argv[i + 1] !== undefined) opts.filter = argv[++i];
    else if (t === '--symbol' && argv[i + 1] !== undefined) opts.symbol = argv[++i];
    else if (t === '--json') opts.json = true;
    else if (t === '--exported') opts.exportedOnly = true;
  }
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.symbol) {
    const hits = findSymbols(opts.symbol);
    if (opts.json) {
      console.log(JSON.stringify(hits, null, 2));
    } else if (!hits.length) {
      console.log(`No symbols matching "${opts.symbol}".`);
    } else {
      for (const h of hits) {
        console.log(`${h.file}:${h.line}  [${h.kind}${h.exported ? ' export' : ''}] ${h.name}`);
      }
    }
    process.exit(0);
  }

  const map = buildRepoMap(DEFAULT_ROOT, { filter: opts.filter });
  if (opts.json) {
    console.log(JSON.stringify(map, null, 2));
  } else {
    console.log(`Black Warrant Repo Map (${map.fileCount} files, ${map.totalLines} lines, ${map.totalSymbols} symbols, ${map.compressionRatioPct}% smaller than raw source)`);
    for (const entry of map.files) {
      const syms = opts.exportedOnly ? entry.symbols.filter(s => s.exported) : entry.symbols;
      const preview = opts.filter
        ? syms.map(s => `${s.name}:${s.line}`).join(', ')
        : syms.filter(s => s.exported).slice(0, 8).map(s => `${s.name}:${s.line}`).join(', ');
      console.log(`- ${entry.file} (${entry.lines}L)${preview ? ' -> ' + preview : ''}`);
    }
  }
}
