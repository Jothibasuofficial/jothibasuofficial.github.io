import { APP, blur } from './kit.mjs';

export default async function (t) {
  const { page, assert, step } = t;
  await step('heatmap cell hover shows a readout; clicking a row pins the focus', async () => {
    await page.hover('#as-heat .as-cell[data-i="7"][data-j="1"]');
    await page.waitFor(`document.querySelector('.as-heat-readout').textContent.includes('it → cat')`, 2000);
    assert.ok(await page.exists('#as-heat .as-cell.is-cell[data-i="7"][data-j="1"]'));
    await page.click('#as-heat .as-cell[data-i="2"][data-j="2"]');
    assert.equal(await page.eval(`${APP}.focus.pinned`), 2);
    await page.mouse('mouseMoved', 5, 5);
    await page.waitFor(`${APP}.current() === 2`, 2000);
    assert.equal(await page.eval(`document.querySelector('.as-token[data-i="2"]').getAttribute('aria-pressed')`), 'true');
  });

  await step('arrow keys step the pinned token; Escape clears it', async () => {
    await page.eval(blur);
    await page.press('ArrowRight');
    assert.equal(await page.eval(`${APP}.current()`), 3);
    await page.press('ArrowLeft');
    await page.press('ArrowLeft');
    assert.equal(await page.eval(`${APP}.current()`), 1);
    await page.press('Escape');
    assert.equal(await page.eval(`${APP}.current()`), -1);
    assert.ok(await page.exists('#as-inspector .as-focus-empty'));
  });

  await step('embedding map: hovering a canvas node focuses that token; theme change re-reads canvas colours', async () => {
    await page.eval(`document.querySelector('#as-map').scrollIntoView({ block: 'center', behavior: 'instant' })`);
    await page.sleep(200);
    const pt = await page.eval(`(() => { const m = ${APP}.views.map; m.opts.drift = false; m.dirty = true; return null; })()`);
    await page.sleep(400);
    const xy = await page.eval(`(() => { const m = ${APP}.views.map; const r = m.canvas.getBoundingClientRect(); const n = m.nodes[1]; return { x: r.left + n.px, y: r.top + n.py }; })()`);
    await page.mouse('mouseMoved', xy.x, xy.y);
    await page.waitFor(`${APP}.current() === 1`, 2000);
    await page.mouse('mouseMoved', 5, 5);
    assert.ok(await page.eval(`${APP}.views.map.edges.length > 0`));
    const before = await page.eval(`${APP}.views.map.colors.accent`);
    await page.click('[data-theme-toggle]');
    await page.sleep(150);
    assert.notEqual(await page.eval(`${APP}.views.map.colors.accent`), before);
    await page.click('[data-theme-toggle]');
    await page.eval(`${APP}.views.map.opts.drift = true`);
    void pt;
  });
}
