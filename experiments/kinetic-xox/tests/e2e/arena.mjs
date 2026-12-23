import { APP, PAGE, clickCell, boardState } from './kit.mjs';

export default async function (t) {
  const { page, url, assert, shot, step } = t;
  await step('fresh load: the interaction gate covers the arena and audio waits for a gesture', async () => {
    await page.eval(`Object.keys(localStorage).filter(k => k.startsWith('jb.kinetic-xox')).forEach(k => localStorage.removeItem(k))`);
    await page.goto(url(PAGE), { waitFor: 'jb' });
    await page.waitFor(`${APP}`);
    assert.equal(await page.eval(`document.getElementById('kx-gate').classList.contains('is-hidden')`), false);
    assert.equal(await page.eval(`${APP}.synth.unlocked`), false, 'no AudioContext before a gesture');
    assert.equal((await page.text('#kx-audio')).trim(), 'Waiting');
    assert.equal(await page.count('#kx-track option'), 4);
    assert.equal(await page.count('script[src*="tailwind"], link[href*="shared.css"], script[src$="shared.js"]'), 0);
  });

  await step('entering the arena hides the gate and brings audio online', async () => {
    await page.click('#kx-enter');
    await page.waitFor(`document.getElementById('kx-gate').classList.contains('is-hidden')`, 3000);
    assert.equal(await page.eval(`${APP}.synth.unlocked`), true);
    assert.equal((await page.text('#kx-audio')).trim(), 'Online');
  });

  await step('hovering warps the spring grid and shows a ghost of the next mark', async () => {
    await clickCell(page, -1).catch(() => {});
    const p = await page.eval(`${APP}.board.cellClientPoint(0)`);
    await page.mouse('mouseMoved', p.x + 20, p.y + 10);
    await page.mouse('mouseMoved', p.x, p.y);
    await page.sleep(250);
    assert.equal(await page.eval(`${APP}.board.hover`), 0);
    assert.ok(await page.eval(`${APP}.board.grid.maxDisplacement() > 0.01`), 'lattice deformed under the cursor');
    assert.equal(await page.eval(`${APP}.board.canvas.style.cursor`), 'pointer');
  });

  await step('a full two-player game via real canvas clicks: X wins the top row', async () => {
    for (const i of [0, 3, 1, 4, 2]) await clickCell(page, i);
    assert.equal(await boardState(page), 'XXXOO....');
    assert.equal(await page.eval(`${APP}.game.winner`), 'X');
    assert.deepEqual(await page.eval(`[...${APP}.game.line]`), [0, 1, 2]);
    assert.match(await page.text('#kx-status [data-text]'), /Player X wins/);
    assert.equal(await page.eval(`document.getElementById('kx-status').dataset.state`), 'win');
    assert.equal((await page.text('[data-score="X"]')).trim(), '1');
    await page.waitFor(`[...document.querySelectorAll('.jb-toast')].some(t => /X takes the round/.test(t.textContent))`, 2000);
    assert.ok(await page.eval(`${APP}.board.burst.alive > 0`), 'confetti burst');
    await page.sleep(500);
  });
  await shot('win');

  await step('clicking the board after a result starts a new round (without placing a mark)', async () => {
    await clickCell(page, 4);
    assert.equal(await boardState(page), '.........');
    assert.equal(await page.eval(`${APP}.game.winner`), null);
    assert.equal((await page.text('#kx-round')).trim(), '2');
  });
}
