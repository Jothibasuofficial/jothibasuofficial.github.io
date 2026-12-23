export default async function (t) {
  const { page, url, assert, shot, step } = t;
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
