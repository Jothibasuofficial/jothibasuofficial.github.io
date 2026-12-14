/**
 * E2E: Earth Axis Explorer. Run via `node tests/e2e/run.mjs earth-axis` (from experiments/).
 * Headless Chrome renders WebGL through SwiftShader at ~1-2 fps, so this spec waits on
 * app state (JB.pg.earthAxis.app) rather than on animation timing.
 */
const APP = 'JB.pg.earthAxis.app';
const snap = `${APP}.explorer.snapshot()`;

export default async function ({ page, url, assert, shot, step }) {
  const ev = (s) => page.eval(s);
  const press = (k, m) => page.eval('document.activeElement && document.activeElement.blur()').then(() => page.press(k, m));

  await step('3D globe loads pinned globe.gl and pinned textures', async () => {
    await ev(`Object.keys(localStorage).filter(k => k.startsWith('jb.earth-axis')).forEach(k => localStorage.removeItem(k))`);
    await page.goto(url('earth-axis/index.html'), { waitFor: 'jb' });
    await page.waitFor(`${APP} && ${APP}.status === 'ready'`, 120000);
    assert.equal(await ev(`document.querySelector('#ea-stage').dataset.state`), 'ready');
    assert.ok(await page.exists('#globe-viz canvas'));
    const urls = await ev(`performance.getEntriesByType('resource').map(e => e.name).filter(n => /globe/.test(n))`);
    assert.ok(urls.some((u) => u.includes('globe.gl@2.46.2/dist/globe.gl.min.js')), 'globe.gl pinned');
    urls.filter((u) => /three-globe/.test(u)).forEach((u) => assert.match(u, /three-globe@2\.45\.7\//));
    assert.ok(urls.every((u) => !/unpkg\.com\/globe\.gl($|\/)/.test(u)), 'no unpinned globe.gl');
    assert.ok(await ev(`!!${APP}.globe.g.showAtmosphere()`));
    assert.equal(await ev(`${APP}.globe.g.pointsData().length`), 5);
    assert.equal(await ev(`${APP}.globe.g.labelsData().length`), 5);
  });

  await step('diagnostics: live coordinates, distance to North, surface speed and new readouts', async () => {
    await page.waitFor(`/LAT: -?\\d/.test(document.querySelector('#ea-coord').textContent)`, 20000);
    const s = await ev(snap);
    assert.match(await page.text('[data-out="distN"]'), /^[\d,]+ km$/);
    assert.match(await page.text('[data-out="speed"]'), /^[\d,]+ km\/h$/);
    assert.match(await page.text('[data-out="distMag"]'), /km$/);
    assert.match(await page.text('[data-out="daylight"]'), /h \d\d m$/);
    assert.ok(s.observer.distGeoN > 0);
    assert.match(await page.text('[data-phenom-badge]'), /Day and night|Midnight sun|Polar night/);
  });

  await step('poles & places: select a pole, fly the camera, show the facts', async () => {
    await page.click('[data-place="mag-n"]');
    assert.equal(await ev(`document.querySelector('[data-place="mag-n"]').getAttribute('aria-pressed')`), 'true');
    await page.waitFor(`(document.querySelector('[data-info-title]') || {}).textContent === 'North Magnetic Pole (NMP)'`, 15000);
    assert.match(await page.text('#ea-info'), /810km \(503 miles\)/);
    await page.waitFor(`${APP}.globe.pov().lat > 80`, 30000);
    await press('2');
    assert.equal(await ev(`${APP}.explorer.state.selected`), 'geo-s');
    await page.waitFor(`/2,835 meters/.test(document.querySelector('#ea-info').textContent)`, 15000);
    await ev(`${APP}.globe.emit('place', 'focus')`); // same path as clicking the 3D point
    await page.waitFor(`/Tamil Nadu/.test((document.querySelector('[data-info-title]') || {}).textContent)`, 15000);
  });

  await step('territory search: rank, keyboard select, fly and show insight', async () => {
    await page.waitFor(`!document.querySelector('#country-search').disabled`, 30000);
    await page.type('#country-search', 'ind');
    await page.waitFor(`document.querySelectorAll('#search-results [data-iso]').length >= 2`, 10000);
    assert.equal(await ev(`document.querySelector('#search-results [data-iso]').dataset.iso`), 'IND');
    await page.press('ArrowDown'); await page.press('ArrowUp'); await page.press('Enter');
    assert.ok(await ev(`!document.querySelector('#country-intel').hidden`));
    assert.equal((await page.text('[data-country-name]')).trim(), 'India');
    assert.equal((await page.text('[data-country-iso]')).trim(), 'IND');
    assert.ok(await ev(`document.querySelector('#search-results').hidden`));
    // clicking a country polygon uses the same handler
    await ev(`${APP}.globe.emit('country', ${APP}.search.index.items.find(c => c.name === 'France').feature)`);
    assert.equal((await page.text('[data-country-iso]')).trim(), 'FRA');
  });

  await step('timeline: scrub, milestones, keyboard steps, span, speed and playback to the end', async () => {
    await ev(`(() => { const r = document.querySelector('#ea-year'); r.value = 1950; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await page.waitFor(`document.querySelector('[data-hud="year"]').textContent === '1950'`, 5000);
    assert.match(await page.text('#ea-drift-text'), /in 1950/);
    const n = await ev(snap);
    assert.ok(Math.abs(n.north.lat - 74.64) < 0.05, 'NMP 1950 from NOAA');
    await page.click('#ea-timeline [data-year="1948"]');
    assert.equal(await ev(`${APP}.timeline.year`), 1948);
    await press('ArrowRight'); assert.equal(await ev(`${APP}.timeline.year`), 1949);
    await press('ArrowLeft', { shift: true }); assert.equal(await ev(`${APP}.timeline.year`), 1939);
    await press('End'); assert.equal(await ev(`${APP}.timeline.year`), 2025);
    await page.click('#ea-span [data-value="historic"]');
    assert.equal(await ev(`document.querySelector('#ea-year').min`), '1590');
    assert.ok(await page.exists('#ea-timeline [data-year="1831"]'));
    await press('y'); assert.equal(await ev(`${APP}.timeline.from`), 1900);
    await page.click('#ea-speed [data-value="5x"]');
    assert.equal(await ev(`${APP}.timeline.speed`), 40);
    await ev(`${APP}.timeline.setYear(2022)`);
    await page.click('#ea-timeline [data-tl="play"]');
    assert.equal(await ev(`document.querySelector('[data-tl="play"]').getAttribute('aria-pressed')`), 'true');
    await page.waitFor(`!${APP}.timeline.playing && ${APP}.timeline.year === 2025`, 20000);
    await page.waitFor(`[...document.querySelectorAll('.jb-toast')].some(t => /Reached 2025/.test(t.textContent))`, 5000);
    await press(' ');
    assert.equal(await ev(`${APP}.timeline.playing`), true);
    await press(' ');
    assert.equal(await ev(`${APP}.timeline.playing`), false);
    assert.ok((await ev(`${APP}.globe.g.pathsData().filter(p => /^trail/.test(p.id)).length`)) === 2, 'drift trails drawn');
  });
  await shot('timeline');

  await step('seasons: presets, day slider, subsolar latitude and polar phenomena', async () => {
    await page.click('#ea-season [data-value="dec"]');
    const diag = await ev(`(() => { const b = document.querySelector('#ea-season [data-value="dec"]').getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return JSON.stringify({ hit: e && e.outerHTML.slice(0, 80), day: ${APP}.explorer.state.day, badge: document.querySelector('[data-out="dateBadge"]').textContent, active: document.activeElement && document.activeElement.outerHTML.slice(0, 60) }); })()`);
    await page.waitFor(`document.querySelector('[data-out="dateBadge"]').textContent === 'Dec 21'`, 30000).catch((e) => { throw new Error(e.message + ' ' + diag); });
    await page.waitFor(`/S$/.test(document.querySelector('[data-out="subsolar"]').textContent)`, 15000);
    await ev(`(() => { const r = document.querySelector('#ea-day'); r.value = 120; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await page.waitFor(`${APP}.explorer.state.day === 120`, 3000);
    await page.waitFor(`!document.querySelector('#ea-season [aria-pressed="true"]')`, 15000);
    await press('s');
    assert.ok([79, 172, 265, 355].includes(await ev(`${APP}.explorer.state.day`)));
    assert.ok(await page.exists('#ea-tilt svg [data-chords] line.obs'));
  });

  await step('layers: switches and keys toggle the globe', async () => {
    await page.click('#atmosphere-toggle');
    assert.equal(await ev(`${APP}.globe.g.showAtmosphere()`), false);
    await press('a');
    assert.equal(await ev(`${APP}.globe.g.showAtmosphere()`), true);
    await page.waitFor(`${APP}.globe.g.polygonsData().length > 100`, 20000);
    await press('b'); assert.equal(await ev(`${APP}.globe.g.polygonsData().length`), 0);
    await press('b'); await page.waitFor(`${APP}.globe.g.polygonsData().length > 100`, 15000);
    await press('l'); assert.equal(await ev(`${APP}.globe.g.labelsData().length`), 0);
    await press('l');
    await press('g'); assert.equal(await ev(`${APP}.globe.g.showGraticules()`), true);
    await press('g');
    await press('r'); assert.equal(await ev(`${APP}.layers.rotate`), false);
    await press('r'); assert.equal(await ev(`${APP}.layers.rotate`), true);
    await press('c');
    await page.waitFor(`!${APP}.globe.g.pathsData().some(p => p.id === 'subsolar')`, 10000);
    await press('c');
  });

  await step('zoom buttons, theme-aware texture and reset view', async () => {
    const a0 = await ev(`${APP}.globe.pov().altitude`);
    await page.click('[data-zoom="in"]');
    await page.waitFor(`${APP}.globe.pov().altitude < ${a0} - 0.05`, 10000);
    await page.click('[data-theme-toggle]');
    await page.waitFor(`/earth-night/.test(${APP}.globe.g.globeImageUrl())`, 30000);
    await page.click('[data-theme-toggle]');
    await page.waitFor(`/blue-marble/.test(${APP}.globe.g.globeImageUrl())`, 30000);
    await press('0');
    assert.equal(await ev(`${APP}.explorer.state.selected`), null);
    await page.waitFor(`/Select a feature or pole/.test(document.querySelector('#ea-info').textContent)`, 15000);
    await page.waitFor(`Math.abs(${APP}.globe.pov().lat - 11.12) < 1`, 20000);
  });

  await step('polar map: switch view, pick an observer, change hemisphere', async () => {
    await page.click('#ea-view [data-value="map"]');
    assert.ok(await ev(`!document.querySelector('#ea-map').hidden`));
    await page.click('#ea-map svg');
    await page.waitFor(`${APP}.explorer.state.observer.lat > 80`, 10000); // centre of the map = near the pole
    await page.click('#ea-hemi [data-value="south"]');
    assert.match(await ev(`document.querySelector('#ea-map svg').getAttribute('aria-label')`), /southern/);
    await press('v');
    assert.equal(await ev(`${APP}.view`), 'globe');
  });

  await step('"/" focuses search; the shortcut sheet lists playground keys', async () => {
    await press('/');
    assert.equal(await ev(`document.activeElement.id`), 'country-search');
    await page.press('Escape');
    await ev('document.activeElement.blur()');
    await page.press('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog')`, 3000);
    assert.match(await page.text('.jb-dialog'), /Play \/ pause magnetic drift/);
    assert.match(await page.text('.jb-dialog'), /Fly to North Magnetic Pole/);
    await page.press('Escape');
  });

  await step('fallback without WebGL/CDN still teaches: polar map, readouts, timeline, places', async () => {
    await page.goto(url('earth-axis/index.html?globe=off'), { waitFor: 'jb' });
    await page.waitFor(`${APP} && ${APP}.status === 'failed'`, 10000);
    assert.equal(await ev(`document.querySelector('#ea-stage').dataset.state`), 'fallback');
    assert.ok(await ev(`!document.querySelector('#ea-fallback').hidden && !document.querySelector('#ea-map').hidden`));
    assert.equal(await ev(`document.querySelector('#ea-view [data-value="globe"]').disabled`), true);
    await page.click('[data-place="mag-s"]');
    await page.waitFor(`${APP}.explorer.state.observer.lat < -60`, 10000);
    await press('Home');
    assert.equal(await ev(`${APP}.timeline.year`), 1900);
    await page.waitFor(`/70\\.5°N/.test(document.querySelector('[data-out="nPos"]').textContent)`, 15000);
  });
  await shot('fallback');

  await step('reduced motion: no auto-rotate', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.goto(url('earth-axis/index.html'), { waitFor: 'jb' });
    await page.waitFor(`${APP} && ${APP}.status === 'ready'`, 120000);
    assert.equal(await ev(`${APP}.layers.rotate`), false);
    assert.equal(await ev(`${APP}.globe.g.controls().autoRotate`), false);
    assert.equal(await ev(`document.querySelector('#rotation-toggle').checked`), false);
    await ev(`Object.keys(localStorage).filter(k => k.startsWith('jb.earth-axis')).forEach(k => localStorage.removeItem(k))`);
  });
}
