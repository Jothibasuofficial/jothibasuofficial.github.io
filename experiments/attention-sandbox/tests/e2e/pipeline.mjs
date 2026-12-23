import { logHas, toastHas } from './kit.mjs';

export default async function (t) {
  const { page, assert, step } = t;
  await step('boots with the default sentence and plays the staged pipeline (tokens → map → arcs → matrix)', async () => {
    await t.fresh();
    assert.equal(await page.eval(`document.querySelector('#as-input').value`), 'The heavy keys opened the dark lock');
    assert.equal(await page.count('#as-tokens .as-token'), 7);
    assert.equal(await page.count('.as-arcs path'), 49);
    assert.equal(await page.count('#as-heat .as-cell'), 49);
    assert.ok(await page.eval(logHas('Streaming sentence vectors')));
    assert.ok(await page.eval(logHas('Matrix stabilised')));
    assert.equal((await page.text('#as-status')).trim(), 'Attention kernel live');
    assert.equal(await page.eval(`document.querySelector('#as-analogy-title').textContent.trim()`), 'Grammar rules analogy');
    assert.match(await page.text('#as-intro'), /cocktail party/);
    assert.equal(await page.eval(`getComputedStyle(document.querySelector('.as-cell')).getPropertyValue('--w').trim() !== ''`), true);
  });

  await step('tokens pop in live while typing; counters update', async () => {
    await page.type('#as-input', 'The cat sat');
    await page.waitFor(`document.querySelectorAll('#as-tokens .as-token').length === 3`, 2000);
    await page.type(null, ' down quietly');
    await page.waitFor(`document.querySelectorAll('#as-tokens .as-token').length === 5`, 2000);
    assert.equal((await page.text('#as-chars')).trim(), '24/160');
    assert.equal((await page.text('#as-count')).trim(), '5 tokens');
    assert.equal(await page.count('.as-arcs path'), 25);
  });

  await step('Enter runs the pipeline: progress, log lines and a success toast', async () => {
    await page.press('Enter');
    await page.waitFor(`document.querySelector('#as-status').textContent.includes('Computing')`, 1500);
    await page.waitFor(toastHas('Attention computed for 5 tokens'), 4000);
    await page.waitFor(`document.querySelector('#as-progress').getAttribute('aria-valuenow') === '100'`, 3000);
    assert.ok(await page.eval(logHas('Tokenizer (Words) produced 5 tokens')));
  });

  await step('empty input: Run shakes the field, warns in the log and shows an error toast', async () => {
    await page.type('#as-input', '');
    await page.eval(`document.querySelector('#as-input').dispatchEvent(new Event('input'))`);
    await page.click('#as-run');
    await page.waitFor(toastHas('Type a sentence first'), 2000);
    assert.ok(await page.eval(logHas('Nothing to tokenize')));
    assert.ok(await page.exists('#as-tokens .as-tokens-empty'));
    assert.equal(await page.count('.as-arcs path'), 0);
  });
}
