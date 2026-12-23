import { APP } from './kit.mjs';

export default async function (t) {
  const { page, url, assert, shot, step } = t;
  await step('"/" focuses search; the shortcut sheet lists playground keys', async () => {
    await t.press('/');
    assert.equal(await t.ev(`document.activeElement.id`), 'country-search');
    await page.press('Escape');
    await t.ev('document.activeElement.blur()');
    await page.press('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog')`, 3000);
    assert.match(await page.text('.jb-dialog'), /Play \/ pause magnetic drift/);
    assert.match(await page.text('.jb-dialog'), /Fly to North Magnetic Pole/);
    await page.press('Escape');
  });

  await step('fallback without WebGL/CDN still teaches: polar map, readouts, timeline, places', async () => {
    await page.goto(url('earth-axis/index.html?globe=off'), { waitFor: 'jb' });
    await page.waitFor(`${APP} && ${APP}.status === 'failed'`, 10000);
    assert.equal(await t.ev(`document.querySelector('#ea-stage').dataset.state`), 'fallback');
    assert.ok(await t.ev(`!document.querySelector('#ea-fallback').hidden && !document.querySelector('#ea-map').hidden`));
    assert.equal(await t.ev(`document.querySelector('#ea-view [data-value="globe"]').disabled`), true);
    await page.click('[data-place="mag-s"]');
    await page.waitFor(`${APP}.explorer.state.observer.lat < -60`, 10000);
    await t.press('Home');
    assert.equal(await t.ev(`${APP}.timeline.year`), 1900);
    await page.waitFor(`/70\\.5°N/.test(document.querySelector('[data-out="nPos"]').textContent)`, 15000);
  });
  await shot('fallback');

  await step('reduced motion: no auto-rotate', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.goto(url('earth-axis/index.html'), { waitFor: 'jb' });
    await page.waitFor(`${APP} && ${APP}.status === 'ready'`, 120000);
    assert.equal(await t.ev(`${APP}.layers.rotate`), false);
    assert.equal(await t.ev(`${APP}.globe.g.controls().autoRotate`), false);
    assert.equal(await t.ev(`document.querySelector('#rotation-toggle').checked`), false);
    await t.ev(`Object.keys(localStorage).filter(k => k.startsWith('jb.earth-axis')).forEach(k => localStorage.removeItem(k))`);
  });
}
