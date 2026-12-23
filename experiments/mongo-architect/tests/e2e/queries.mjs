import { stagesAre, text, T, toastMatches } from './kit.mjs';

export default async function (t) {
  const { page, assert, step } = t;
  await step('Analyze flow (button, R and mod+Enter) re-runs with a toast', async () => {
    await page.click('[data-preset="sort_agg"]');
    await page.waitFor(stagesAre('PROJECTION SORT FETCH IXSCAN'), T);
    await page.click('#ma-run');
    await page.waitFor(toastMatches(/Plan analyzed: 4 steps/), T);
    const before = await page.eval(`+document.querySelector('.ma-log').dataset.count`);
    await t.blur();
    await page.press('r');
    await page.waitFor(`+document.querySelector('.ma-log').dataset.count > ${before}`, T);
    assert.match(await page.eval(text('.ma-log > div')), /Re-analyzed/);
  });

  await step('Explain JSON: button and C copy a MongoDB-shaped explain document', async () => {
    const e = await page.eval(`JB.pg.mongoArchitect.app.engine.explain()`);
    assert.equal(e.queryPlanner.winningPlan.stage, 'PROJECTION');
    assert.equal(e.executionStats.totalDocsExamined, 8400);
    await page.click('#ma-copy');
    await page.waitFor(toastMatches(/explain\(\) JSON copied|Copy blocked/), T);
    await t.blur();
    await page.press('c');
    await page.sleep(100);
  });

  await step('unindexed $lookup what-if: inner COLLSCAN branch, grade F, fix on the joined collection', async () => {
    await page.click('[data-preset="complex_lookup"]');
    await page.waitFor(stagesAre('LIMIT LOOKUP FETCH IXSCAN IXSCAN'), T);
    assert.ok(await page.exists('.ma-node.is-inner'));
    await page.eval(`JB.pg.mongoArchitect.app.setEditing(true)`);
    await page.type('#ma-text', await page.eval(`document.querySelector('#ma-text').value.replace('"_id"', '"legacyId"')`));
    await page.waitFor(stagesAre('LIMIT LOOKUP FETCH COLLSCAN IXSCAN'), T);
    assert.equal(await page.eval(text('[data-m="grade"]')), 'F');
    assert.match(await page.eval(text('[data-m="review"]')), /Unindexed \$lookup into users/);
    assert.match(await page.eval(text('.ma-ix-body')), /db\.users\.createIndex\(\{ legacyId: 1 \}\)/);
    await page.click('.ma-advice [data-create]');
    await page.waitFor(stagesAre('LIMIT LOOKUP FETCH IXSCAN IXSCAN'), T);
    await page.eval(`JB.pg.mongoArchitect.app.setEditing(false)`);
  });

  await step('covered query (key 6): zero documents examined', async () => {
    await t.blur();
    await page.press('6');
    await page.waitFor(stagesAre('PROJECTION_COVERED IXSCAN'), T);
    await page.waitFor(`${text('[data-m="docs"]')} === '0'`, T);
    assert.match(await page.eval(text('[data-m="review"]')), /Covered query/);
  });
}
