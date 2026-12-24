/** E2E: AI Agents course. Run via `node tests/e2e/run.mjs ai-agents --shots`. */
export default async function (t) {
  const { page, assert, shot } = t;
  const url = t.url('ai-agents/index.html');
  const wait = (js, ms) => page.waitFor(js, ms || 15000);

  await t.step('course page lists four levels and seventeen lessons', async () => {
    await page.eval(`localStorage.removeItem('jb.ai-agents.course')`);
    await page.goto(url, { waitFor: 'jb' });
    assert.equal(await page.count('.cx-level'), 4);
    assert.equal(await page.count('.cx-stops li'), 17);
    await shot('course');
  });

  await t.step('first lesson from story to recap', async () => {
    await page.click('.cx-hero .jb-btn');
    await wait(`document.querySelector('.cx-step.is-story')`);
    await page.click('[data-go="1"]');
    await wait(`document.querySelector('.cx-step.is-try')`);
    await page.click('[data-mode="agent"]');
    await page.click('[data-act="book"]');
    await wait(`document.querySelector('.cx-goal.met')`);
    await shot('goal');
    await page.click('[data-go="1"]');
    await wait(`document.querySelector('.cx-step.is-check')`);
    await page.click('[data-i="2"]');
    await page.click('[data-go="1"]');
    await wait(`document.querySelector('.cx-step.is-recap')`);
    assert.match(await page.text('[data-go="1"]'), /Next: Give it hands/);
  });

  await t.step('another example changes the exercise too, and keeps what was reached', async () => {
    await page.eval(`location.hash = 'memory/2'`);
    await wait(`/dinner ideas/.test(document.querySelector('.cx-goal').textContent)`);
    await page.click('[data-mode="book"]');
    for (const act of ['tell', 'day', 'ask']) { await page.click('[data-act="' + act + '"]'); }
    await wait(`document.querySelector('.cx-goal.met')`);
    await page.eval(`(() => { const s = document.querySelector('#cx-like'); s.value = 'movies'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await wait(`/film ideas/.test(document.querySelector('.cx-goal.met').textContent)`);
    assert.match(await page.text('.cx-actions'), /Say you love comedies/);
    await page.eval(`localStorage.removeItem('jb.courses:like')`);
  });

  await t.step('a wrong step in the agent loop gives a hint', async () => {
    await page.eval(`location.hash = 'loop/2'`);
    await wait(`document.querySelector('[data-act="finish"]')`);
    await page.click('[data-act="finish"]');
    await wait(`/Not done yet/.test(document.querySelector('.cx-caption').textContent)`);
  });

  await t.step('live team: a bigger team with checks reaches the goal', async () => {
    await page.eval(`location.hash = 'live/1'`);
    await wait(`document.querySelector('[data-plan="full"]')`);
    await page.click('[data-plan="full"]');
    await page.eval(`(() => { const r = document.querySelector('#cx-size'); r.value = 11; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await wait(`document.querySelector('.cx-goal.met')`, 60000);
    await shot('live');
  });
}
export const ignoreErrors = [/three/];
