import { APP, snap } from './kit.mjs';

export default async function (t) {
  const { page, assert, shot, step } = t;
  await step('timeline: scrub, milestones, keyboard steps, span, speed and playback to the end', async () => {
    await t.ev(`(() => { const r = document.querySelector('#ea-year'); r.value = 1950; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await page.waitFor(`document.querySelector('[data-hud="year"]').textContent === '1950'`, 5000);
    assert.match(await page.text('#ea-drift-text'), /in 1950/);
    const n = await t.ev(snap);
    assert.ok(Math.abs(n.north.lat - 74.64) < 0.05, 'NMP 1950 from NOAA');
    await page.click('#ea-timeline [data-year="1948"]');
    assert.equal(await t.ev(`${APP}.timeline.year`), 1948);
    await t.press('ArrowRight'); assert.equal(await t.ev(`${APP}.timeline.year`), 1949);
    await t.press('ArrowLeft', { shift: true }); assert.equal(await t.ev(`${APP}.timeline.year`), 1939);
    await t.press('End'); assert.equal(await t.ev(`${APP}.timeline.year`), 2025);
    await page.click('#ea-span [data-value="historic"]');
    assert.equal(await t.ev(`document.querySelector('#ea-year').min`), '1590');
    assert.ok(await page.exists('#ea-timeline [data-year="1831"]'));
    await t.press('y'); assert.equal(await t.ev(`${APP}.timeline.from`), 1900);
    await page.click('#ea-speed [data-value="5x"]');
    assert.equal(await t.ev(`${APP}.timeline.speed`), 40);
    await t.ev(`${APP}.timeline.setYear(2022)`);
    await page.click('#ea-timeline [data-tl="play"]');
    assert.equal(await t.ev(`document.querySelector('[data-tl="play"]').getAttribute('aria-pressed')`), 'true');
    await page.waitFor(`!${APP}.timeline.playing && ${APP}.timeline.year === 2025`, 20000);
    await page.waitFor(`[...document.querySelectorAll('.jb-toast')].some(t => /Reached 2025/.test(t.textContent))`, 5000);
    await t.press(' ');
    assert.equal(await t.ev(`${APP}.timeline.playing`), true);
    await t.press(' ');
    assert.equal(await t.ev(`${APP}.timeline.playing`), false);
    assert.ok((await t.ev(`${APP}.globe.g.pathsData().filter(p => /^trail/.test(p.id)).length`)) === 2, 'drift trails drawn');
  });
  await shot('timeline');

  await step('seasons: presets, day slider, subsolar latitude and polar phenomena', async () => {
    await page.click('#ea-season [data-value="dec"]');
    const diag = await t.ev(`(() => { const b = document.querySelector('#ea-season [data-value="dec"]').getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return JSON.stringify({ hit: e && e.outerHTML.slice(0, 80), day: ${APP}.explorer.state.day, badge: document.querySelector('[data-out="dateBadge"]').textContent, active: document.activeElement && document.activeElement.outerHTML.slice(0, 60) }); })()`);
    await page.waitFor(`document.querySelector('[data-out="dateBadge"]').textContent === 'Dec 21'`, 30000).catch((e) => { throw new Error(e.message + ' ' + diag); });
    await page.waitFor(`/S$/.test(document.querySelector('[data-out="subsolar"]').textContent)`, 15000);
    await t.ev(`(() => { const r = document.querySelector('#ea-day'); r.value = 120; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await page.waitFor(`${APP}.explorer.state.day === 120`, 3000);
    await page.waitFor(`!document.querySelector('#ea-season [aria-pressed="true"]')`, 15000);
    await t.press('s');
    assert.ok([79, 172, 265, 355].includes(await t.ev(`${APP}.explorer.state.day`)));
    assert.ok(await page.exists('#ea-tilt svg [data-chords] line.obs'));
  });
}
