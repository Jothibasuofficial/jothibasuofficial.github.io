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
 *   t.page (see cdp.mjs), t.url(path), t.assert (node:assert/strict), t.shot(name)
 *   export const ignoreErrors = [/regex/]   for known, accepted third-party noise
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import { join, extname, dirname, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { Browser } from './cdp.mjs';

const EXP = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = join(EXP, '..');
const ART = join(EXP, 'tests', 'e2e', 'artifacts');
const argv = process.argv.slice(2);
const only = argv.filter((a) => !a.startsWith('--'));
const SHOTS = argv.includes('--shots');
const HEADED = argv.includes('--headed');
const catalog = createRequire(import.meta.url)(join(SITE, 'assets', 'js', 'playgrounds.js'));

/* ---------- static server ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
function serve() {
  const server = createServer(async (req, res) => {
    try {
      let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
      if (p.includes('..')) throw new Error('bad path');
      let file = join(SITE, p);
      if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(body);
    } catch (e) { res.writeHead(404); res.end('not found'); }
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

/* ---------- reporting ---------- */
const results = [];
const C = { g: (s) => `\x1b[32m${s}\x1b[0m`, r: (s) => `\x1b[31m${s}\x1b[0m`, d: (s) => `\x1b[2m${s}\x1b[0m`, b: (s) => `\x1b[1m${s}\x1b[0m` };

async function runSuite(name, fn) {
  console.log('\n' + C.b(name));
  const steps = [];
  const step = async (label, body) => {
    const t0 = Date.now();
    try { await body(); steps.push({ label, ok: true }); console.log('  ' + C.g('✓') + ' ' + label + C.d(` (${Date.now() - t0}ms)`)); }
    catch (e) { steps.push({ label, ok: false, err: e }); console.log('  ' + C.r('✗ ' + label) + '\n    ' + C.r(String(e.message || e).split('\n').join('\n    '))); }
  };
  try { await fn(step); } catch (e) { steps.push({ label: 'suite crashed', ok: false, err: e }); console.log('  ' + C.r('✗ suite crashed: ' + (e.stack || e))); }
  results.push({ name, steps });
}

const filterErrors = (errs, ignore) => errs.filter((e) => !(ignore || []).some((re) => re.test(e)));

/* ---------- generic smoke for any playground ---------- */
async function smoke(browser, base, entry, spec) {
  const url = `${base}/experiments/${entry.path}`;
  const ignore = (spec && spec.ignoreErrors) || [];
  const shell = entry.shell !== false;
  const page = await browser.newPage({ width: 1440, height: 900 });
  const shot = async (n) => { if (SHOTS) await page.screenshot(join(ART, `${entry.id}-${n}.png`)); };
  try {
    await runSuite(`${entry.name}  ${C.d(entry.path)}`, async (step) => {
      await step('loads without JS errors or failed requests', async () => {
        await page.goto(url, { waitFor: shell ? 'jb' : 'load' });
        await page.sleep(900);
        const errs = filterErrors(page.errors, ignore);
        assert.deepEqual(errs, [], 'page errors:\n' + errs.join('\n'));
      });
      await shot('desktop');
      if (shell) {
        await step('mounts the shared header with breadcrumb and prev/next', async () => {
          assert.ok(await page.exists('header.jb-top .jb-crumbs'), 'missing .jb-top header');
          assert.equal((await page.text('.jb-crumbs .here')).trim(), entry.name);
          assert.equal(await page.count('[data-nav]'), 2);
        });
        await step('uses the shared design system (no Tailwind CDN, shared bundle loaded)', async () => {
          const r = await page.eval(`({ tw: !!document.querySelector('script[src*="tailwind"]'), css: !!document.querySelector('link[href*="shared/dist/jb.css"]'), font: getComputedStyle(document.body).fontFamily })`);
          assert.equal(r.tw, false, 'Tailwind CDN script still present');
          assert.ok(r.css, 'shared/dist/jb.css not linked');
          assert.match(r.font, /Plus Jakarta Sans/);
        });
        await step('theme toggle switches and persists', async () => {
          const before = await page.eval(`document.documentElement.classList.contains('dark')`);
          await page.click('[data-theme-toggle]');
          await page.sleep(150);
          const after = await page.eval(`document.documentElement.classList.contains('dark')`);
          assert.notEqual(after, before);
          assert.equal(await page.eval(`localStorage.getItem('jb-portfolio-theme')`), after ? 'dark' : 'light');
          await shot(after ? 'dark' : 'light');
          await page.click('[data-theme-toggle]');
        });
        await step('share button opens its menu and Esc closes it', async () => {
          await page.click('[data-share]');
          await page.waitFor(`document.querySelectorAll('.jb-share-menu [data-share-to]').length === 5`, 3000);
          await shot('share');
          await page.press('Escape');
          await page.waitFor(`!document.querySelector('.jb-share-menu')`, 3000);
        });
        await step('"?" opens the shortcuts sheet and Esc closes it', async () => {
          await page.eval('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
          await page.eval(`document.body.focus()`);
          await page.press('?', { shift: true });
          await page.waitFor(`document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, 3000);
          await page.press('Escape');
          await page.waitFor(`!document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, 3000);
        });
      }
      if (spec && spec.default) {
        const t = { page, url: (p) => `${base}/experiments/${p}`, base, assert, shot, entry, step };
        await spec.default(t);
        await step('no errors after the scripted interactions', async () => {
          const errs = filterErrors(page.errors, ignore);
          assert.deepEqual(errs, [], errs.join('\n'));
        });
      }
      await step('mobile (390px): renders without horizontal overflow or errors', async () => {
        await page.viewport({ width: 390, height: 844, mobile: true });
        await page.goto(url, { waitFor: shell ? 'jb' : 'load' });
        await page.sleep(600);
        const over = await page.eval(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
        await shot('mobile');
        assert.ok(over <= 1, `page is ${over}px wider than the viewport`);
        const errs = filterErrors(page.errors, ignore);
        assert.deepEqual(errs, [], errs.join('\n'));
      });
    });
  } finally { await browser.closePage(page); }
}

async function loadSpec(file) { return existsSync(file) ? import(pathToFileURL(file).href) : null; }

/* ---------- main ---------- */
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
if (SHOTS) mkdirSync(ART, { recursive: true });
const browser = await Browser.launch({ headless: !HEADED });
try {
  if (!only.length || only.includes('home')) {
    const spec = await loadSpec(join(EXP, 'home', 'tests', 'catalog.e2e.mjs'));
    const page = await browser.newPage({ width: 1440, height: 900 });
    await runSuite('Catalogue  ' + C.d('experiments/index.html'), async (step) => {
      const t = { page, url: (p) => `${base}/experiments/${p}`, base, assert, shot: async (n) => SHOTS && page.screenshot(join(ART, `home-${n}.png`)), step };
      await spec.default(t);
    });
    await browser.closePage(page);
  }
  for (const entry of catalog.filter((e) => e.status === 'live' && (!only.length || only.includes(e.id)))) {
    await smoke(browser, base, entry, await loadSpec(join(EXP, entry.id, 'tests', `${entry.id}.e2e.mjs`)));
  }
} finally {
  await browser.close();
  server.close();
}

const all = results.flatMap((r) => r.steps);
const failed = all.filter((s) => !s.ok);
console.log('\n' + (failed.length ? C.r(`✗ ${failed.length} of ${all.length} checks failed`) : C.g(`✓ all ${all.length} checks passed`)) + C.d(` across ${results.length} suites`));
if (failed.length) {
  results.forEach((r) => r.steps.filter((s) => !s.ok).forEach((s) => console.log(C.r('  • ' + r.name.replace(/\x1b\[[0-9;]*m/g, '') + ' › ' + s.label))));
}
process.exit(failed.length ? 1 : 0);
