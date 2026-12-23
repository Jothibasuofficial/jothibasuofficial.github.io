#!/usr/bin/env node
/**
 * E2E runner: serves the repo root (as GitHub Pages does), opens every page in
 * headless Chrome and runs:
 *   1. generic smoke checks for EVERY live playground (from the catalogue):
 *      loads with zero JS errors / failed local requests, shared header mounted,
 *      theme toggle works, shortcuts sheet opens, no horizontal overflow on mobile
 *   2. the page's own spec, if present:  <id>/tests/<id>.e2e.mjs   (catalogue: home/tests/catalog.e2e.mjs)
 *
 *   node tests/e2e/run.mjs                 all
 *   node tests/e2e/run.mjs osi-model home  only these
 *   node tests/e2e/run.mjs --shots         also save screenshots to tests/e2e/artifacts/
 *   node tests/e2e/run.mjs --headed        watch it run
 *
 * Spec contract:  export default async function (t) { await t.step('does X', async () => { ... }) }
 *   t.page (see lib/page.mjs), t.url(path), t.assert (node:assert/strict), t.shot(name)
 *   export const ignoreErrors = [/regex/]   for known, accepted third-party noise
 */
import { existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { Browser } from './lib/browser.mjs';
import { serve } from './lib/server.mjs';
import { smoke } from './lib/smoke.mjs';
import { runSuite, summary, C } from './lib/report.mjs';

const EXP = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = join(EXP, '..');
const argv = process.argv.slice(2);
const only = argv.filter((a) => !a.startsWith('--'));
const shots = argv.includes('--shots') && join(EXP, 'tests', 'e2e', 'artifacts');
const wanted = (id) => !only.length || only.includes(id);
createRequire(import.meta.url)('../../tools/lib/load.cjs').run(join(SITE, 'assets', 'dist', 'playgrounds.js'));

const loadSpec = async (id, name = id) => {
  const file = join(EXP, id, 'tests', `${name}.e2e.mjs`);
  return existsSync(file) ? import(pathToFileURL(file).href) : null;
};

async function catalogue({ browser, base }) {
  const spec = await loadSpec('home', 'catalog');
  const page = await browser.newPage({ width: 1440, height: 900 });
  const shot = async (n) => shots && page.screenshot(join(shots, `home-${n}.png`));
  await runSuite('Catalogue  ' + C.d('experiments/index.html'), (step) => spec.default({ page, url: (p) => `${base}/experiments/${p}`, base, assert, shot, step }));
  await browser.closePage(page);
}

const server = await serve(SITE);
if (shots) mkdirSync(shots, { recursive: true });
const browser = await Browser.launch({ headless: !argv.includes('--headed') });
const run = { browser, shots, base: `http://127.0.0.1:${server.address().port}` };
try {
  if (wanted('home')) await catalogue(run);
  for (const entry of globalThis.PLAYGROUND_CATALOG.filter((e) => e.status === 'live' && wanted(e.id))) await smoke(run, entry, await loadSpec(entry.id));
} finally {
  await browser.close();
  server.close();
}
process.exit(summary() ? 1 : 0);
