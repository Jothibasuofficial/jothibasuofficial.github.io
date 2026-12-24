/** E2E: Caching course. Run via `node tests/e2e/run.mjs caching --shots`. */
export default async function (t) {
  const { page, assert, shot } = t;
  const url = t.url('caching/index.html');
  const wait = (js, ms) => page.waitFor(js, ms || 15000);

  await t.step('course page lists four levels and starts at the first lesson', async () => {
    await page.eval(`localStorage.removeItem('jb.caching.course')`);
    await page.goto(url, { waitFor: 'jb' });
    assert.equal(await page.count('.cx-level'), 4);
    assert.equal(await page.count('.cx-stops li'), 17);
    await shot('course');
    await page.click('.cx-hero .jb-btn');
    await wait(`document.querySelector('.cx-step.is-story')`);
  });

  await t.step('first lesson: story, goal, question and recap', async () => {
    await page.click('[data-go="1"]');
    await wait(`document.querySelector('.cx-step.is-try')`);
    await page.click('[data-mode="on"]');
    await page.click('[data-act="open"]');
    await page.click('[data-act="open"]');
    await wait(`document.querySelector('.cx-goal.met')`);
    await shot('goal');
    await page.click('[data-go="1"]');
    await wait(`document.querySelector('.cx-step.is-check')`);
    assert.equal(await page.eval(`document.querySelector('[data-go="1"]').disabled`), true);
    await page.click('[data-i="0"]');
    assert.match(await page.text('.cx-why'), /Not quite/);
    await page.click('[data-i="1"]');
    await page.click('[data-go="1"]');
    await wait(`document.querySelector('.cx-step.is-recap')`);
    assert.match(await page.text('[data-go="1"]'), /Next: Hit or miss/);
  });

  await t.step('what do you like: the page, the picture and the lesson follow, and a lesson can change it', async () => {
    await page.eval(`localStorage.removeItem('jb.courses:like')`);
    await page.goto(url, { waitFor: 'jb' });
    assert.equal(await page.eval(`document.querySelector('.cx-likes :checked').value`), 'everyday');
    assert.match(await page.text('.cx-demo'), /CupboardemptyBakery|Cupboard[^]*Bakery/);
    await page.click('.cx-likes label:nth-of-type(2) span');
    assert.match(await page.text('.cx-intro'), /the score of a match/);
    assert.match(await page.text('.cx-demo'), /Notebook[^]*Stadium/);
    assert.match(await page.text('.cx-stops a[href="#full"]'), /When the notebook is full/);
    await shot('likes');
    await page.eval(`location.hash = 'etag/1'`);
    await wait(`/fixture list/.test(document.querySelector('.cx-lead').textContent)`);
    await page.eval(`(() => { const s = document.querySelector('#cx-like'); s.value = 'games'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await wait(`/Your map is old/.test(document.querySelector('.cx-lead').textContent)`);
    assert.equal(await page.eval(`location.hash + document.activeElement.id`), '#etag/1cx-like');
    await page.eval(`localStorage.removeItem('jb.courses:like')`);
  });

  await t.step('progress is remembered', async () => {
    await page.goto(url, { waitFor: 'jb' });
    assert.equal(await page.count('.cx-stops li.done'), 1);
    assert.match(await page.text('.cx-hero .jb-btn'), /Hit or miss/);
  });
}
