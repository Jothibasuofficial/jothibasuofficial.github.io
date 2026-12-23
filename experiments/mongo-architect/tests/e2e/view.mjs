import { T, stagesAre, text } from './kit.mjs';

export default async function (t) {
  const { page, assert, step } = t;
  await step('zoom: buttons and +, -, 0 shortcuts', async () => {
    const zx = `parseFloat(document.querySelector('#ma-stage').dataset.zoom)`;
    await page.sleep(800);
    const fit = await page.eval(zx);
    await page.click('#ma-zoom-in');
    await page.waitFor(`${zx} > ${fit} * 1.2`, T);
    await page.click('#ma-zoom-out');
    await page.waitFor(`Math.abs(${zx} - ${fit}) < 0.01`, T);
    await t.blur();
    await page.press('=');
    await page.waitFor(`${zx} > ${fit} * 1.2`, T);
    await page.press('0');
    await page.waitFor(`Math.abs(${zx} - ${fit}) < 0.01`, T);
    await page.click('#ma-zoom-in');
    await page.click('#ma-zoom-reset');
    await page.waitFor(`Math.abs(${zx} - ${fit}) < 0.01`, T);
    await page.drag('#ma-svg', 80, 30); await page.sleep(100);
  });

  await step('legend hover highlights a stage family; click pins it', async () => {
    await page.hover('.ma-legend-item[data-family="IXSCAN"]');
    await page.waitFor(`document.querySelector('#ma-svg').classList.contains('ma-dim')`, T);
    assert.equal(await page.count('.ma-node.is-hl'), 1);
    await page.click('.ma-legend-item[data-family="IXSCAN"]');
    assert.equal(await page.eval(`document.querySelector('.ma-legend-item[data-family="IXSCAN"]').getAttribute('aria-pressed')`), 'true');
    await page.click('.ma-legend-item[data-family="IXSCAN"]');
    await page.hover('#ma-run');
    await page.waitFor(`!document.querySelector('#ma-svg').classList.contains('ma-dim')`, T);
  });

  await step('edit mode: live re-plan of a typed query, inline syntax errors, Esc leaves', async () => {
    await page.click('[data-preset="ixscan_basic"]');
    await page.waitFor(stagesAre('PROJECTION LIMIT FETCH IXSCAN'), T);
    await t.blur();
    await page.press('e');
    assert.equal(await page.eval(`document.querySelector('#ma-text').readOnly`), false);
    assert.equal(await page.eval(`document.activeElement.id`), 'ma-text');
    assert.match(await page.eval(text('#ma-mode')), /Editing/);
    await page.type('#ma-text', 'db.users.find({ status: "active" }).sort({ name: 1 }).limit(20)');
    await page.waitFor(stagesAre('SORT COLLSCAN'), T);
    assert.equal(await page.eval(`document.querySelector('.ma-custom').hidden`), false, 'custom-query marker');
    assert.equal(await page.eval(`document.querySelector('[data-preset="ixscan_basic"]').getAttribute('aria-pressed')`), 'false');
    await page.type('#ma-text', 'db.users.find({ status: )');
    await page.waitFor(`document.querySelector('#ma-status.is-error')`, T);
    assert.ok(await page.exists('mark.ma-err'));
    assert.ok(await page.exists('#ma-stage.is-stale'));
    assert.match(await page.eval(text('#ma-status')), /Line 1, col \d+/);
    await page.press('Escape');
    assert.equal(await page.eval(`document.querySelector('#ma-text').readOnly`), true);
  });
}
