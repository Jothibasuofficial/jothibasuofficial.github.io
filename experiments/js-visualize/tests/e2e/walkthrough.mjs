import { app, logs } from './kit.mjs';

const live = (sel) => `document.querySelectorAll('${sel} > :not([data-leaving]):not(.jsv-empty-slot)').length`;

export default async function (t) {
  const { page, assert, shot, step } = t;
  await step('starts idle: 9 examples, highlighted editor, empty runtime panels', async () => {
    await page.eval(`localStorage.removeItem('jb.js-visualize:lang'); localStorage.removeItem('jb.js-visualize:preset'); localStorage.removeItem('jb.js-visualize:code'); localStorage.removeItem('jb.js-visualize:speed')`);
    await t.go();
    assert.equal(await page.count('#preset option'), 9);
    assert.equal(await page.eval(`document.querySelector('#preset').value`), 'primitives');
    assert.match(await page.eval(`document.querySelector('.jsv-ed-input').value`), /let player = "Jothibasu"/);
    assert.ok(await page.count('.jsv-ed-hl .tk-kw') >= 2, 'keywords highlighted');
    assert.equal(await page.count('.jsv-ed-gutter span'), 6);
    assert.equal((await page.text('[data-step-total]')).trim(), '0');
    assert.equal(await page.eval(`document.querySelector('#next-btn').disabled`), true);
    assert.match(await page.text('#action-desc'), /press Visualize/);
    assert.equal(await page.count('script[src*="monaco"], script[src*="tailwind"]'), 0, 'no Monaco / Tailwind');
  });

  await step('Visualize opens the mode dialog; Cancel and Esc close it', async () => {
    await page.click('#visualize');
    await page.waitFor(`document.querySelector('#mode-dialog.open')`, 3000);
    assert.equal(await page.count('#mode-dialog [data-mode="auto"], #mode-dialog [data-mode="manual"]'), 2);
    await page.click('#mode-dialog .jsv-mode-cancel');
    await page.waitFor(`!document.querySelector('#mode-dialog')`, 3000);
    await page.click('#visualize');
    await page.waitFor(`document.querySelector('#mode-dialog.open')`, 3000);
    await page.press('Escape');
    await page.waitFor(`!document.querySelector('#mode-dialog')`, 3000);
    assert.equal(await page.eval(`${app}.session.loaded`), false);
  });

  await step('manual mode on the primitives example: steps, line, narration, memory', async () => {
    await page.click('#visualize');
    await page.waitFor(`document.querySelector('#mode-dialog.open')`, 3000);
    await page.click('#mode-dialog [data-mode="manual"]');
    await page.waitFor(`${app}.session.total > 0`, 3000);
    assert.equal(await page.eval(`${app}.player.playing`), false);
    assert.equal((await page.text('[data-step-total]')).trim(), String(await page.eval(`${app}.session.total`)));
    assert.match(await page.text('#action-desc'), /global execution context/);
    assert.equal(await page.count('#call-stack .jsv-frame'), 1);
    await page.click('#next-btn');
    await page.waitFor(`document.querySelector('#line-no').textContent === '2'`, 2000);
    assert.match(await page.text('#action-desc'), /Declared let player = "Jothibasu"/);
    await page.waitFor(`[...document.querySelectorAll('.jsv-var-name')].some(n => n.textContent === 'player')`, 2000);
    assert.equal(await page.eval(`!!document.querySelector('.jsv-ed-band:not([hidden])')`), true, 'active line band shown');
    await page.click('#next-btn'); await page.click('#next-btn');
    await page.waitFor(`document.querySelector('#line-no').textContent === '5'`, 2000);
    await page.waitFor(`[...document.querySelectorAll('.jsv-var')].some(v => v.textContent.includes('powerLevel') && v.textContent.includes('9500'))`, 2000);
    await page.click('#prev-btn');
    await page.waitFor(`document.querySelector('#line-no').textContent === '3'`, 2000);
    await page.click('[data-act="last"]');
    await page.waitFor(`${logs}.join('|') === 'Jothibasu power is now 9500'`, 2000);
    assert.match(await page.text('#action-desc'), /program is complete/);
    assert.equal(await page.eval(`document.querySelector('#next-btn').disabled`), true);
    await page.click('[data-act="first"]');
    await page.waitFor(`${app}.session.index === 0`, 2000);
  });

  await step('event-loop example: sync logs first, then the microtask, then the timer', async () => {
    await page.eval(`(() => { const s = document.querySelector('#preset'); s.value = 'eventloop'; s.dispatchEvent(new Event('change')); })()`);
    await page.waitFor(`document.querySelector('.jsv-ed-input').value.includes('Promise.resolve')`, 2000);
    assert.equal(await page.eval(`${app}.session.loaded`), false, 'changing example resets the run');
    await page.press('m');
    await page.waitFor(`${app}.session.total > 10`, 3000);
    // walk to the .then() registration: the microtask queue fills
    for (let i = 0; i < 3; i++) await page.click('#next-btn');
    await page.waitFor(`${live('#webapi-queue')} === 1 && ${live('#microtask-queue')} === 1`, 2000);
    assert.match(await page.text('#action-desc'), /already fulfilled/);
    await page.click('#next-btn'); await page.click('#next-btn'); await page.click('#next-btn');
    await page.waitFor(`document.querySelector('[data-node="micro"]').classList.contains('is-on')`, 2000);
    assert.match(await page.text('#action-desc'), /event loop takes the next microtask/);
    await shot('running');
    await page.click('[data-act="last"]');
    await page.waitFor(`${logs}.join('|') === 'Start synchronous flow|End synchronous flow|Promise micro task completed: Data stream pipeline secure|Timeout callback macro task executing'`, 3000);
    assert.equal(await page.eval(`document.querySelector('[data-micro-run]').dataset.value`), '1');
    assert.equal(await page.eval(`document.querySelector('[data-macro-run]').dataset.value`), '1');
  });
}
