/** E2E: catalogue page (experiments/index.html). Run via `npm run test:e2e -- home`. */
const visibleIds = `[...document.querySelectorAll('#grid > li:not([hidden])')].map(li => li.dataset.id)`;

export default async function ({ page, url, assert, shot, step }) {
  await step('loads cleanly with every catalogue card server-rendered', async () => {
    await page.eval(`localStorage.clear()`).catch(() => {});
    await page.goto(url('index.html'), { waitFor: 'jb' });
    await page.sleep(400);
    assert.deepEqual(page.errors, [], page.errors.join('\n'));
    assert.equal(await page.count('#grid > li'), 15);
    assert.equal((await page.text('#count')).trim(), '15 playgrounds');
    assert.equal(await page.count('script[src*="tailwind"]'), 0);
  });
  await shot('desktop');

  await step('hero headline splits into interactive letters; stats count up to catalogue values', async () => {
    assert.ok(await page.count('[data-letters] .ch') > 5);
    await page.eval(`document.querySelector('.home-stats').scrollIntoView()`);
    await page.waitFor(`document.querySelector('.home-stats b').textContent === '12'`, 4000);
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
    await page.waitFor(`document.querySelectorAll('#grid > li:not([hidden])').length === 15`, 2000);
  });

  await step('sort control orders A–Z and moves its thumb', async () => {
    await page.click('#sort [data-sort="az"]');
    await page.sleep(150);
    const names = await page.eval(`[...document.querySelectorAll('#grid > li:not([hidden]) h3')].map(h => h.textContent)`);
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
    assert.ok(await page.eval(`parseFloat(document.querySelector('.jb-seg-thumb').style.width) > 0`));
    await page.click('#sort [data-sort="featured"]');
  });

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

  await step('visiting a playground marks it "Visited" and fills the Continue strip', async () => {
    await page.goto(url('index.html'), { waitFor: 'jb' });
    await page.waitFor(`!!(window.JB && JB.home && JB.home.app) && !document.querySelector('#continue').hidden`, 8000);
    assert.equal(await page.eval(`document.querySelector('#continue').hidden`), false);
    assert.match(await page.text('#continue'), /OSI Model Explorer/);
    assert.ok(await page.exists('[data-id="osi-model"] .pg-visited'));
    await page.click('[data-forget]');
    await page.sleep(100);
    assert.equal(await page.eval(`document.querySelector('#continue').hidden`), true);
  });

  await step('course cards follow the visitor’s progress and lead to the next lesson', async () => {
    const card = '[data-id="caching"]';
    assert.match(await page.text(card + ' .pg-course small'), /17 short lessons in 4 levels/);
    await page.eval(`localStorage.setItem('jb.caching.course:done', JSON.stringify(['what', 'hit'])); localStorage.setItem('jb.playgrounds:visits', JSON.stringify({ caching: Date.now() }))`);
    await page.goto(url('index.html'), { waitFor: 'jb' });
    await page.waitFor(`!!(window.JB && JB.home && JB.home.app)`, 5000);
    assert.match(await page.text(card + ' .pg-course small'), /2 of 17 lessons done. Next: Best before/);
    assert.match(await page.text(card + ' .pg-cta'), /Continue the course/i);
    assert.match(await page.eval(`document.querySelector('${card} a').href`), /caching\/index\.html#fresh$/);
    assert.match(await page.text('#continue'), /2 of 17 lessons/);
    await shot('course-progress');
    await page.eval(`JB.home.app.courses.cards.forEach((c) => localStorage.setItem('jb.' + c.id + '.course:done', JSON.stringify(c.levels.flatMap((l) => l.lessons.map((x) => x[0]))))); JB.home.app.courses.refresh()`);
    assert.match(await page.text(card + ' .pg-course small'), /All 17 lessons done/);
    await page.eval(`localStorage.removeItem('jb.caching.course:done'); localStorage.removeItem('jb.ai-agents.course:done'); JB.visits.clear(); JB.home.app.courses.refresh()`);
    assert.match(await page.text(card + ' .pg-cta'), /Start the course/i);
  });

  await step('theme toggle flips the whole page', async () => {
    const before = await page.eval(`document.documentElement.classList.contains('dark')`);
    await page.click('[data-theme-toggle]');
    assert.notEqual(await page.eval(`document.documentElement.classList.contains('dark')`), before);
    await shot('theme');
    await page.click('[data-theme-toggle]');
  });

  await step('no errors after all interactions', async () => { assert.deepEqual(page.errors, [], page.errors.join('\n')); });

  await step('mobile (390px): no horizontal overflow', async () => {
    await page.viewport({ width: 390, height: 844, mobile: true });
    await page.goto(url('index.html'), { waitFor: 'jb' });
    await shot('mobile');
    assert.ok(await page.eval('document.documentElement.scrollWidth - innerWidth') <= 1);
  });
}
