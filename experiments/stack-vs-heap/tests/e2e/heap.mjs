import { lastToast, idx } from './kit.mjs';

export default async function (t) {
  const { page, assert, step, shot } = t;
  await step('preset select loads an example, allocates heap objects and draws pointers', async () => {
    await page.eval(`(() => { const s = document.querySelector('#svh-preset'); s.value = 'references'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await page.waitFor(`document.querySelector('#svh-lesson-title').textContent === 'Array references'`, 2000);
    assert.match(await page.eval('location.search'), /preset=references/);
    await t.key('End');
    await page.waitFor(`document.querySelectorAll('.svh-obj').length === 1 && document.querySelectorAll('.svh-ptr').length === 2`, 3000);
    assert.equal(await page.text('.svh-obj .svh-obj-label'), 'Array(4)');
    assert.equal(await page.count('.svh-obj .svh-fields li'), 4);
    assert.match(await page.text('#svh-events'), /mutated in place/);
    await page.waitFor(`document.querySelector('#svh-stat-heap').textContent === '48 B'`, 2000);
    const d = await page.eval(`document.querySelector('.svh-ptr-line').getAttribute('d')`);
    assert.match(d, /^M[\d.]+ [\d.]+ C/);
    await shot('references');
  });

  await step('hovering a heap block shows the popover and highlights its pointers; clicking selects it', async () => {
    await page.hover('.svh-obj[data-id="1"] .svh-obj-head');
    await page.waitFor(`document.querySelector('#svh-pop').classList.contains('is-open')`, 2000);
    assert.match(await page.text('#svh-pop'), /Referenced by\s*x\s*y/);
    assert.equal(await page.count('.svh-ptr.is-hl'), 2);
    await page.hover('#svh-headline');
    await page.click('.svh-obj[data-id="1"] .svh-obj-label');
    await page.waitFor(`!document.querySelector('#svh-object-panel').hidden`, 2000);
    assert.ok(await page.exists('.svh-obj.is-selected'));
    assert.match(await page.text('#svh-object'), /0x60000000/);
    await t.key('Escape');
    await page.waitFor(`document.querySelector('#svh-object-panel').hidden`, 2000);
    await page.click('.svh-obj[data-id="1"] .svh-obj-label');
    await page.click('#svh-object-close');
    assert.equal(await page.eval(`document.querySelector('#svh-object-panel').hidden`), true);
  });

  await step('hovering a reference slot highlights the object it points to', async () => {
    await page.hover('.svh-slot[data-name="y"]');
    assert.ok(await page.exists('.svh-obj.is-hl[data-id="1"]'));
    assert.ok(await page.exists('.svh-slot.is-hl[data-name="x"]'), 'every slot with the same address lights up');
    await page.hover('#svh-headline');
  });

  await step('blocks can be dragged (pointer) and nudged (Shift+Arrow); L tidies the layout', async () => {
    const pos = `document.querySelector('.svh-obj[data-id="1"]').style.transform`;
    const before = await page.eval(pos);
    await page.drag('.svh-obj[data-id="1"] .svh-obj-head', 90, 70);
    await page.sleep(150);
    const after = await page.eval(pos);
    assert.notEqual(after, before);
    await page.waitFor(`${lastToast}.includes('Pinned #1')`, 2000);
    await page.eval(`document.querySelector('.svh-obj[data-id="1"]').focus()`);
    await page.press('ArrowRight', { shift: true });
    assert.notEqual(await page.eval(pos), after);
    assert.equal(await page.eval(idx), 3, 'Shift+Arrow moves the block, not the timeline');
    await t.key('l');
    await page.waitFor(`${lastToast}.includes('Layout tidied')`, 2000);
    assert.equal(await page.eval(pos), before);
  });
}
