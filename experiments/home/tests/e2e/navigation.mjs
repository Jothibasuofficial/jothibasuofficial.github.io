import { visibleIds } from './kit.mjs';

export default async function (t) {
  const { page, url, assert, shot, step } = t;
  await step('"/" focuses search; Escape clears it', async () => {
    await page.eval('document.activeElement.blur()');
    await page.press('/');
    assert.equal(await page.eval('document.activeElement.id'), 'q');
    await page.type(null, 'osi');
    await page.sleep(200);
    await page.press('Escape');
    await page.waitFor(`document.querySelector('#q').value === ''`, 2000);
  });

  await step('topic marquee filters by tag', async () => {
    await page.eval(`document.querySelector('#marquee [data-topic="Web Audio"]').click()`);
    await page.waitFor(`${visibleIds}.join() === 'kinetic-xox'`, 2000);
    await page.click('#reset').catch(() => {});
    await page.eval(`JB.home.app.update({ query: '', category: 'All' })`);
  });

  await step('deep link ?topic=Databases restores the filter', async () => {
    await page.goto(url('index.html?topic=Databases'), { waitFor: 'jb' });
    assert.deepEqual(await page.eval(visibleIds), ['mongo-architect']);
  });

  await step('command palette (mod+K) fuzzy-finds and opens a playground', async () => {
    await page.goto(url('index.html'), { waitFor: 'jb' });
    await page.press('k', { meta: true });
    await page.waitFor(`document.querySelector('.cp.open input') === document.activeElement`, 3000);
    await shot('palette');
    await page.type(null, 'osi');
    await page.waitFor(`(document.querySelector('.cp-list li[aria-selected="true"] b')||{}).textContent === 'OSI Model Explorer'`, 2000);
    await page.press('Escape');
    await page.waitFor(`!document.querySelector('.cp')`, 2000);
    await page.click('[data-open-palette]');
    await page.waitFor(`document.querySelector('.cp.open input') === document.activeElement`, 3000);
    await page.type(null, 'osi');
    await page.sleep(100);
    await page.press('Enter');
    await page.waitFor(`location.pathname.endsWith('/osi-model/index.html') && window.JB && JB.boot && JB.boot.booted`, 8000); // the visit is saved on boot
  });
}
