import { S, T, APP } from './kit.mjs';

export default async function (spec) {
  const { page, url, assert, shot, step } = spec;
  await step('briefing: nodes, commands, boot log and scenario picker render from data', async () => {
    await page.eval(`localStorage.removeItem('jb.devops-tycoon:scores'); localStorage.removeItem('jb.devops-tycoon:scenario'); localStorage.setItem('devops-tycoon-scores', JSON.stringify([{ uptime: 42, date: '1/1/2025' }]))`);
    await page.goto(url('devops-tycoon/index.html'), { waitFor: 'jb' });
    await page.waitFor(`document.querySelector('#briefing').classList.contains('open')`, T);
    assert.equal(await page.count('#nodes .dt-node'), 4);
    assert.equal(await page.count('#commands .dt-cmd'), 7);
    assert.equal(await page.count('#scenario-seg [data-scenario]'), 3);
    assert.match(await page.text('#briefing'), /SRE Command Briefing[\s\S]*Survive 120 seconds of peak traffic/);
    const boot = await page.eval(`[...document.querySelectorAll('#console-output .dt-line span')].map(s => s.textContent)`);
    assert.deepEqual(boot, ['[SYSTEM] Initializing kernel...', '[SYSTEM] Booting regional matrices...', '[SYSTEM] Establishing subsea fiber links...', 'Welcome, SRE. System is online.']);
    assert.equal(await page.eval(`${S}.phase`), 'briefing');
    assert.equal(await page.eval(`document.querySelector('#btn-restart').disabled`), true);
  });

  await step('legacy leaderboard scores migrate into "Best"', async () => {
    assert.equal((await page.text('#best-uptime-display')).trim(), '00:00:42');
    assert.equal(await page.eval(`localStorage.getItem('devops-tycoon-scores')`), null);
  });

  await step('scenario segmented control switches scenario, blurb, goal copy and persists', async () => {
    await page.click('#scenario-seg [data-scenario="sandbox"]');
    assert.equal(await page.eval(`${S}.scenario.id`), 'sandbox');
    assert.match(await page.text('#brief-goal'), /No clock/);
    assert.equal(await page.eval(`localStorage.getItem('jb.devops-tycoon:scenario')`), 'sandbox');
    assert.ok(await page.eval(`parseFloat(document.querySelector('#scenario-seg .jb-seg-thumb').style.width) > 0`));
    await page.click('#scenario-seg [data-scenario="surge"]');
    assert.equal(await page.eval(`${S}.scenario.id`), 'surge');
    assert.equal(await page.eval(`${S}.budget`), 1000);
  });

  await step('commands before start are refused with a toast (the briefing covers the deck, keys still work)', async () => {
    await spec.key('l');
    await page.waitFor(`[...document.querySelectorAll('.jb-toast')].some(t => /Start the simulation first/.test(t.textContent))`, T);
  });

  await step('"Initialize command center" starts the sim, hides the briefing and runs the clock', async () => {
    await page.click('#btn-start');
    await page.waitFor(`${S}.phase === 'running' && document.querySelector('#briefing').hidden`, T);
    await page.eval(`${S}.advance(1)`);
    await page.waitFor(`document.querySelector('#uptime-display').textContent === '00:00:01'`, T);
    assert.equal(await page.eval(`document.querySelector('#main').dataset.phase`), 'running');
    assert.match(await page.text('#btn-run'), /Pause/);
    assert.ok(await page.eval(`${S}.history.traffic.length > 1`));
    await shot('running');
  });

  await step('chart canvas draws with token colours and re-reads them on theme change', async () => {
    const painted = await page.eval(`(() => { const c = document.querySelector('#traffic-chart'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; })()`);
    assert.ok(painted > 500, 'chart has pixels: ' + painted);
    const before = await page.eval(`${APP}.chart.colors.traffic`);
    await page.eval(`JB.theme.toggle()`);
    await page.settle();
    const after = await page.eval(`${APP}.chart.colors.traffic`);
    assert.notEqual(before, after);
    assert.equal(await page.eval(`document.querySelector('#traffic-chart').dataset.theme`), await page.eval(`JB.theme.get()`));
    await page.eval(`JB.theme.toggle()`);
    await page.settle();
  });
}
