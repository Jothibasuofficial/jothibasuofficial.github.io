import { S, T } from './kit.mjs';

export default async function (spec) {
  const { page, assert, shot, step } = spec;
  await step('Space pauses (time frozen, badge shown) and resumes', async () => {
    await spec.key(' ');
    await page.waitFor(`${S}.phase === 'paused'`, T);
    const t = await page.eval(`${S}.elapsed`);
    await page.sleep(400);
    assert.equal(await page.eval(`${S}.elapsed`), t);
    assert.equal(await page.eval(`document.querySelector('#chart-state').hidden`), false);
    assert.match(await page.text('#btn-run'), /Resume/);
    await page.click('#btn-run');
    await page.waitFor(`${S}.phase === 'running'`, T);
  });

  await step('losing shows OUTAGE: CRITICAL FAILURE with stats and records the run', async () => {
    await page.eval(`${S}.health = 1; ${S}.advance(5)`);
    await page.waitFor(`document.querySelector('#result').classList.contains('open')`, T);
    assert.equal((await page.text('#status-title')).trim(), 'OUTAGE: CRITICAL FAILURE');
    assert.match(await page.text('#status-body'), /System backbone collapsed at 00:00:\d\d/);
    assert.equal(await page.count('#status-stats > div'), 6);
    assert.equal(await page.eval(`JSON.parse(localStorage.getItem('jb.devops-tycoon:scores')).length`), 2);
    await shot('outage');
  });

  await step('"Reboot matrix" restarts the same scenario immediately', async () => {
    await page.click('#btn-reboot');
    await page.waitFor(`${S}.phase === 'running' && ${S}.elapsed < 3 && document.querySelector('#result').hidden`, T);
    assert.equal(await page.eval(`${S}.health`), 100);
    assert.equal(await page.eval(`${S}.target`), null);
  });

  await step('R restarts mid-run', async () => {
    await page.eval(`${S}.advance(3)`);
    await spec.key('r');
    await page.waitFor(`${S}.elapsed < 1`, T);
  });

  await step('winning shows VICTORY: SYSTEM STABLE, a new personal best and updates Best', async () => {
    await page.eval(`${S}.nodes.forEach(n => n.capacity = 1e6); ${S}.advance(125)`);
    await page.waitFor(`document.querySelector('#result').classList.contains('open')`, T);
    assert.equal((await page.text('#status-title')).trim(), 'VICTORY: SYSTEM STABLE');
    assert.match(await page.text('#status-rank'), /New personal best/);
    assert.equal((await page.text('#best-uptime-display')).trim(), '00:02:00');
    assert.match(await page.text('#btn-run'), /Play again/);
    await shot('victory');
  });
}
