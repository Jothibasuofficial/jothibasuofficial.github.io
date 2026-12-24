export default async function (t) {
  const { page, assert, shot, step } = t;
  await step('the card turns towards the pointer and shows its foil', async () => {
    if (!(await page.eval(`matchMedia('(hover: hover)').matches`))) return; // some headless setups have no hover, and then the card stays still
    await page.hover('#hc-plate');
    const { x, y } = await page.box('#hc-plate');
    await page.mouse('mouseMoved', x + 200, y - 80);
    await page.sleep(100);
    assert.ok(await page.eval(`document.querySelector('#hc-plate').classList.contains('tilting') && parseFloat(document.querySelector('#hc-plate').style.getPropertyValue('--ry')) > 0`));
    await page.mouse('mouseMoved', 5, 5);
  });

  await step('phones get the portrait shape by default, without sideways scrolling', async () => {
    await page.viewport({ width: 390, height: 844, mobile: true });
    await t.open('?u=mira', 'Mira');
    assert.equal((await t.viewBox()).slice(0, 9), '0 0 1080 ');
    assert.ok(await page.eval('document.documentElement.scrollWidth - document.documentElement.clientWidth') <= 1);
    await shot('phone');
    await page.viewport({ width: 1440, height: 900 });
  });
}
