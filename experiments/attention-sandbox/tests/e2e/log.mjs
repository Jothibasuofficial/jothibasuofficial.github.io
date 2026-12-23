import { APP, blur } from './kit.mjs';

export default async function (t) {
  const { page, assert, shot, step } = t;
  await step('log: lines are tagged, capped at 40, and the clear button empties it', async () => {
    assert.ok(await page.exists('#as-log .tag'));
    await page.eval(`for (let i = 0; i < 60; i++) ${APP}.log.add('INFO', 'spam ' + i)`);
    assert.equal(await page.count('#as-log > div'), 40);
    await page.click('#as-log-clear');
    assert.equal(await page.count('#as-log > div'), 0);
  });

  await step('shortcuts sheet lists the playground keys', async () => {
    await page.eval(blur);
    await page.press('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, 2000);
    const labels = await page.eval(`[...document.querySelectorAll('.jb-keys div span:first-child')].map(s => s.textContent)`);
    ['Run the pipeline', 'Toggle causal mask', 'Cycle tokenizer', 'Copy matrix as CSV', 'Head: All heads', 'Inspect next token'].forEach((l) => assert.ok(labels.includes(l), l));
    await shot('shortcuts');
    await page.press('Escape');
    await page.waitFor(`!document.querySelector('.jb-dialog')`, 2000);
  });

  await step('reduced motion: renders fully with drift paused and no errors', async () => {
    await page.viewport({ width: 1280, height: 800, reducedMotion: true });
    await t.fresh();
    assert.equal(await page.eval(`matchMedia('(prefers-reduced-motion: reduce)').matches`), true);
    assert.equal(await page.count('#as-tokens .as-token'), 7);
    const p1 = await page.eval(`${APP}.views.map.nodes.map(n => n.px).join()`);
    await page.sleep(300);
    assert.equal(await page.eval(`${APP}.views.map.nodes.map(n => n.px).join()`), p1, 'nodes must not drift');
    assert.deepEqual(page.errors, []);
    await page.viewport({ width: 1440, height: 900 });
    await t.fresh();
  });
}
