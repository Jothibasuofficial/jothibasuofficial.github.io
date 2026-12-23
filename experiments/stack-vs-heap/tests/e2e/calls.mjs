import { APP, lastToast } from './kit.mjs';

export default async function (t) {
  const { page, assert, step, shot } = t;
  await step('call frames are pushed and popped (function example)', async () => {
    await page.goto(t.at('?preset=frames'), { waitFor: 'jb' });
    await t.key('ArrowRight');
    await page.waitFor(`document.querySelectorAll('.svh-frame').length === 2`, 2000);
    assert.ok(await page.exists('.svh-frame.is-top'));
    assert.match(await page.text('#svh-headline'), /Call `?makePoint\(x, y\)/);
    await t.key('ArrowRight'); await t.key('ArrowRight'); await t.key('ArrowRight');
    assert.ok(await page.exists('.svh-frame.is-top .svh-ret:not([hidden])'), 'return value chip');
    await t.key('ArrowRight');
    await page.waitFor(`document.querySelectorAll('.svh-frame').length === 1`, 2000);
    assert.match(await page.text('#svh-events'), /popped/);
    await shot('frames');
  });

  await step('recursion deep link stacks one frame per call', async () => {
    await page.goto(t.at('?preset=recursion'), { waitFor: 'jb' });
    await page.eval(`${APP}.timeline.go(4)`);
    await page.waitFor(`document.querySelectorAll('.svh-frame:not(.is-leaving)').length === 5`, 2000);
  });

  await step('editing marks the code as edited; mod+Enter re-visualizes; console output is captured', async () => {
    await page.type('#svh-editor textarea', 'let list = [1, 2];\nlet copy = list;\nconsole.log("len", list.length);\nlet n = 1;');
    assert.equal(await page.eval(`document.querySelector('#svh-dirty').hidden`), false);
    assert.equal(await page.eval(`document.querySelector('#svh-reset').hidden`), false);
    assert.ok(await page.exists('#svh-run.svh-attn'));
    await page.press('Enter', { meta: true });
    await page.waitFor(`${APP}.timeline.size === 5`, 3000);
    assert.match(await page.eval(lastToast), /Traced 5 steps/);
    await t.key('End');
    assert.match(await page.text('#svh-console'), /len 2/);
    assert.equal(await page.text('#svh-console-count'), '1');
    await page.waitFor(`(localStorage.getItem('jb.stack-vs-heap:code') || '').includes('console.log')`, 2000);
  });

  await step('editor: Tab indents, Enter keeps indentation, Esc then Tab leaves the editor', async () => {
    await page.type('#svh-editor textarea', 'if (true) {');
    await page.press('Enter');
    assert.match(await page.eval(`document.querySelector('#svh-editor textarea').value`), /\{\n  $/);
    await page.press('Tab');
    assert.match(await page.eval(`document.querySelector('#svh-editor textarea').value`), /\{\n    $/);
    await page.press('Escape');
    await page.press('Tab');
    assert.notEqual(await page.eval(`document.activeElement.tagName`), 'TEXTAREA');
  });
}
