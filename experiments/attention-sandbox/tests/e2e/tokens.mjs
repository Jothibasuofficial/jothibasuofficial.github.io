import { toastHas, state, blur, logHas, APP } from './kit.mjs';

export default async function (t) {
  const { page, assert, shot, step } = t;
  await step('preset chips load a sentence, mark the chip active and toast the tip', async () => {
    await page.click('[data-preset="cat"]');
    await page.waitFor(`document.querySelector('#as-input').value === 'The cat sat on the mat because it was tired'`, 2000);
    await page.waitFor(`document.querySelectorAll('#as-tokens .as-token').length === 10`, 2000);
    assert.equal(await page.eval(`document.querySelector('[data-preset="cat"]').getAttribute('aria-pressed')`), 'true');
    await page.waitFor(toastHas('Pronoun'), 2000);
    await page.waitFor(`!document.querySelector('.is-pending')`, 4000);
  });

  await step('head picker: click, analogy swaps, log re-indexes, number keys 1–5 switch heads', async () => {
    await page.click('[data-head="semantic"]');
    assert.equal(await page.eval(state('head')), 'semantic');
    assert.equal(await page.eval(`document.querySelector('[data-head="semantic"]').getAttribute('aria-checked')`), 'true');
    assert.equal(await page.eval(`document.querySelector('#as-analogy-title').textContent.trim()`), 'Concept matching analogy');
    assert.match(await page.text('#as-how'), /2\.4/);
    assert.equal((await page.text('#as-heat-head')).trim(), 'Conceptual logic');
    assert.ok(await page.eval(logHas('Lens view re-indexed: [SEMANTIC]')));
    await page.eval(blur);
    for (const [k, id] of [['4', 'random'], ['5', 'mean'], ['3', 'positional'], ['1', 'syntactic'], ['2', 'semantic']]) {
      await page.press(k);
      assert.equal(await page.eval(state('head')), id, 'key ' + k);
    }
    await page.waitFor(toastHas('Head 2'), 2000);
  });

  await step('hovering a token highlights its arcs, matrix row/column, chips and inspector ("it" → "cat")', async () => {
    await page.hover('#as-tokens .as-token[data-i="7"]');
    await page.waitFor(`${APP}.current() === 7`, 2000);
    assert.equal(await page.count('.as-arcs path.is-out'), 10);
    assert.equal(await page.count('.as-arcs path.is-in'), 9);
    assert.equal(await page.count('#as-heat .as-cell.in-row'), 10);
    assert.equal(await page.count('#as-heat .as-cell.in-col'), 10);
    assert.ok(await page.exists('.as-flow-svg.has-focus .as-node.is-focus[data-i="7"]'));
    assert.equal(await page.count('#as-inspector .as-top li'), 5);
    assert.equal(await page.eval(`document.querySelector('#as-inspector .as-top li .as-top-t').firstChild.textContent`), 'cat');
    assert.match(await page.text('#as-inspector [data-sum]'), /Σ = 1\.000/);
    assert.notEqual(await page.eval(`document.querySelector('.as-token[data-i="1"]').style.getPropertyValue('--w')`), '');
    await shot('focus');
    await page.mouse('mouseMoved', 5, 5);
    await page.waitFor(`${APP}.current() === -1`, 2000);
  });
}
