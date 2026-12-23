import { APP, state, blur, logHas, toastHas } from './kit.mjs';

export default async function (t) {
  const { page, assert, step } = t;
  await step('temperature slider and -/= keys sharpen or flatten attention live', async () => {
    const H = `${APP}.model.meanEntropy()`;
    const h1 = await page.eval(H);
    await page.eval(`(() => { const r = document.querySelector('#as-temp'); r.value = '0.3'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.equal(await page.eval(state('temperature')), 0.3);
    assert.equal((await page.text('#as-temp-out')).trim(), '0.30');
    assert.ok(await page.eval(H) < h1, 'lower temperature must lower entropy');
    assert.match(await page.eval(`document.querySelector('#as-temp').style.getPropertyValue('--fill')`), /%$/);
    await page.eval(blur);
    await page.press('=');
    assert.equal(await page.eval(state('temperature')), 0.55);
    await page.press('-');
    await page.press('-');
    assert.equal(await page.eval(state('temperature')), 0.1);
    await page.waitFor(logHas('Temperature T = 0.10'), 2000);
  });

  await step('causal mask switch hides the future (hatched cells) and M toggles it', async () => {
    await page.click('#as-causal');
    assert.equal(await page.eval(state('causal')), true);
    assert.equal(await page.count('#as-heat .as-cell.is-masked'), 45);
    assert.ok(await page.eval(`${APP}.model.result.weights.every((row, i) => row.every((w, j) => j <= i || w === 0))`));
    assert.ok(await page.eval(logHas('Causal mask on')));
    await page.eval(blur);
    await page.press('m');
    assert.equal(await page.eval(state('causal')), false);
    assert.equal(await page.count('#as-heat .as-cell.is-masked'), 0);
  });

  await step('tokenizer segmented control (Words / Punct / Subword) and T to cycle', async () => {
    await page.click('[data-preset="subword"]');
    await page.waitFor(`!document.querySelector('.is-pending')`, 4000);
    assert.equal(await page.count('#as-tokens .as-token'), 5);
    await page.click('[data-tokenizer="subword"]');
    assert.equal(await page.eval(state('tokenizer')), 'subword');
    assert.ok(await page.eval(`[...document.querySelectorAll('#as-tokens .as-token')].some(c => c.textContent.includes('##believ'))`));
    assert.ok(await page.exists('#as-tokens .as-token.is-piece'));
    assert.match(await page.text('#as-tokenizer-hint'), /WordPiece/);
    assert.ok(await page.eval(`parseFloat(document.querySelector('#as-tokenizer .jb-seg-thumb').style.width) > 0`));
    await page.eval(blur);
    await page.press('t');
    assert.equal(await page.eval(state('tokenizer')), 'word');
    await page.press('t');
    assert.equal(await page.eval(state('tokenizer')), 'punct');
    assert.equal(await page.count('#as-tokens .as-token'), 7);
  });

  await step('copy CSV (button and C key) exports the matrix and toasts', async () => {
    await page.click('#as-copy');
    await page.waitFor(`(${APP}.lastCopy || '').startsWith('query \\\\ key,')`, 3000);
    assert.equal(await page.eval(`${APP}.lastCopy.split('\\n').length`), 8);
    await page.waitFor(`${toastHas('matrix as CSV')} || ${toastHas('Clipboard blocked')}`, 2000);
    await page.eval(`${APP}.lastCopy = null`);
    await page.eval(blur);
    await page.press('c');
    await page.waitFor(`!!${APP}.lastCopy`, 3000);
  });
}
