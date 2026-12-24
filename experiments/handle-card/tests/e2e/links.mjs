export default async function (t) {
  const { page, assert, shot, step } = t;
  await step('opens on the sample card', async () => {
    await page.eval('localStorage.clear()');
    await t.open('', 'jothibasu-smartaudit');
    assert.equal(await page.eval(`document.querySelector('#hc-handle').value`), 'jothibasu-smartaudit');
    assert.equal(await t.viewBox(), '0 0 1200 800');
    assert.equal(await page.eval(`document.querySelector('[name="hc-theme"]:checked').value + document.querySelector('[name="hc-pattern"]:checked').value`), 'titaniumorbit');
    assert.match(await page.text('#hc-card svg'), /2,795 contributions in the last year38% Code review0% Pull requests0%Issues62%Commits/);
    assert.ok(await page.count('.hc-calendar') > 5);
    assert.ok(await page.count('.hc-bezel') === 0 && !/Followers/.test(await page.text('#hc-card svg')), 'numbers and bezel start hidden');
    assert.equal(await t.query(), '');
  });

  await step('a shared link restores the handle, finish, shape and sections at once from the cache', async () => {
    await t.open('?u=mira&theme=aurora&layout=portrait&hide=bio,repos', 'Mira');
    assert.equal((await t.viewBox()).slice(0, 9), '0 0 1080 ');
    assert.ok(await page.exists('#hc-card stop[stop-color="#031a1f"]'), 'Aurora surface');
    assert.equal(await page.eval(`document.querySelector('[name="hc-theme"]:checked').value + document.querySelector('[name="hc-layout"]:checked').value`), 'auroraportrait');
    const text = await page.text('#hc-card svg');
    assert.ok(!/Compiler|tinylex/.test(text) && /Followers/.test(text), text);
    assert.equal(await page.eval('gh.calls'), 3);
    await t.open('?u=mira&theme=aurora', 'Mira');
    assert.equal(await page.eval('gh.calls'), 0);
  });

  await step('a year: picked in the panel, on the card and in the link, one shortcut further back, and Back to twelve months', async () => {
    assert.equal(await page.eval(`document.querySelector('#hc-year').options[document.querySelector('#hc-year').length - 1].value`), '2011'); // when the account began
    const pick = (v) => page.eval(`(() => { const s = document.querySelector('#hc-year'); s.value = '${v}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await pick('2025');
    await page.press('y');
    await page.waitFor(`/2,465 contributions in 2024.*15% Code review.*85%Commits/.test(document.querySelector('#hc-card svg').textContent)`, 4000);
    assert.equal(await t.query(), '?u=mira&theme=aurora&year=2024');
    await shot('year');
    await pick('');
    await page.waitFor(`/2,795 contributions in the last year/.test(document.querySelector('#hc-card svg').textContent)`, 4000);
    assert.equal(await t.query(), '?u=mira&theme=aurora');
  });

  await step('the card does not wait for a slow year: it fills in, and until then only the link can be copied', async () => {
    await page.eval(`gh.slow = 2500; localStorage.clear()`);
    await page.click('#hc-refresh');
    await page.waitFor(`document.querySelector('#hc-png').disabled && !document.querySelector('#hc-copy').disabled`, 1500);
    assert.ok(!/contributions in|Commits/.test(await page.text('#hc-card svg')));
    await page.waitFor(`/62%Commits/.test(document.querySelector('#hc-card svg').textContent) && !document.querySelector('#hc-png').disabled`, 6000);
    await page.eval('gh.slow = 0');
  });

  await step('profile text is shown as text, never as markup', async () => {
    assert.match(await page.text('#hc-card svg'), /Mira <b>S<\/b>/);
    assert.equal(await page.count('#hc-card b'), 0);
  });
}
