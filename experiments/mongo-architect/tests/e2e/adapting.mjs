import { stagesAre, T, text } from './kit.mjs';

export default async function (t) {
  const { page, url, assert, step } = t;
  await step('theme switch recolours the plan and charts from tokens', async () => {
    await page.click('[data-preset="collscan_warn"]');
    await page.waitFor(stagesAre('SORT COLLSCAN'), T);
    const read = `(() => ({ card: getComputedStyle(document.querySelector('.ma-node[data-stage="COLLSCAN"]')).getPropertyValue('--c').trim(), fill: getComputedStyle(document.querySelector('.ma-node-card')).fill, arc: getComputedStyle(document.querySelector('.ma-donut-arc')).fill }))()`;
    await page.eval(`(() => { const s = document.createElement('style'); s.id = 'no-tx'; s.textContent = '*{transition:none!important}'; document.head.appendChild(s); })()`);
    await page.sleep(300);
    const a = await page.eval(read);
    await page.eval(`JB.theme.toggle()`);
    await page.settle();
    await page.waitFor(`getComputedStyle(document.querySelector('.ma-node-card')).fill !== ${JSON.stringify(a.fill)}`, T);
    await page.sleep(1500); // let the 0.15-0.3s colour transitions settle even at a few fps
    const b = await page.eval(read);
    assert.notEqual(a.card, b.card); assert.notEqual(a.fill, b.fill); assert.notEqual(a.arc, b.arc);
    await page.eval(`JB.theme.toggle(); document.getElementById('no-tx').remove()`);
    await page.settle();
  });

  await step('shortcuts sheet lists the playground keys', async () => {
    await t.blur();
    await page.press('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, T);
    const sheet = await page.eval(text('.jb-dialog'));
    ['Create the recommended index', 'Toggle edit mode', 'Copy explain() JSON', 'Fit the plan to view', 'Load example 1'].forEach((s) => assert.ok(sheet.includes(s), s));
    await page.press('Escape');
    await page.waitFor(`!document.querySelector('.jb-dialog')`, T);
  });

  await step('deep link ?preset= and remembered example', async () => {
    await page.goto(url('mongo-architect/index.html?preset=compound_index'), { waitFor: 'jb' });
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), T);
    await page.goto(url('mongo-architect/index.html'), { waitFor: 'jb' });
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), T);
  });

  await step('reduced motion: plan renders instantly without particles', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.goto(url('mongo-architect/index.html?preset=collscan_warn'), { waitFor: 'jb' });
    await page.waitFor(stagesAre('SORT COLLSCAN'), T);
    await page.sleep(300);
    assert.equal(await page.count('.ma-dot-flow'), 0);
    assert.equal(await page.count('.ma-node.is-entering'), 0);
    assert.equal(await page.eval(text('[data-m="docs"]')), '1.2M');
    await page.viewport({ width: 1440, height: 900 });
    await page.eval(`localStorage.removeItem('jb.mongo-architect:preset')`);
  });
}
