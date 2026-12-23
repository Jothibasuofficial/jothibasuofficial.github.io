import { stagesAre, text, T, toastMatches } from './kit.mjs';

export default async function (t) {
  const { page, assert, shot, step } = t;
  await step('every example loads its plan (chips) and resets the explanation', async () => {
    const expected = {
      collscan_warn: 'SORT COLLSCAN',
      sort_agg: 'PROJECTION SORT FETCH IXSCAN',
      complex_lookup: 'LIMIT LOOKUP FETCH IXSCAN IXSCAN',
      compound_index: 'SORT FETCH IXSCAN',
      covered_query: 'PROJECTION_COVERED IXSCAN',
      ixscan_basic: 'PROJECTION LIMIT FETCH IXSCAN',
    };
    for (const [id, stages] of Object.entries(expected)) {
      await page.click(`[data-preset="${id}"]`);
      await page.waitFor(stagesAre(stages), T);
      assert.equal(await page.eval(`document.querySelector('[data-preset="${id}"]').getAttribute('aria-pressed')`), 'true', id);
    }
    assert.match(await page.eval(text('#ma-detail')), /Click any stage box/);
  });

  await step('number keys load examples; the collection scan is flagged everywhere', async () => {
    await t.blur();
    await page.press('2');
    await page.waitFor(stagesAre('SORT COLLSCAN'), T);
    assert.match(await page.eval(text('[data-m="scan"]')), /Slow scan/);
    assert.equal((await page.eval(text('[data-m="index"]'))).trim(), 'none');
    assert.equal(await page.eval(text('[data-m="grade"]')), 'F');
    assert.equal(await page.eval(`document.querySelector('.ma-finding').dataset.level`), 'danger');
    assert.equal(await page.eval(`document.querySelector('[data-m="sort"]').hidden`), false, 'sort memory meter');
    assert.equal(await page.eval(`document.querySelector('.ma-donut-arc').dataset.tier`), 'bad');
    assert.ok(await page.exists('.ma-node[data-stage="COLLSCAN"][data-risk="danger"]'));
    await page.waitFor(`document.querySelectorAll('.ma-dot-flow').length > 0`, T);
    await page.waitFor(`${text('[data-m="docs"]')} === '1.2M'`, T);
    await shot('collscan');
  });

  await step('creating the recommended index morphs the plan, shows deltas and a toast', async () => {
    assert.match(await page.eval(text('.ma-advice.is-primary .ma-cmd')), /db\.users\.createIndex\(\{ age: 1, createdAt: -1 \}\)/);
    assert.equal(await page.count('.ma-esr'), 2);
    await page.click('.ma-advice.is-primary [data-create]');
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), T);
    await page.waitFor(toastMatches(/Created age_1_createdAt_-1/), T);
    assert.ok(await page.exists('.ma-ix.is-used .jb-badge.live'), 'new index marked in use');
    assert.equal(await page.eval(`document.querySelector('[data-m="docs-delta"]').hidden`), false);
    assert.match(await page.eval(`document.querySelector('[data-m="docs-delta"]').className`), /good/);
    assert.match(await page.eval(text('.ma-advice')), /Index already optimal/);
    assert.ok(/Index created/.test(await page.eval(text('.ma-log'))));
    await shot('after-index');
  });

  await step('dropping / re-creating an index re-plans; Reset restores the example', async () => {
    await page.click('.ma-ix.is-used .jb-switch');
    await page.waitFor(stagesAre('SORT COLLSCAN'), T);
    assert.ok(await page.exists('.ma-ix.is-off'));
    await page.click('.ma-ix.is-off .jb-switch');
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), T);
    await page.click('#ma-reset-ix');
    await page.waitFor(stagesAre('SORT COLLSCAN'), T);
    assert.equal(await page.count('.ma-ix'), 2, 'created index removed by reset');
    assert.equal(await page.eval(`document.querySelector('input[data-ix="_id_"]').disabled`), true, '_id_ cannot be dropped');
  });

  await step('shortcuts: I creates the recommended index, X resets indexes', async () => {
    await t.blur();
    await page.press('i');
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), T);
    await page.press('x');
    await page.waitFor(stagesAre('SORT COLLSCAN'), T);
  });

  await step('ESR lesson: compound index fixed by the advisor (grade C -> A)', async () => {
    await page.click('[data-preset="compound_index"]');
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), T);
    assert.equal(await page.eval(text('[data-m="grade"]')), 'C');
    assert.match(await page.eval(text('.ma-advice.is-primary .ma-cmd')), /category: 1, rating: -1, price: 1/);
    await page.click('.ma-advice.is-primary [data-create]');
    await page.waitFor(stagesAre('LIMIT FETCH IXSCAN'), T);
    await page.waitFor(`${text('[data-m="grade"]')} === 'A'`, T);
  });
}
