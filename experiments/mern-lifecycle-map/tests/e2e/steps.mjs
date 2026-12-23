import { E } from './kit.mjs';

export default async function (spec) {
  const { page, assert, step } = spec;
  await step('scrubbing the timeline is deterministic and removes logs when going back', async () => {
    const total = await page.eval(`${E}.total`);
    await page.eval(`(() => { const r = document.querySelector('#scrub'); r.value = ${Math.round(total * 0.6)}; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    const mid = await spec.st();
    assert.ok(mid.index >= 7 && mid.index <= 9, 'mid-timeline step ' + mid.index);
    const logsMid = await page.count('#log > div:not(.boot)');
    assert.equal(logsMid, mid.index + 2, 'start line + one per step');
    await page.eval(`(() => { const r = document.querySelector('#scrub'); r.value = 1500; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.equal((await spec.st()).index, 1);
    assert.equal(await page.count('#log > div:not(.boot)'), 3);
    assert.ok(parseFloat(await page.eval(`document.querySelector('#scrub').style.getPropertyValue('--fill')`)) > 0);
    assert.equal(await page.count('#ticks i'), 13);
  });

  await step('clicking a step in the list jumps there', async () => {
    await page.click('#steps button[data-i="8"]');
    assert.equal((await spec.st()).index, 8);
    assert.equal((await page.text('#insight-title')).trim(), 'Write the document');
    assert.ok(await page.exists('#map .doc.new'), 'new document is in the collection');
    assert.match(await page.text('#log'), /\[DB\] COMMITTING TO USERS\.\.\./);
  });

  await step('clicking a map node jumps to its first step, with a tooltip on hover and a toast', async () => {
    await page.hover('#map [data-node="server"]');
    await page.waitFor(`!document.querySelector('#node-tip').hidden && /Node \\+ Express/.test(document.querySelector('#node-tip').textContent)`, 2000);
    await page.click('#map [data-node="server"]');
    assert.equal((await spec.st()).index, 4, 'first step that reaches the server');
    await page.waitFor(`/Jumped to Node \\+ Express/.test(document.querySelector('.jb-toasts')?.textContent || '')`, 2000);
    await page.eval(`document.querySelector('#map [data-node="database"]').focus()`);
    await page.press('Enter');
    assert.equal((await spec.st()).index, 7);
    assert.ok(await page.exists('#map [data-node="database"].is-active'));
  });

  await step('speed control (segmented + "s" key) scales playback and persists', async () => {
    await page.click('#speed [data-speed="2"]');
    assert.equal((await spec.st()).speed, 2);
    assert.ok(await page.eval(`parseFloat(document.querySelector('#speed .jb-seg-thumb').style.width) > 0`));
    await spec.blur();
    await page.press('s');
    assert.equal((await spec.st()).speed, 4);
    assert.equal(await page.eval(`localStorage.getItem('jb.mern-lifecycle-map:speed')`), '4');
  });

  await step('"pause each step" stops playback at every boundary ("p" key and switch)', async () => {
    await page.eval(`${E}.reset()`);
    await page.click('.mlm-auto .jb-switch');
    assert.equal((await spec.st()).autoPause, true);
    await spec.blur();
    await page.press(' ');
    await page.waitFor(`${E}.status === 'paused'`, 4000);
    const s1 = await spec.st();
    assert.equal(s1.index, 0);
    assert.equal(s1.t, await page.eval(`${E}.tl[0].end`));
    await page.press('p');
    assert.equal((await spec.st()).autoPause, false);
  });
}
