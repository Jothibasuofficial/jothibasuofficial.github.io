import { APP, PAGE, E } from './kit.mjs';

export default async function (spec) {
  const { page, url, assert, shot, step } = spec;
  await step('SVG colours follow the theme tokens', async () => {
    const stroke = () => page.eval(`getComputedStyle(document.querySelector('#map [data-node="browser"] .frame')).fill`);
    const grad = () => page.eval(`document.querySelector('#mlm-grad-req stop').getAttribute('stop-color')`);
    const before = [await stroke(), await grad()];
    await page.click('[data-theme-toggle]');
    await page.sleep(500);
    const after = [await stroke(), await grad()];
    assert.notEqual(before[0], after[0], 'node fill re-themed');
    assert.notEqual(before[1], after[1], 'packet gradient re-read from tokens');
    await page.click('[data-theme-toggle]');
  });

  await step('deep link ?scenario=duplicate selects that scenario', async () => {
    await page.goto(url(PAGE + '?scenario=duplicate'), { waitFor: 'jb' });
    await page.waitFor(`window.${APP}`);
    assert.equal(await page.eval(`document.querySelector('#scenarios [data-scenario="duplicate"]').getAttribute('aria-pressed')`), 'true');
  });

  await step('reduced motion: no in-between frames (each step shows its settled result)', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.goto(url(PAGE + '?scenario=register'), { waitFor: 'jb' });
    await page.waitFor(`window.${APP}`);
    assert.equal(await page.eval(`${APP}.reduced`), true);
    await page.eval(`${E}.seek(${E}.tl[0].duration / 3)`);
    assert.equal(await page.text('#map .val'), 'jothibasu@example.com', 'typing shown complete, not animated');
    await page.viewport({ width: 1440, height: 900, reducedMotion: false });
  });

  await step('mobile (390px): tall map layout and usable transport', async () => {
    await page.viewport({ width: 390, height: 844, mobile: true });
    await page.goto(url(PAGE), { waitFor: 'jb' });
    await page.waitFor(`window.${APP}`);
    assert.equal(await page.eval(`document.querySelector('#map').dataset.layout`), 'tall');
    await page.click('#play');
    await page.sleep(1500);
    assert.equal((await spec.st()).status, 'running');
    await shot('mobile-running');
    await page.click('#play');
    assert.ok(await page.eval('document.documentElement.scrollWidth - innerWidth') <= 1);
  });
}
