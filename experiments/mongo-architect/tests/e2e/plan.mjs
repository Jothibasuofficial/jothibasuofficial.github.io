import { stagesAre, text, T } from './kit.mjs';

export default async function (t) {
  const { page, url, assert, shot, step } = t;
  await step('loads the default example: 4-stage IXSCAN plan, highlighted read-only query, line gutter', async () => {
    await page.eval(`localStorage.removeItem('jb.mongo-architect:preset')`);
    await page.goto(url('mongo-architect/index.html'), { waitFor: 'jb' });
    await page.waitFor(stagesAre('PROJECTION LIMIT FETCH IXSCAN'), T);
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
    await page.waitFor(`${text('[data-m="stages"]')} === '4'`, T);
    assert.match(await page.eval(text('[data-m="scan"]')), /Ultra fast/);
    assert.equal((await page.eval(text('[data-m="index"]'))).trim(), 'email_1_status_1');
    assert.equal(await page.eval(text('[data-m="grade"]')), 'A');
    await page.waitFor(`${text('.ma-donut-pct')} === '100%'`, T);
    assert.equal(await page.count('.ma-bars .ma-bar path'), 2);
    assert.match(await page.eval(text('[data-m="review"]')), /Code architecture looks clean/);
    assert.ok(await page.eval(`document.querySelector('[data-m="sort"]').hidden`), 'no sort meter without a SORT stage');
    assert.ok(await page.count('.ma-log > div') >= 1, 'run history');
  });

  await step('hovering a stage shows a tooltip with its counts', async () => {
    await page.hover('.ma-node[data-stage="IXSCAN"] .ma-node-card');
    await page.waitFor(`document.querySelector('#ma-tip.show') && /Keys examined/.test(${text('#ma-tip')})`, T);
    assert.match(await page.eval(text('#ma-tip')), /email_1_status_1/);
  });

  await step('clicking a stage opens the friendly code review explanation', async () => {
    await page.click('.ma-node[data-stage="IXSCAN"] .ma-node-card');
    await page.waitFor(`/Index Scan \\(The Golden Standard\\)/.test(${text('#ma-detail')})`, T);
    const d = await page.eval(text('#ma-detail'));
    assert.match(d, /What this step does/); assert.match(d, /Is this step safe\?/); assert.match(d, /What should you do\?/); assert.match(d, /Via index/);
    assert.ok(await page.exists('.ma-node.is-selected[data-stage="IXSCAN"]'));
    await shot('selected');
  });

  await step('keyboard: G focuses the root, arrows walk the tree, Enter explains, Esc closes', async () => {
    await t.blur();
    await page.press('g');
    assert.equal(await page.eval(`document.activeElement.dataset.stage`), 'PROJECTION');
    await page.press('ArrowDown');
    assert.equal(await page.eval(`document.activeElement.dataset.stage`), 'LIMIT');
    await page.press('Enter');
    await page.waitFor(`/Output Pipeline Cap/.test(${text('#ma-detail')})`, T);
    await page.press('ArrowUp');
    assert.equal(await page.eval(`document.activeElement.dataset.stage`), 'PROJECTION');
    await page.press('Escape');
    await page.waitFor(`/Click any stage box/.test(${text('#ma-detail')})`, T);
  });
}
