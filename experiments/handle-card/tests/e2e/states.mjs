export default async function (t) {
  const { page, assert, shot, step } = t;
  await step('loading: the handle shows at once, and only the last request counts', async () => {
    await page.eval('gh.wait = 400; localStorage.clear()');
    await page.type('#hc-handle', 'mira'); await page.press('Enter');
    await page.type('#hc-handle', 'newbie'); await page.press('Enter');
    await page.waitFor(`document.querySelector('.hc-card.loading .hc-handle').textContent === 'newbie'`, 1000);
    assert.ok(await page.eval(`document.querySelector('#hc-copy').disabled`));
    await shot('loading');
    await t.ready('newbie');
    await page.sleep(900);
    assert.equal(await page.text('.hc-handle'), 'newbie');
    await page.eval('gh.wait = 0');
  });

  await step('unknown account: says which name, offers the sample', async () => {
    await page.type('#hc-handle', 'ghost-account'); await page.press('Enter');
    await page.waitFor(`/No GitHub account is called “ghost-account”/.test(document.querySelector('#hc-notice').textContent)`, 3000);
    assert.ok(await page.eval(`document.querySelector('#hc-result').hidden`));
    await shot('not-found');
    await page.click('#hc-notice .jb-btn:not(.primary)');
    await t.ready('jothibasu-smartaudit');
  });

  await step('rate limit: a saved copy with a reason, or a clear message and a working Try again', async () => {
    await page.eval(`gh.mode = 'limit'`);
    await page.click('#hc-refresh');
    await page.waitFor(`/hourly limit is used up until/.test(document.querySelector('#hc-status').textContent)`, 3000);
    assert.equal(await page.text('.hc-handle'), 'jothibasu-smartaudit');
    await page.eval('localStorage.clear()');
    await page.type('#hc-handle', 'mira'); await page.press('Enter');
    await page.waitFor(`/60 requests an hour[^]*in 20 minutes/.test(document.querySelector('#hc-notice').textContent)`, 3000);
    await shot('rate-limit');
    await page.eval(`gh.mode = 'ok'`);
    await page.click('#hc-notice .jb-btn.primary');
    await t.ready('Mira');
  });

  await step('offline: says so and recovers', async () => {
    await page.eval(`gh.mode = 'offline'; localStorage.clear()`);
    await page.type('#hc-handle', 'newbie'); await page.press('Enter');
    await page.waitFor(`/could not be reached/.test(document.querySelector('#hc-notice').textContent)`, 3000);
    await page.eval(`gh.mode = 'ok'`);
    await page.click('#hc-notice .jb-btn.primary');
    await t.ready('newbie');
  });
}
