import { visibleIds } from './kit.mjs';

export default async function (t) {
  const { page, url, assert, shot, step } = t;
  await step('loads cleanly with every catalogue card server-rendered', async () => {
    await page.eval(`localStorage.clear()`).catch(() => {});
    await page.goto(url('index.html'), { waitFor: 'jb' });
    await page.sleep(400);
    assert.deepEqual(page.errors, [], page.errors.join('\n'));
    assert.equal(await page.count('#grid > li'), 16);
    assert.equal((await page.text('#count')).trim(), '16 playgrounds');
    assert.equal(await page.count('script[src*="tailwind"]'), 0);
  });
  await shot('desktop');

  await step('hero headline splits into interactive letters; stats count up to catalogue values', async () => {
    assert.ok(await page.count('[data-letters] .ch') > 5);
    await page.eval(`document.querySelector('.home-stats').scrollIntoView()`);
    await page.waitFor(`document.querySelector('.home-stats b').textContent === '13'`, 4000);
  });

  await step('topic chip filters (FLIP) and syncs the URL', async () => {
    await page.waitFor(`!!(window.JB && JB.home && JB.home.app)`, 5000);
    for (let attempt = 0; attempt < 3; attempt++) { // a click can be swallowed while the page is still busy
      await page.click('#filters [data-cat="AI & ML"]');
      try { await page.waitFor(`document.querySelectorAll('#grid > li:not([hidden])').length === 3`, 4000); break; } catch (e) { if (attempt === 2) throw e; }
    }
    assert.deepEqual(await page.eval(visibleIds), ['ai-agents', 'attention-sandbox', 'convnet-matrix']);
    assert.match(await page.eval('location.search'), /topic=AI/);
    assert.equal(await page.eval(`document.querySelector('#filters [data-cat="AI & ML"]').getAttribute('aria-pressed')`), 'true');
  });

  await step('search narrows results, shows an empty state and resets', async () => {
    await page.click('#filters [data-cat="All"]');
    await page.type('#q', 'mongo');
    await page.waitFor(`document.querySelectorAll('#grid > li:not([hidden])').length === 2`, 2000); // MongoQuery + MERN
    await page.type('#q', 'zzzzqx');
    await page.waitFor(`!document.querySelector('#empty').hidden`, 2000);
    await page.click('#reset');
    await page.waitFor(`document.querySelectorAll('#grid > li:not([hidden])').length === 16`, 2000);
  });

  await step('sort control orders A–Z and moves its thumb', async () => {
    await page.click('#sort [data-sort="az"]');
    await page.sleep(150);
    const names = await page.eval(`[...document.querySelectorAll('#grid > li:not([hidden]) h3')].map(h => h.textContent)`);
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
    assert.ok(await page.eval(`parseFloat(document.querySelector('.jb-seg-thumb').style.width) > 0`));
    await page.click('#sort [data-sort="featured"]');
  });
}
