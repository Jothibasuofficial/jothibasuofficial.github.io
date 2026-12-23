import { APP } from './kit.mjs';

export default async function (t) {
  const { page, assert, step } = t;
  await step('layers: switches and keys toggle the globe', async () => {
    await page.click('#atmosphere-toggle');
    assert.equal(await t.ev(`${APP}.globe.g.showAtmosphere()`), false);
    await t.press('a');
    assert.equal(await t.ev(`${APP}.globe.g.showAtmosphere()`), true);
    await page.waitFor(`${APP}.globe.g.polygonsData().length > 100`, 20000);
    await t.press('b'); assert.equal(await t.ev(`${APP}.globe.g.polygonsData().length`), 0);
    await t.press('b'); await page.waitFor(`${APP}.globe.g.polygonsData().length > 100`, 15000);
    await t.press('l'); assert.equal(await t.ev(`${APP}.globe.g.labelsData().length`), 0);
    await t.press('l');
    await t.press('g'); assert.equal(await t.ev(`${APP}.globe.g.showGraticules()`), true);
    await t.press('g');
    await t.press('r'); assert.equal(await t.ev(`${APP}.layers.rotate`), false);
    await t.press('r'); assert.equal(await t.ev(`${APP}.layers.rotate`), true);
    await t.press('c');
    await page.waitFor(`!${APP}.globe.g.pathsData().some(p => p.id === 'subsolar')`, 10000);
    await t.press('c');
  });

  await step('zoom buttons, theme-aware texture and reset view', async () => {
    const a0 = await t.ev(`${APP}.globe.pov().altitude`);
    await page.click('[data-zoom="in"]');
    await page.waitFor(`${APP}.globe.pov().altitude < ${a0} - 0.05`, 10000);
    await page.click('[data-theme-toggle]');
    await page.waitFor(`/earth-night/.test(${APP}.globe.g.globeImageUrl())`, 30000);
    await page.click('[data-theme-toggle]');
    await page.waitFor(`/blue-marble/.test(${APP}.globe.g.globeImageUrl())`, 30000);
    await t.press('0');
    assert.equal(await t.ev(`${APP}.explorer.state.selected`), null);
    await page.waitFor(`/Select a feature or pole/.test(document.querySelector('#ea-info').textContent)`, 15000);
    await page.waitFor(`Math.abs(${APP}.globe.pov().lat - 11.12) < 1`, 20000);
  });

  await step('polar map: switch view, pick an observer, change hemisphere', async () => {
    await page.click('#ea-view [data-value="map"]');
    assert.ok(await t.ev(`!document.querySelector('#ea-map').hidden`));
    await page.click('#ea-map svg');
    await page.waitFor(`${APP}.explorer.state.observer.lat > 80`, 10000); // centre of the map = near the pole
    await page.click('#ea-hemi [data-value="south"]');
    assert.match(await t.ev(`document.querySelector('#ea-map svg').getAttribute('aria-label')`), /southern/);
    await t.press('v');
    assert.equal(await t.ev(`${APP}.view`), 'globe');
  });
}
