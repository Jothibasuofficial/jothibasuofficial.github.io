export default async function (t) {
  const { page, assert, shot, step } = t;
  const visible = (sel) => page.eval(`!!document.querySelector('${sel}').getClientRects().length`);
  const full = () => page.eval(`document.documentElement.classList.contains('hc-full')`);
  const search = () => page.eval('location.search');

  await step('a shared link shows only the card, filling the screen', async () => {
    await page.goto(t.at('?u=mira&theme=aurora&pattern=knot'), { waitFor: 'jb' });
    await t.ready('Mira');
    for (const sel of ['.jb-top', '.jb-pg-head', '#hc-options', '#hc-result']) assert.equal(await visible(sel), false, sel);
    assert.ok(await page.eval(`(() => { const card = document.querySelector('#hc-plate').getBoundingClientRect(), room = document.querySelector('.hc-view').getBoundingClientRect(); return Math.max(card.width / room.width, card.height / room.height); })()`) > 0.98); // as wide or as high as there is room
    assert.ok(await page.eval('document.documentElement.scrollHeight <= innerHeight'));
    await shot('full');
  });

  await step('Customize this card opens the editor on the same card, and Back returns', async () => {
    await page.click('#hc-edit');
    await page.waitFor(`!document.documentElement.classList.contains('hc-full')`, 2000);
    assert.equal(await search(), '?u=mira&theme=aurora&pattern=knot&edit');
    assert.equal(await page.eval(`document.querySelector('[name="hc-pattern"]:checked').value`), 'knot');
    assert.ok(await visible('#hc-options') && await visible('.jb-top') && !(await visible('.hc-bar')));
    assert.match(await page.eval(`document.querySelector('#hc-link').value`), /pattern=knot$/); // the link to share stays the full view
    await page.eval('history.back()');
    await page.waitFor(`document.documentElement.classList.contains('hc-full')`, 2000);
    assert.equal(await search(), '?u=mira&theme=aurora&pattern=knot');
  });

  await step('Make yours opens the editor ready for a username', async () => {
    await page.click('#hc-own');
    await page.waitFor(`document.activeElement.id === 'hc-handle'`, 2000);
    assert.equal(await page.eval('getSelection().toString() || document.activeElement.value.slice(document.activeElement.selectionStart, document.activeElement.selectionEnd)'), 'mira');
    await page.eval('document.activeElement.blur()');
  });

  await step('Full view from the editor, Esc and F to go between them', async () => {
    await page.click('#hc-full');
    await page.waitFor(`document.documentElement.classList.contains('hc-full')`, 2000);
    await page.press('Escape');
    await page.waitFor(`!document.documentElement.classList.contains('hc-full')`, 2000);
    await page.press('f');
    await page.waitFor(`document.documentElement.classList.contains('hc-full')`, 2000);
    assert.equal(await full(), true);
  });

  await step('an unknown name in a shared link leads to the editor', async () => {
    await page.goto(t.at('?u=ghost-account'), { waitFor: 'jb' });
    await page.waitFor(`!document.querySelector('#hc-notice').hidden`, 3000);
    await page.click('#hc-notice .jb-btn.primary');
    await page.waitFor(`document.activeElement.id === 'hc-handle'`, 2000);
    assert.equal(await full(), false);
  });
}
