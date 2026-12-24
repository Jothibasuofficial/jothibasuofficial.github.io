import { T, S } from './kit.mjs';

export default async function (spec) {
  const { page, assert, shot, step } = spec;
  await step('leaderboard dialog lists runs, opens with H / button and closes with Esc / button', async () => {
    await spec.key('h');
    await page.waitFor(`document.querySelector('#leaderboard-modal').classList.contains('open')`, T);
    assert.ok(await page.count('#leaderboard-list li') >= 3);
    assert.match(await page.text('#leaderboard-list li'), /#1[\s\S]*00:02:00[\s\S]*Peak Surge[\s\S]*Stable/);
    await shot('leaderboard');
    await page.press('Escape');
    await page.waitFor(`document.querySelector('#leaderboard-modal').hidden`, T);
    await page.click('#btn-board');
    await page.waitFor(`document.querySelector('#leaderboard-modal').classList.contains('open')`, T);
    await page.click('#leaderboard-modal .dt-board-foot [data-close]');
    await page.waitFor(`document.querySelector('#leaderboard-modal').hidden`, T);
  });

  await step('"Change scenario" returns to the briefing; Flash Crowd schedules its spikes', async () => {
    await page.click('#btn-scenarios');
    await page.waitFor(`document.querySelector('#briefing').classList.contains('open') && ${S}.phase === 'briefing'`, T);
    await page.click('#scenario-seg [data-scenario="flash"]');
    await page.click('#btn-start');
    await page.eval(`${S}.nodes.forEach(n => n.capacity = 1e6); ${S}.advance(21)`);
    assert.equal(await page.eval(`${S}.spikes[0] && ${S}.spikes[0].label`), 'Product launch in Frankfurt');
  });

  await step('log clear button empties the log', async () => {
    await page.eval(`${S}.pause()`);
    await page.waitFor(`document.querySelector('#briefing').hidden`, T); // it fades out first
    await page.click('#log-clear');
    assert.equal(await page.count('#console-output .dt-line'), 1);
  });

  await step('shortcuts sheet lists the playground keys', async () => {
    await spec.key('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, T);
    const txt = await page.text('.jb-dialog[aria-label="Keyboard shortcuts"]');
    ['Start / pause / resume', 'Restart scenario', 'Target node 1–4', 'Global mode', 'Process Enterprise Batch', 'Predictive Load Balancer', 'Inject Traffic Spike', 'Acknowledge HQ command', 'SRE leaderboard'].forEach((l) => assert.ok(txt.includes(l), 'missing ' + l));
    await page.press('Escape');
    await page.waitFor(`!document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, T);
  });

  await step('reduced motion: readouts snap instead of tweening', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.eval(`${S}.budget = 4321`);
    await page.waitFor(`document.querySelector('#budget-display').textContent === '$4,321'`, 1000);
    await page.viewport({ width: 1440, height: 900 });
  });
}
