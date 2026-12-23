import { APP, snap } from './kit.mjs';

export default async function (t) {
  const { page, url, assert, step } = t;
  await step('3D globe loads pinned globe.gl and pinned textures', async () => {
    await t.ev(`Object.keys(localStorage).filter(k => k.startsWith('jb.earth-axis')).forEach(k => localStorage.removeItem(k))`);
    await page.goto(url('earth-axis/index.html'), { waitFor: 'jb' });
    await page.waitFor(`${APP} && ${APP}.status === 'ready'`, 120000);
    assert.equal(await t.ev(`document.querySelector('#ea-stage').dataset.state`), 'ready');
    assert.ok(await page.exists('#globe-viz canvas'));
    const urls = await t.ev(`performance.getEntriesByType('resource').map(e => e.name).filter(n => /globe/.test(n))`);
    assert.ok(urls.some((u) => u.includes('globe.gl@2.46.2/dist/globe.gl.min.js')), 'globe.gl pinned');
    urls.filter((u) => /three-globe/.test(u)).forEach((u) => assert.match(u, /three-globe@2\.45\.7\//));
    assert.ok(urls.every((u) => !/unpkg\.com\/globe\.gl($|\/)/.test(u)), 'no unpinned globe.gl');
    assert.ok(await t.ev(`!!${APP}.globe.g.showAtmosphere()`));
    assert.equal(await t.ev(`${APP}.globe.g.pointsData().length`), 5);
    assert.equal(await t.ev(`${APP}.globe.g.labelsData().length`), 5);
  });

  await step('diagnostics: live coordinates, distance to North, surface speed and new readouts', async () => {
    await page.waitFor(`/LAT: -?\\d/.test(document.querySelector('#ea-coord').textContent)`, 20000);
    const s = await t.ev(snap);
    assert.match(await page.text('[data-out="distN"]'), /^[\d,]+ km$/);
    assert.match(await page.text('[data-out="speed"]'), /^[\d,]+ km\/h$/);
    assert.match(await page.text('[data-out="distMag"]'), /km$/);
    assert.match(await page.text('[data-out="daylight"]'), /h \d\d m$/);
    assert.ok(s.observer.distGeoN > 0);
    assert.match(await page.text('[data-phenom-badge]'), /Day and night|Midnight sun|Polar night/);
  });

  await step('poles & places: select a pole, fly the camera, show the facts', async () => {
    await page.click('[data-place="mag-n"]');
    assert.equal(await t.ev(`document.querySelector('[data-place="mag-n"]').getAttribute('aria-pressed')`), 'true');
    await page.waitFor(`(document.querySelector('[data-info-title]') || {}).textContent === 'North Magnetic Pole (NMP)'`, 15000);
    assert.match(await page.text('#ea-info'), /810km \(503 miles\)/);
    await page.waitFor(`${APP}.globe.pov().lat > 80`, 30000);
    await t.press('2');
    assert.equal(await t.ev(`${APP}.explorer.state.selected`), 'geo-s');
    await page.waitFor(`/2,835 meters/.test(document.querySelector('#ea-info').textContent)`, 15000);
    await t.ev(`${APP}.globe.emit('place', 'focus')`); // same path as clicking the 3D point
    await page.waitFor(`/Tamil Nadu/.test((document.querySelector('[data-info-title]') || {}).textContent)`, 15000);
  });

  await step('territory search: rank, keyboard select, fly and show insight', async () => {
    await page.waitFor(`!document.querySelector('#country-search').disabled`, 30000);
    await page.type('#country-search', 'ind');
    await page.waitFor(`document.querySelectorAll('#search-results [data-iso]').length >= 2`, 10000);
    assert.equal(await t.ev(`document.querySelector('#search-results [data-iso]').dataset.iso`), 'IND');
    await page.press('ArrowDown'); await page.press('ArrowUp'); await page.press('Enter');
    assert.ok(await t.ev(`!document.querySelector('#country-intel').hidden`));
    assert.equal((await page.text('[data-country-name]')).trim(), 'India');
    assert.equal((await page.text('[data-country-iso]')).trim(), 'IND');
    assert.ok(await t.ev(`document.querySelector('#search-results').hidden`));
    // clicking a country polygon uses the same handler
    await t.ev(`${APP}.globe.emit('country', ${APP}.search.index.items.find(c => c.name === 'France').feature)`);
    assert.equal((await page.text('[data-country-iso]')).trim(), 'FRA');
  });
}
