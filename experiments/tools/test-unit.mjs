#!/usr/bin/env node
/**
 * Unit-test runner. Node 20's `node --test` does not expand globs, so this
 * collects every `*.test.js` under tests/unit/ and each playground's tests/
 * folder, then hands the explicit list to the built-in runner.
 *
 *   node tools/test-unit.mjs            all unit tests
 *   node tools/test-unit.mjs osi-model  only files whose path contains "osi-model"
 */
import { readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', 'shared', 'tools', 'tests', '.git']);

function testsIn(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.test.js'))
    .map((f) => join(dir, f));
}

export function collect(root = ROOT) {
  const files = testsIn(join(root, 'tests', 'unit'));
  for (const name of readdirSync(root).sort()) {
    if (SKIP.has(name) || name.startsWith('.')) continue;
    const dir = join(root, name);
    if (statSync(dir).isDirectory()) files.push(...testsIn(join(dir, 'tests')));
  }
  return files;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const filters = process.argv.slice(2);
  const files = collect().filter((f) => !filters.length || filters.some((x) => f.includes(x)));
  if (!files.length) {
    console.error('No unit tests matched.');
    process.exit(1);
  }
  console.log(`Running ${files.length} test file(s):\n  ` + files.map((f) => relative(ROOT, f)).join('\n  '));
  const r = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit', cwd: ROOT });
  process.exit(r.status ?? 1);
}
