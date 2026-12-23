import { APP, step } from './kit.mjs';

export default async function (t) {
  const { page, assert, shot } = t;
  await t.step('SVG link colours come from tokens and repaint on theme change', async () => {
    const fill = `document.querySelector('.osi-fiber-pipe').getAttribute('fill')`;
    const a = await page.eval(fill);
    assert.equal(a, await page.eval(`getComputedStyle(document.documentElement).getPropertyValue('--jb-bg').trim()`));
    await page.click('[data-theme-toggle]');
    await page.sleep(100);
    const b = await page.eval(fill);
    assert.notEqual(a, b);
    assert.equal(b, await page.eval(`getComputedStyle(document.documentElement).getPropertyValue('--jb-bg').trim()`));
    await page.eval(`${APP}.tx.seek(5)`);
    await shot('dark-run');
    await page.click('[data-theme-toggle]');
  });

  await t.step('preferences persist across reloads; ?scenario= deep link', async () => {
    await page.click('#osi-scenario [data-value="dns"]');
    await page.goto(t.at, { waitFor: 'jb' });
    assert.equal(await page.eval(`${APP}.state.scenario.id`), 'dns');
    await page.goto(t.at + '?scenario=https', { waitFor: 'jb' });
    assert.equal(await page.eval(`${APP}.state.scenario.id`), 'https');
    await page.click('#osi-scenario [data-value="https"]');
  });

  await t.step('reduced motion: playback still completes, with no light pulses', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await t.fresh();
    await page.click('#osi-speed [data-value="4"]');
    await page.click('#osi-play');
    await page.waitFor(`${step} && ${step}.id === 'transit'`, 8000);
    assert.equal(await page.count('.osi-fiber-pulses rect'), 0);
    await page.waitFor(`${APP}.tx.state === 'done'`, 12000);
    await page.viewport({ width: 1440, height: 900, reducedMotion: false });
    await t.fresh();
  });
}
