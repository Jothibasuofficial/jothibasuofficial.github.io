import { lastToast, APP } from './kit.mjs';

export default async function (t) {
  const { page, assert, step, shot } = t;
  await step('digit shortcut loads an example; auto GC shows then reclaims garbage', async () => {
    await t.key('6');
    await page.waitFor(`document.querySelector('#svh-preset').value === 'gc'`, 2000);
    await t.key('End');
    await page.waitFor(`document.querySelectorAll('.svh-obj.is-garbage').length === 1`, 3000);
    assert.match(await page.text('#svh-gc'), /1 block pending/);
    assert.match(await page.text('#svh-events'), /unreachable/);
    assert.equal(await page.eval(`document.querySelector('#svh-gc-run').disabled`), false);
    await shot('garbage');
  });

  await step('Run GC (button) sweeps garbage with an explanation; G with nothing to collect says so', async () => {
    await page.click('#svh-gc-run');
    await page.waitFor(`document.querySelectorAll('.svh-obj').length === 0`, 3000);
    assert.match(await page.text('#svh-headline'), /Garbage collector ran/);
    assert.match(await page.eval(lastToast), /Reclaimed 1 block/);
    assert.match(await page.text('#svh-gc'), /stable/);
    await t.key('g');
    await page.waitFor(`${lastToast}.includes('Nothing to collect')`, 2000);
    await t.key('ArrowLeft');
    assert.equal(await page.count('.svh-obj'), 1, 'scrubbing back is time travel');
  });

  await step('auto GC switch (click and A) controls when garbage is reclaimed, and persists', async () => {
    await page.goto(t.at('?preset=circular'), { waitFor: 'jb' });
    await page.click('.svh-switch .jb-switch');
    assert.equal(await page.eval(`${APP}.timeline.autoGC`), false);
    assert.equal(await page.eval(`localStorage.getItem('jb.stack-vs-heap:autoGC')`), 'false');
    await t.key('End');
    await page.waitFor(`document.querySelectorAll('.svh-obj.is-garbage').length === 2`, 3000);
    assert.equal(await page.count('.svh-ptr.k-dead'), 2, 'the cycle is drawn with dead pointers');
    await t.key('g');
    await page.waitFor(`document.querySelectorAll('.svh-obj').length === 0`, 3000);
    await t.key('a');
    assert.equal(await page.eval(`document.querySelector('#svh-autogc').checked`), true);
  });
}
