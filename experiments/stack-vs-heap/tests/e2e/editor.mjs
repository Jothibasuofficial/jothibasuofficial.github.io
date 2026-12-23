import { stepText, lastToast } from './kit.mjs';

export default async function (t) {
  const { page, assert, step, shot } = t;
  await step('syntax errors are shown with the line, a toast and an error band', async () => {
    await page.type('#svh-editor textarea', 'let a = 1;\nlet b = ;');
    await page.click('#svh-run');
    await page.waitFor(`document.querySelector('#svh-headline').classList.contains('tone-error')`, 2000);
    assert.match(await page.text('#svh-headline'), /SyntaxError/);
    assert.ok(await page.exists('.svh-band.is-error'));
    assert.equal(await page.eval(`document.querySelector('.svh-gutter-in .err').textContent`), '2');
    assert.match(await page.eval(lastToast), /SyntaxError on line 2/);
    assert.equal((await page.eval(stepText)).trim(), 'Step 0 / 0');
  });

  await step('runtime errors keep the steps before the throw', async () => {
    await page.type('#svh-editor textarea', 'let a = null;\nlet b = a.x;');
    await page.click('#svh-run');
    await page.waitFor(`${lastToast}.includes('TypeError on line 2')`, 2000);
    await t.key('End');
    assert.match(await page.text('#svh-headline'), /TypeError/);
    assert.equal(await page.text('#svh-kind'), 'error');
  });

  await step('R restores the example code; E focuses the editor', async () => {
    await t.key('r');
    await page.waitFor(`document.querySelector('#svh-dirty').hidden`, 2000);
    assert.match(await page.eval(`document.querySelector('#svh-editor textarea').value`), /factorial/);
    await t.key('e');
    assert.equal(await page.eval(`document.activeElement.classList.contains('svh-ta')`), true);
  });

  await step('shortcuts sheet lists this playground\'s keys', async () => {
    await t.key('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, 2000);
    const sheet = await page.text('.jb-dialog');
    ['Visualize memory', 'Next step', 'Run garbage collector', 'Toggle auto GC', 'Tidy heap layout', 'Load example 1–9'].forEach((l) => assert.ok(sheet.includes(l), l));
    await page.press('Escape');
  });

  await step('pointers re-route on theme change and take their colour from tokens', async () => {
    await page.goto(t.at('?preset=sharing'), { waitFor: 'jb' });
    await t.key('End');
    await page.waitFor(`document.querySelectorAll('.svh-ptr:not(.is-leaving)').length === 3 && !document.querySelector('.svh-ptr.is-drawing')`, 6000);
    await page.sleep(400);
    const colour = `getComputedStyle(document.querySelector('.svh-ptr.k-stack .svh-ptr-line')).stroke`;
    const before = await page.eval(colour);
    await page.click('[data-theme-toggle]');
    await page.waitFor(`document.documentElement.classList.contains('dark') && ${colour} !== ${JSON.stringify(before)}`, 6000);
    await page.waitFor(`document.querySelectorAll('.svh-ptr:not(.is-leaving)').length === 3`, 3000);
    await shot('sharing-theme');
    await page.click('[data-theme-toggle]');
  });

  await step('reduced motion: everything still works instantly', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.goto(t.at('?preset=gc'), { waitFor: 'jb' });
    await t.key('End');
    assert.equal(await page.count('.svh-obj.is-garbage'), 1);
    await t.key('g');
    assert.equal(await page.count('.svh-obj'), 0);
    await page.viewport({ width: 1440, height: 900, reducedMotion: false });
  });
}
