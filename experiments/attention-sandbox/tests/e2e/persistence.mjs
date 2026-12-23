import { blur, APP, logHas, state, toastHas } from './kit.mjs';

export default async function (t) {
  const { page, url, assert, step } = t;
  await step('Next preset button and P key cycle presets', async () => {
    await page.click('#as-next-preset');
    await page.waitFor(`document.querySelector('#as-input').value === 'The heavy keys opened the dark lock'`, 2000);
    await page.waitFor(`!document.querySelector('.is-pending')`, 4000);
    await page.eval(blur);
    await page.press('p');
    await page.waitFor(`document.querySelector('#as-input').value.startsWith('The cat sat')`, 2000);
    await page.waitFor(`!document.querySelector('.is-pending')`, 4000);
  });

  await step('speed slider persists; "/" focuses the input; R re-runs', async () => {
    await page.eval(`(() => { const r = document.querySelector('#as-speed'); r.value = '2'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.equal((await page.text('#as-speed-out')).trim(), '2.0×');
    assert.equal(await page.eval(`localStorage.getItem('jb.attention-sandbox:speed')`), '2');
    await page.eval(blur);
    await page.press('/');
    assert.equal(await page.eval(`document.activeElement.id`), 'as-input');
    await page.press('Escape');
    assert.notEqual(await page.eval(`document.activeElement.id`), 'as-input');
    await page.eval(`${APP}.log.clear()`);
    await page.press('r');
    await page.waitFor(logHas('Streaming sentence vectors'), 2000);
    await page.waitFor(logHas('Matrix stabilised'), 3000);
  });

  await step('settings persist across reload; Reset (button and 0 key) restores defaults', async () => {
    await page.eval(blur);
    await page.press('4');
    await page.goto(url('attention-sandbox/index.html'), { waitFor: 'jb' });
    await page.waitFor(`!document.querySelector('.is-pending')`, 5000);
    assert.equal(await page.eval(state('head')), 'random');
    assert.equal(await page.eval(state('tokenizer')), 'punct');
    assert.equal((await page.text('#as-speed-out')).trim(), '2.0×');
    await page.click('#as-reset');
    assert.equal(await page.eval(`JSON.stringify(${APP}.model.state)`), JSON.stringify({ text: 'The heavy keys opened the dark lock', tokenizer: 'word', head: 'syntactic', temperature: 1, causal: false }));
    assert.equal((await page.text('#as-speed-out')).trim(), '1.0×');
    await page.waitFor(toastHas('Reset to defaults'), 2000);
    await page.eval(blur);
    await page.press('2');
    await page.press('0');
    assert.equal(await page.eval(state('head')), 'syntactic');
  });
}
