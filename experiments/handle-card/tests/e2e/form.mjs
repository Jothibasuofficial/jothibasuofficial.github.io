export default async function (t) {
  const { page, assert, shot, step } = t;
  await step('Make yours: a pasted address works, and Back returns to the previous card', async () => {
    await page.type('#hc-handle', 'https://github.com/newbie');
    await page.press('Enter');
    await t.ready('newbie');
    assert.equal(await t.query(), '?u=newbie&theme=aurora');
    assert.match(await page.text('#hc-card svg'), /No public repositories yet/);
    assert.doesNotMatch(await page.text('#hc-card svg'), /contributions in|Commits/); // none to show, so nothing is made up
    await page.eval('history.back()');
    await t.ready('Mira');
    assert.equal(await page.eval(`document.querySelector('#hc-handle').value`), 'mira');
  });

  await step('empty and invalid names are explained at the field and keep the card', async () => {
    await page.type('#hc-handle', '');
    await page.click('#hc-form button');
    assert.match(await page.text('#hc-error'), /Enter a GitHub username/);
    await page.type('#hc-handle', 'not a name');
    await page.click('#hc-form button');
    assert.match(await page.text('#hc-error'), /letters, numbers and hyphens/);
    assert.equal(await page.text('.hc-handle'), 'Mira');
  });

  await step('finishes, shapes and sections redraw the card and update the address', async () => {
    await page.click('#hc-themes label:nth-child(4)');
    await page.click('#hc-layouts label:nth-child(4)');
    assert.equal(await t.query(), '?u=mira&theme=ember&layout=strip');
    assert.equal(await t.viewBox(), '0 0 1200 300');
    assert.ok(await page.eval(`document.querySelector('[value="languages"]').disabled && !document.querySelector('#hc-fit').hidden`));
    await page.click('#hc-layouts label:nth-child(2)');
    await page.click('#hc-sections label:nth-child(2)'); // the numbers start hidden
    assert.equal(await t.query(), '?u=mira&theme=ember&layout=wide&hide=activity');
    assert.equal(await page.count('.hc-bezel'), 0);
    assert.ok(await page.count('.hc-weave') > 0); // the seal itself always stays
    await shot('options');
  });

  await step('patterns: each is previewed for this username, redraws the seal and goes into the link', async () => {
    assert.equal(await page.count('.hc-seal svg'), 8);
    const seal = `[...document.querySelectorAll('.hc-weave')].map((n) => n.getAttribute('d')).join('')`;
    const seen = new Set([await page.eval(seal)]);
    for (let i = 1; i <= 7; i++) { await page.click(`#hc-patterns label:nth-child(${i})`); seen.add(await page.eval(seal)); }
    assert.equal(seen.size, 8);
    assert.equal(await t.query(), '?u=mira&theme=ember&pattern=circuit&layout=wide&hide=activity');
    await shot('pattern');
    await page.press('p'); // Orbit is the default, which stays out of the link
    assert.equal(await t.query(), '?u=mira&theme=ember&layout=wide&hide=activity');
  });
}
