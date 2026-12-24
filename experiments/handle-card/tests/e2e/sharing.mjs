export default async function (t) {
  const { page, assert, step } = t;
  await step('Copy link gives the full address and says so', async () => {
    await page.click('#hc-copy');
    assert.equal(await t.clipboard(), t.at('').replace('index.html', '') + '?u=mira&theme=ember&layout=wide&hide=activity');
    assert.equal((await page.text('#hc-copy')).trim(), 'Copied');
    await page.waitFor(`document.querySelector('.jb-toast') && /Link copied/.test(document.querySelector('.jb-toasts').textContent)`, 2000);
    await page.eval('window.noCopy = true');
    await page.click('#hc-copy');
    assert.equal(await page.eval('document.activeElement.id'), 'hc-link'); // blocked: the link is selected instead
    await page.eval('window.noCopy = false; document.activeElement.blur()');
  });

  await step('Copy as text, Copy image and Download PNG', async () => {
    await page.click('#hc-text');
    assert.match(await t.clipboard(), /24k followers, 2 repos, 857 stars[^]*Top repositories: tinylex, sable\n2,795 contributions in the last year\nActivity overview: Commits 62%, Code review 38%[^\n]*\nhttp/);
    await page.click('#hc-image');
    await page.waitFor(`window.copiedImage === 'image/pngtrue'`, 5000);
    const size = await page.eval(`new Promise((ok) => {
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = async function () { HTMLAnchorElement.prototype.click = click; const b = await createImageBitmap(await (await fetch(this.href)).blob()); ok(this.download + ' ' + b.width + 'x' + b.height); };
      document.querySelector('#hc-png').click();
    })`);
    assert.equal(size, 'handle-card-Mira.png 2400x1600');
  });

  await step('shortcuts: T next finish, C copy, / username', async () => {
    await page.press('t');
    assert.match(await t.query(), /theme=gilt/);
    await page.eval('window.copied = ""');
    await page.press('c');
    assert.match(await t.clipboard(), /theme=gilt/);
    await page.press('/');
    assert.equal(await page.eval('document.activeElement.id'), 'hc-handle');
    await page.eval('document.activeElement.blur()');
  });
}
