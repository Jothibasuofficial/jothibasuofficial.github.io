export default async function (t) {
  const { page, assert, step } = t;
  await step('opens on the sample card', async () => {
    await page.eval('localStorage.clear()');
    await t.open('', 'Jothibasuofficial');
    assert.equal(await page.eval(`document.querySelector('#hc-handle').value`), 'jothibasuofficial');
    assert.equal(await t.viewBox(), '0 0 1200 630');
  });

  await step('a shared link restores the handle, finish, shape and sections at once from the cache', async () => {
    await t.open('?u=mira&theme=aurora&layout=portrait&hide=bio,repos', 'Mira');
    assert.equal(await t.viewBox(), '0 0 1080 1350');
    assert.ok(await page.exists('#hc-card stop[stop-color="#031a1f"]'), 'Aurora surface');
    assert.equal(await page.eval(`document.querySelector('[name="hc-theme"]:checked').value + document.querySelector('[name="hc-layout"]:checked').value`), 'auroraportrait');
    const text = await page.text('#hc-card svg');
    assert.ok(!/Compiler|tinylex/.test(text) && /Followers/.test(text), text);
    assert.equal(await page.eval('gh.calls'), 3);
    await t.open('?u=mira&theme=aurora', 'Mira');
    assert.equal(await page.eval('gh.calls'), 0);
  });

  await step('profile text is shown as text, never as markup', async () => {
    assert.match(await page.text('#hc-card svg'), /Mira <b>S<\/b>/);
    assert.equal(await page.count('#hc-card b'), 0);
  });
}
