import { app, logs } from './kit.mjs';

export default async function (t) {
  const { page, assert, shot, step } = t;
  await step('heap: arrays are drawn as objects; reference chips link to them', async () => {
    await page.press('3');
    await page.press('m');
    await page.waitFor(`${app}.session.total > 0`, 3000);
    await page.press('End');
    await page.waitFor(`/Sword/.test((document.querySelector('.jsv-obj[data-kind="array"]:not([data-leaving])') || {}).textContent)`, 2000);
    assert.match(await page.text('.jsv-obj[data-kind="array"]:not([data-leaving])'), /Elixir/);
    await page.hover('.jsv-scope:not([data-leaving]) .jsv-var:not([data-leaving]) .jsv-ref');
    await page.waitFor(`document.querySelector('.jsv-obj.is-linked')`, 2000);
    await page.click('.jsv-scope:not([data-leaving]) .jsv-var:not([data-leaving]) .jsv-ref');
  });

  await step('closures example: var shares one binding, let gets one per iteration', async () => {
    await page.press('7');
    await page.press('m');
    await page.waitFor(`${app}.session.total > 0`, 3000);
    await page.press('End');
    await page.waitFor(`${logs}.length === 6`, 2000);
    assert.deepEqual(await page.eval(logs), ['var i = 3', 'var i = 3', 'var i = 3', 'let j = 0', 'let j = 1', 'let j = 2']);
  });

  await step('language: Tamil labels, narration and example names; back to English', async () => {
    await page.click('#lang [data-value="ta"]');
    await page.waitFor(`document.querySelector('#stack-h').textContent === 'அழைப்பு அடுக்கு'`, 2000);
    assert.match(await page.text('#action-desc'), /நிரல் முடிந்தது/);
    assert.match(await page.text('#preset option[value="loops"]'), /மடக்கு/);
    assert.equal(await page.eval(`document.querySelector('#main').getAttribute('lang')`), 'ta');
    await shot('tamil');
    await page.eval('document.activeElement.blur()');
    await page.press('l');
    await page.waitFor(`document.querySelector('#stack-h').textContent === 'Call stack'`, 2000);
  });
}
