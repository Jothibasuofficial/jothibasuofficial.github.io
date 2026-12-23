/** Smoke checks for any playground. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { runSuite, C } from './report.mjs';
import { shellChecks } from './shell-checks.mjs';

const filterErrors = (errs, ignore) => errs.filter((e) => !(ignore || []).some((re) => re.test(e)));

/** Open one playground, run the checks every page must pass, then its own spec. */
export async function smoke({ browser, base, shots }, entry, spec) {
  const url = `${base}/experiments/${entry.path}`;
  const ignore = (spec && spec.ignoreErrors) || [];
  const shell = entry.shell !== false;
  const page = await browser.newPage({ width: 1440, height: 900 });
  const shot = async (n) => { if (shots) await page.screenshot(join(shots, `${entry.id}-${n}.png`)); };
  try {
    await runSuite(`${entry.name}  ${C.d(entry.path)}`, async (step) => {
      await step('loads without JS errors or failed requests', async () => {
        await page.goto(url, { waitFor: shell ? 'jb' : 'load' });
        await page.sleep(900);
        const errs = filterErrors(page.errors, ignore);
        assert.deepEqual(errs, [], 'page errors:\n' + errs.join('\n'));
      });
      await shot('desktop');
      if (shell) await shellChecks({ page, entry, shot, step });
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
