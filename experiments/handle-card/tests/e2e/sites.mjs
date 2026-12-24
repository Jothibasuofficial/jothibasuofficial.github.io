export default async function (t) {
  const { page, assert, shot, step } = t;
  const visible = (sel) => page.eval(`!!document.querySelector('${sel}').closest('label').getClientRects().length`);
  const picked = () => page.eval(`document.querySelector('#hc-site').value`);

  await step('another site: a pasted address picks it, and the card, options and links follow', async () => {
    await t.open('?u=mira', 'Mira');
    assert.equal(await page.count('#hc-site option'), 8);
    await page.type('#hc-handle', 'https://dev.to/ada');
    assert.equal(await picked(), 'dev');
    await page.press('Enter');
    await t.ready('ada');
    assert.equal(await t.query(), '?u=ada&site=dev');
    assert.match(await page.text('#hc-card svg'), /Ada LadaNotes on enginesOn DEV since 2019.*An analytical engine/);
    assert.match(await page.text('#hc-sections'), /TopicsTop articles/);
    assert.equal(await visible('[value="calendar"]'), false); // only sites with a calendar offer it
    assert.match(await page.text('#hc-status'), /Open on DEV Website/);
    await shot('dev');
  });

  await step('choosing a site keeps the name for it, and a hidden picture is explained', async () => {
    await page.eval(`(() => { const s = document.querySelector('#hc-site'); s.value = 'gitlab'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    assert.equal(await page.eval('document.activeElement.id'), 'hc-handle');
    await page.press('Enter');
    await page.waitFor(`/On GitLab/.test(document.querySelector('#hc-card svg').textContent)`, 4000);
    assert.equal(await t.query(), '?u=ada&site=gitlab');
    assert.match(await page.text('#hc-status'), /GitLab does not let other sites copy its pictures/);
    assert.equal(await page.count('#hc-card image[clip-path]'), 0);
  });

  await step('unknown names say which site was asked, and Back leads to the earlier site', async () => {
    await page.type('#hc-handle', 'dev.to/nobody');
    await page.press('Enter');
    await page.waitFor(`/No DEV account is called “nobody”/.test(document.querySelector('#hc-notice').textContent)`, 3000);
    await page.eval('history.back()');
    await page.waitFor(`/On GitLab/.test(document.querySelector('#hc-card svg').textContent) && document.querySelector('#hc-notice').hidden`, 3000);
    assert.equal(await picked(), 'gitlab');
  });

  await step('full view of another site names it and links to the website', async () => {
    await page.goto(t.at('?u=ada&site=dev'), { waitFor: 'jb' });
    await t.ready('ada');
    assert.match(await page.text('.hc-bar'), /Open on DEV\s+Visit website/);
    assert.equal(await page.eval(`document.querySelector('#hc-website').href`), 'https://ada.example/');
    assert.ok(await page.eval(`document.querySelector('#hc-website').getClientRects().length`));
    await t.open('?u=mira', 'Mira');
  });
}
