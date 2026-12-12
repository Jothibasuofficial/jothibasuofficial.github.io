/**
 * E2E: MongoQuery Architect. Drives every feature in the README inventory.
 * Run: node tests/e2e/run.mjs mongo-architect --shots   (from experiments/)
 */
const stagesAttr = `document.querySelector('#ma-stage').dataset.stages`;
const stagesAre = (s) => `${stagesAttr} === ${JSON.stringify(s)} && !document.querySelector('.ma-node.is-leaving')`;
const text = (sel) => `(document.querySelector(${JSON.stringify(sel)}) || {}).textContent`;
const toastMatches = (re) => `[...document.querySelectorAll('.jb-toast')].some(t => ${re}.test(t.textContent))`;

export default async function ({ page, url, assert, shot, step }) {
  const blur = () => page.eval(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);

  await step('loads the default example: 4-stage IXSCAN plan, highlighted read-only query, line gutter', async () => {
    await page.eval(`localStorage.removeItem('jb.mongo-architect:preset')`);
    await page.goto(url('mongo-architect/index.html'), { waitFor: 'jb' });
    await page.waitFor(stagesAre('PROJECTION LIMIT FETCH IXSCAN'), 5000);
    assert.equal(await page.count('.ma-node'), 4);
    assert.equal(await page.count('.ma-link'), 3);
    assert.equal(await page.count('.ma-flow-label'), 3, 'flow labels on every link');
    assert.match(await page.eval(`document.querySelector('#ma-text').value`), /^db\.users\.find\(/);
    assert.equal(await page.eval(`document.querySelector('#ma-text').readOnly`), true);
    assert.equal(await page.count('.ma-gutter span'), 4);
    assert.ok(await page.count('.ma-hl .tk-key') >= 3, 'syntax highlighting');
    assert.match(await page.eval(text('#ma-status')), /find on users · filter email, status · limit 1/);
    assert.equal(await page.eval(`document.querySelector('[data-preset="ixscan_basic"]').getAttribute('aria-pressed')`), 'true');
    assert.equal(await page.count('script[src*="chart.js"], script[src*="tailwind"]'), 0);
    assert.match(await page.eval(`document.querySelector('script[src*="d3"]').src`), /d3\/7\.8\.5\//);
  });

  await step('golden rule check: steps, speed rating, index used, counters, charts, review', async () => {
    await page.waitFor(`${text('[data-m="stages"]')} === '4'`, 3000);
    assert.match(await page.eval(text('[data-m="scan"]')), /Ultra fast/);
    assert.equal((await page.eval(text('[data-m="index"]'))).trim(), 'email_1_status_1');
    assert.equal(await page.eval(text('[data-m="grade"]')), 'A');
    await page.waitFor(`${text('.ma-donut-pct')} === '100%'`, 3000);
    assert.equal(await page.count('.ma-bars .ma-bar path'), 2);
    assert.match(await page.eval(text('[data-m="review"]')), /Code architecture looks clean/);
    assert.ok(await page.eval(`document.querySelector('[data-m="sort"]').hidden`), 'no sort meter without a SORT stage');
    assert.ok(await page.count('.ma-log > div') >= 1, 'run history');
  });

  await step('hovering a stage shows a tooltip with its counts', async () => {
    await page.hover('.ma-node[data-stage="IXSCAN"] .ma-node-card');
    await page.waitFor(`document.querySelector('#ma-tip.show') && /Keys examined/.test(${text('#ma-tip')})`, 3000);
    assert.match(await page.eval(text('#ma-tip')), /email_1_status_1/);
  });

  await step('clicking a stage opens the friendly code review explanation', async () => {
    await page.click('.ma-node[data-stage="IXSCAN"] .ma-node-card');
    await page.waitFor(`/Index Scan \\(The Golden Standard\\)/.test(${text('#ma-detail')})`, 3000);
    const d = await page.eval(text('#ma-detail'));
    assert.match(d, /What this step does/); assert.match(d, /Is this step safe\?/); assert.match(d, /What should you do\?/); assert.match(d, /Via index/);
    assert.ok(await page.exists('.ma-node.is-selected[data-stage="IXSCAN"]'));
    await shot('selected');
  });

  await step('keyboard: G focuses the root, arrows walk the tree, Enter explains, Esc closes', async () => {
    await blur();
    await page.press('g');
    assert.equal(await page.eval(`document.activeElement.dataset.stage`), 'PROJECTION');
    await page.press('ArrowDown');
    assert.equal(await page.eval(`document.activeElement.dataset.stage`), 'LIMIT');
    await page.press('Enter');
    await page.waitFor(`/Output Pipeline Cap/.test(${text('#ma-detail')})`, 2000);
    await page.press('ArrowUp');
    assert.equal(await page.eval(`document.activeElement.dataset.stage`), 'PROJECTION');
    await page.press('Escape');
    await page.waitFor(`/Click any stage box/.test(${text('#ma-detail')})`, 2000);
  });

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
      await page.waitFor(stagesAre(stages), 4000);
      assert.equal(await page.eval(`document.querySelector('[data-preset="${id}"]').getAttribute('aria-pressed')`), 'true', id);
    }
    assert.match(await page.eval(text('#ma-detail')), /Click any stage box/);
  });

  await step('number keys load examples; the collection scan is flagged everywhere', async () => {
    await blur();
    await page.press('2');
    await page.waitFor(stagesAre('SORT COLLSCAN'), 4000);
    assert.match(await page.eval(text('[data-m="scan"]')), /Slow scan/);
    assert.equal((await page.eval(text('[data-m="index"]'))).trim(), 'none');
    assert.equal(await page.eval(text('[data-m="grade"]')), 'F');
    assert.equal(await page.eval(`document.querySelector('.ma-finding').dataset.level`), 'danger');
    assert.equal(await page.eval(`document.querySelector('[data-m="sort"]').hidden`), false, 'sort memory meter');
    assert.equal(await page.eval(`document.querySelector('.ma-donut-arc').dataset.tier`), 'bad');
    assert.ok(await page.exists('.ma-node[data-stage="COLLSCAN"][data-risk="danger"]'));
    await page.waitFor(`document.querySelectorAll('.ma-dot-flow').length > 0`, 3000);
    await page.waitFor(`${text('[data-m="docs"]')} === '1.2M'`, 3000);
    await shot('collscan');
  });

  await step('creating the recommended index morphs the plan, shows deltas and a toast', async () => {
    assert.match(await page.eval(text('.ma-advice.is-primary .ma-cmd')), /db\.users\.createIndex\(\{ age: 1, createdAt: -1 \}\)/);
    assert.equal(await page.count('.ma-esr'), 2);
    await page.click('.ma-advice.is-primary [data-create]');
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), 4000);
    await page.waitFor(toastMatches(/Created age_1_createdAt_-1/), 2000);
    assert.ok(await page.exists('.ma-ix.is-used .jb-badge.live'), 'new index marked in use');
    assert.equal(await page.eval(`document.querySelector('[data-m="docs-delta"]').hidden`), false);
    assert.match(await page.eval(`document.querySelector('[data-m="docs-delta"]').className`), /good/);
    assert.match(await page.eval(text('.ma-advice')), /Index already optimal/);
    assert.ok(/Index created/.test(await page.eval(text('.ma-log'))));
    await shot('after-index');
  });

  await step('dropping / re-creating an index re-plans; Reset restores the example', async () => {
    await page.click('.ma-ix.is-used .jb-switch');
    await page.waitFor(stagesAre('SORT COLLSCAN'), 4000);
    assert.ok(await page.exists('.ma-ix.is-off'));
    await page.click('.ma-ix.is-off .jb-switch');
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), 4000);
    await page.click('#ma-reset-ix');
    await page.waitFor(stagesAre('SORT COLLSCAN'), 4000);
    assert.equal(await page.count('.ma-ix'), 2, 'created index removed by reset');
    assert.equal(await page.eval(`document.querySelector('input[data-ix="_id_"]').disabled`), true, '_id_ cannot be dropped');
  });

  await step('shortcuts: I creates the recommended index, X resets indexes', async () => {
    await blur();
    await page.press('i');
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), 4000);
    await page.press('x');
    await page.waitFor(stagesAre('SORT COLLSCAN'), 4000);
  });

  await step('ESR lesson: compound index fixed by the advisor (grade C -> A)', async () => {
    await page.click('[data-preset="compound_index"]');
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), 4000);
    assert.equal(await page.eval(text('[data-m="grade"]')), 'C');
    assert.match(await page.eval(text('.ma-advice.is-primary .ma-cmd')), /category: 1, rating: -1, price: 1/);
    await page.click('.ma-advice.is-primary [data-create]');
    await page.waitFor(stagesAre('LIMIT FETCH IXSCAN'), 4000);
    await page.waitFor(`${text('[data-m="grade"]')} === 'A'`, 2000);
  });

  await step('zoom: buttons and +, -, 0 shortcuts', async () => {
    await page.sleep(500);
    const z = () => page.eval(`parseFloat(document.querySelector('#ma-stage').dataset.zoom)`);
    const fit = await z();
    await page.click('#ma-zoom-in'); await page.sleep(350);
    const zin = await z();
    assert.ok(zin > fit, `zoom in ${zin} > ${fit}`);
    await page.click('#ma-zoom-out'); await page.sleep(350);
    assert.ok((await z()) < zin);
    await blur();
    await page.press('='); await page.sleep(350);
    assert.ok((await z()) > fit);
    await page.press('0'); await page.sleep(600);
    assert.ok(Math.abs((await z()) - fit) < 0.01, 'fit restores the framing');
    await page.click('#ma-zoom-reset'); await page.sleep(500);
    await page.drag('#ma-svg', 80, 30); await page.sleep(100);
  });

  await step('legend hover highlights a stage family; click pins it', async () => {
    await page.hover('.ma-legend-item[data-family="IXSCAN"]');
    await page.waitFor(`document.querySelector('#ma-svg').classList.contains('ma-dim')`, 2000);
    assert.equal(await page.count('.ma-node.is-hl'), 1);
    await page.click('.ma-legend-item[data-family="IXSCAN"]');
    assert.equal(await page.eval(`document.querySelector('.ma-legend-item[data-family="IXSCAN"]').getAttribute('aria-pressed')`), 'true');
    await page.click('.ma-legend-item[data-family="IXSCAN"]');
    await page.hover('#ma-run');
    await page.waitFor(`!document.querySelector('#ma-svg').classList.contains('ma-dim')`, 2000);
  });

  await step('edit mode: live re-plan of a typed query, inline syntax errors, Esc leaves', async () => {
    await page.click('[data-preset="ixscan_basic"]');
    await page.waitFor(stagesAre('PROJECTION LIMIT FETCH IXSCAN'), 4000);
    await blur();
    await page.press('e');
    assert.equal(await page.eval(`document.querySelector('#ma-text').readOnly`), false);
    assert.equal(await page.eval(`document.activeElement.id`), 'ma-text');
    assert.match(await page.eval(text('#ma-mode')), /Editing/);
    await page.type('#ma-text', 'db.users.find({ status: "active" }).sort({ name: 1 }).limit(20)');
    await page.waitFor(stagesAre('SORT COLLSCAN'), 4000);
    assert.equal(await page.eval(`document.querySelector('.ma-custom').hidden`), false, 'custom-query marker');
    assert.equal(await page.eval(`document.querySelector('[data-preset="ixscan_basic"]').getAttribute('aria-pressed')`), 'false');
    await page.type('#ma-text', 'db.users.find({ status: )');
    await page.waitFor(`document.querySelector('#ma-status.is-error')`, 3000);
    assert.ok(await page.exists('mark.ma-err'));
    assert.ok(await page.exists('#ma-stage.is-stale'));
    assert.match(await page.eval(text('#ma-status')), /Line 1, col \d+/);
    await page.press('Escape');
    assert.equal(await page.eval(`document.querySelector('#ma-text').readOnly`), true);
  });

  await step('Analyze flow (button, R and mod+Enter) re-runs with a toast', async () => {
    await page.click('[data-preset="sort_agg"]');
    await page.waitFor(stagesAre('PROJECTION SORT FETCH IXSCAN'), 4000);
    await page.click('#ma-run');
    await page.waitFor(toastMatches(/Plan analyzed: 4 steps/), 2000);
    const before = await page.count('.ma-log > div');
    await blur();
    await page.press('r');
    await page.waitFor(`document.querySelectorAll('.ma-log > div').length > ${before}`, 2000);
    assert.match(await page.eval(text('.ma-log > div')), /Re-analyzed/);
  });

  await step('Explain JSON: button and C copy a MongoDB-shaped explain document', async () => {
    const e = await page.eval(`JB.pg.mongoArchitect.app.engine.explain()`);
    assert.equal(e.queryPlanner.winningPlan.stage, 'PROJECTION');
    assert.equal(e.executionStats.totalDocsExamined, 8400);
    await page.click('#ma-copy');
    await page.waitFor(toastMatches(/explain\(\) JSON copied|Copy blocked/), 2000);
    await blur();
    await page.press('c');
    await page.sleep(100);
  });

  await step('unindexed $lookup what-if: inner COLLSCAN branch, grade F, fix on the joined collection', async () => {
    await page.click('[data-preset="complex_lookup"]');
    await page.waitFor(stagesAre('LIMIT LOOKUP FETCH IXSCAN IXSCAN'), 4000);
    assert.ok(await page.exists('.ma-node.is-inner'));
    await page.eval(`JB.pg.mongoArchitect.app.setEditing(true)`);
    await page.type('#ma-text', await page.eval(`document.querySelector('#ma-text').value.replace('"_id"', '"legacyId"')`));
    await page.waitFor(stagesAre('LIMIT LOOKUP FETCH IXSCAN COLLSCAN'), 4000);
    assert.equal(await page.eval(text('[data-m="grade"]')), 'F');
    assert.match(await page.eval(text('[data-m="review"]')), /Unindexed \$lookup into users/);
    assert.match(await page.eval(text('.ma-ix-body')), /db\.users\.createIndex\(\{ legacyId: 1 \}\)/);
    await page.click('.ma-advice [data-create]');
    await page.waitFor(stagesAre('LIMIT LOOKUP FETCH IXSCAN IXSCAN'), 4000);
    await page.eval(`JB.pg.mongoArchitect.app.setEditing(false)`);
  });

  await step('covered query (key 6): zero documents examined', async () => {
    await blur();
    await page.press('6');
    await page.waitFor(stagesAre('PROJECTION_COVERED IXSCAN'), 4000);
    await page.waitFor(`${text('[data-m="docs"]')} === '0'`, 3000);
    assert.match(await page.eval(text('[data-m="review"]')), /Covered query/);
  });

  await step('theme switch recolours the plan and charts from tokens', async () => {
    await page.click('[data-preset="collscan_warn"]');
    await page.waitFor(stagesAre('SORT COLLSCAN'), 4000);
    const read = `(() => ({ card: getComputedStyle(document.querySelector('.ma-node[data-stage="COLLSCAN"] .ma-node-card')).stroke, fill: getComputedStyle(document.querySelector('.ma-node-card')).fill, arc: getComputedStyle(document.querySelector('.ma-donut-arc')).fill }))()`;
    const a = await page.eval(read);
    await page.eval(`JB.theme.toggle()`);
    await page.sleep(400);
    const b = await page.eval(read);
    assert.notEqual(a.card, b.card); assert.notEqual(a.fill, b.fill); assert.notEqual(a.arc, b.arc);
    await page.eval(`JB.theme.toggle()`);
  });

  await step('shortcuts sheet lists the playground keys', async () => {
    await blur();
    await page.press('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, 2000);
    const sheet = await page.eval(text('.jb-dialog'));
    ['Create the recommended index', 'Toggle edit mode', 'Copy explain() JSON', 'Fit the plan to view', 'Load example 1'].forEach((s) => assert.ok(sheet.includes(s), s));
    await page.press('Escape');
    await page.waitFor(`!document.querySelector('.jb-dialog')`, 2000);
  });

  await step('deep link ?preset= and remembered example', async () => {
    await page.goto(url('mongo-architect/index.html?preset=compound_index'), { waitFor: 'jb' });
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), 5000);
    await page.goto(url('mongo-architect/index.html'), { waitFor: 'jb' });
    await page.waitFor(stagesAre('SORT FETCH IXSCAN'), 5000);
  });

  await step('reduced motion: plan renders instantly without particles', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.goto(url('mongo-architect/index.html?preset=collscan_warn'), { waitFor: 'jb' });
    await page.waitFor(stagesAre('SORT COLLSCAN'), 3000);
    await page.sleep(300);
    assert.equal(await page.count('.ma-dot-flow'), 0);
    assert.equal(await page.count('.ma-node.is-entering'), 0);
    assert.equal(await page.eval(text('[data-m="docs"]')), '1.2M');
    await page.viewport({ width: 1440, height: 900 });
    await page.eval(`localStorage.removeItem('jb.mongo-architect:preset')`);
  });
}
