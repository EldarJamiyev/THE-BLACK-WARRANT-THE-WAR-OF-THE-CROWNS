import { spawnSync } from 'node:child_process';
import { resolve, relative, isAbsolute } from 'node:path';
import { statSync } from 'node:fs';

// Run from the repository root after validating the listed files.
const [message, ...files] = process.argv.slice(2);
function git(...args) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  if (result.error || result.status !== 0) {
    throw new Error(result.error?.message || result.stderr || `git ${args[0]} failed`);
  }
  return result.stdout;
}

if (!message || !files.length) throw new Error('Usage: node scripts/sync-completed-work.mjs "type: message" file...');
if (git('branch', '--show-current').trim() !== 'main') throw new Error('Automatic sync requires main.');
if (git('diff', '--name-only', '--diff-filter=U').trim()) throw new Error('Resolve unmerged files before syncing.');
const paths = files.map(file => {
  const rel = relative(process.cwd(), resolve(file)).replaceAll('\\', '/');
  if (!rel || rel.startsWith('../') || isAbsolute(rel)) throw new Error(`Invalid file path: ${file}`);
  try {
    if (statSync(resolve(file)).isDirectory()) throw new Error(`Expected a file: ${file}`);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return rel;
});
const staged = git('diff', '--cached', '--name-only', '-z').split('\0').filter(Boolean);
if (staged.some(file => !paths.includes(file))) throw new Error('Unrelated staged files exist.');
git('--literal-pathspecs', 'add', '-A', '--', ...paths);
if (git('diff', '--cached', '--name-only').trim()) {
  process.stdout.write(git('commit', '-m', message));
}
process.stdout.write(git('push', 'origin', 'main'));
