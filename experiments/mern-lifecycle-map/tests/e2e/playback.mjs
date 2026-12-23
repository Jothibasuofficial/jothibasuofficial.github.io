import { APP, PAGE, E } from './kit.mjs';

export default async function (spec) {
  const { page, url, assert, shot, step } = spec;
  await step('loads at standby with the registration scenario, code, boot logs and 14 steps', async () => {
    await page.eval(`localStorage.removeItem('jb.mern-lifecycle-map:scenario'); localStorage.removeItem('jb.mern-lifecycle-map:speed'); localStorage.removeItem('jb.mern-lifecycle-map:autoPause')`);
    await page.goto(url(PAGE), { waitFor: 'jb' });
    await page.waitFor(`window.${APP}`);
    assert.equal(await page.count('script[src*="tailwind"]'), 0);
    assert.equal(await page.count('script[src*="d3"]'), 0, 'D3 is no longer needed');
    assert.equal(await page.count('#scenarios .jb-chip'), 3);
    assert.equal(await page.eval(`document.querySelector('#scenarios [data-scenario="register"]').getAttribute('aria-pressed')`), 'true');
    assert.equal((await page.text('#status')).trim(), 'Standby');
    assert.equal((await page.text('#step-count')).trim(), 'Step 0 / 14');
    assert.equal(await page.count('#code .ln'), 23);
    assert.equal(await page.count('#log .boot'), 3);
    assert.equal(await page.count('#steps button'), 14);
    assert.equal(await page.count('#map [data-node]'), 4);
    assert.equal((await page.text('#insight-title')).trim(), 'Architectural awareness');
    assert.equal((await page.text('#play span')).trim(), 'Run simulation');
    assert.equal(await page.eval(`document.querySelector('#map').dataset.layout`), 'wide');
  });

  await step('Run simulation types into the form, lights nodes and moves the packet with easing', async () => {
    await page.click('#play');
    assert.equal((await spec.st()).status, 'running');
    await page.waitFor(`document.querySelector('#map .caret.on')`, 3000);
    await page.waitFor(`${E}.index >= 3 && document.querySelector('#map .mlm-packet.on')`, 8000);
    assert.ok(await page.exists('#map .mlm-node.is-active'));
    await shot('running');
    // packet position is eased along the lane: sample it deterministically at 20% / 50% / 80%
    const at = (f) => page.eval(`(() => { const e = ${E}, s = e.tl[3]; e.pause(); e.seek(s.start + s.duration * ${f}); return +document.querySelector('#map .mlm-packet').getAttribute('transform').match(/translate\\(([\\d.]+)/)[1]; })()`);
    const [x1, x2, x3] = [await at(0.2), await at(0.5), await at(0.8)];
    assert.ok(x1 < x2 && x2 < x3, 'packet travels browser → network');
    assert.ok(Math.abs((x2 - x1) - (x3 - x2)) < 0.01, 'symmetric in-out easing around the midpoint');
    await page.eval(`${E}.play()`);
    assert.ok(await page.exists('#map .mlm-flow.on.request'));
    assert.equal((await page.text('#status')).trim(), 'Running');
    assert.ok(await page.count('#log > div:not(.boot)') >= 4, 'logs stream in');
    assert.ok(await page.exists('#code .ln.hot') || (await spec.st()).index === 3);
  });

  await step('Space pauses and resumes; the play button reflects the state', async () => {
    await spec.blur();
    await page.press(' ');
    assert.equal((await spec.st()).status, 'paused');
    assert.equal((await page.text('#play span')).trim(), 'Resume');
    assert.equal((await page.text('#status')).trim(), 'Paused');
    const t = (await spec.st()).t;
    await page.sleep(250);
    assert.equal((await spec.st()).t, t, 'time frozen while paused');
    await page.press(' ');
    assert.equal((await spec.st()).status, 'running');
    await page.press(' ');
  });

  await step('step buttons and arrow keys move one step; insight, payload and step list follow', async () => {
    await page.eval(`${E}.reset()`);
    await page.click('[data-act="forward"]');
    assert.equal((await spec.st()).index, 0);
    assert.equal((await page.text('#insight-title')).trim(), 'Type the email');
    assert.equal((await page.text('#insight-kind')).trim(), 'onChange event');
    assert.equal((await page.text('#payload-label')).trim(), 'React state · form');
    assert.match(await page.text('#payload'), /jothibasu@example\.com/);
    await spec.blur();
    await page.press('ArrowRight');
    await page.press('ArrowRight');
    assert.equal((await spec.st()).index, 2);
    assert.equal((await page.text('#insight-title')).trim(), 'Submit the form');
    assert.match(await page.text('#payload'), /Content-Type/);
    assert.equal(await page.eval(`document.querySelector('#steps button[aria-current="step"]').dataset.i`), '2');
    assert.equal(await page.count('#steps button.done'), 3);
    assert.deepEqual(await page.eval(`[...document.querySelectorAll('#code .ln.hot')].map(l => +l.dataset.line)`), [8, 9, 10, 11]);
    assert.match(await page.text('#map .btn-t'), /Creating/);
    await page.press('ArrowLeft');
    assert.equal((await spec.st()).index, 1);
    await page.click('[data-act="back"]');
    await page.click('[data-act="back"]');
    assert.equal((await spec.st()).status, 'idle');
    assert.equal(await page.eval(`document.querySelector('[data-act="back"]').disabled`), true);
  });
}
