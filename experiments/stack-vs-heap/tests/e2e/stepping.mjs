import { stepText, idx, APP } from './kit.mjs';

export default async function (t) {
  const { page, assert, step } = t;
  await step('boots on the default example with editor, presets, legend and the start step', async () => {
    await page.goto(t.at(), { waitFor: 'jb' });
    await page.eval(`localStorage.removeItem('jb.stack-vs-heap:code'); localStorage.removeItem('jb.stack-vs-heap:preset'); localStorage.removeItem('jb.stack-vs-heap:autoGC')`);
    await page.goto(t.at(), { waitFor: 'jb' });
    assert.equal(await page.count('#svh-preset option'), 13);
    assert.equal(await page.eval(`document.querySelector('#svh-preset').value`), 'primitives');
    assert.match(await page.eval(`document.querySelector('#svh-editor textarea').value`), /let b = a;/);
    assert.ok(await page.count('#svh-editor .tk-k') >= 2 && await page.count('#svh-editor .tk-c') >= 2, 'syntax highlighting');
    assert.equal(await page.count('.svh-gutter-in div'), 5);
    assert.equal((await page.eval(stepText)).trim(), 'Step 1 / 4');
    assert.match(await page.text('#svh-headline'), /global frame/);
    assert.equal(await page.count('.svh-frame'), 1);
    assert.equal(await page.count('.svh-legend .svh-key'), 5);
    assert.equal(await page.eval(`document.querySelector('#svh-prev').disabled`), true);
    assert.equal(await page.count('script[src*="monaco"], script[src*="tailwind"], link[href*="shared.css"]'), 0);
  });

  await step('Next / Prev buttons step through slots; values pop; editor band follows the line', async () => {
    await page.click('#svh-next');
    await page.click('#svh-next');
    assert.equal((await page.eval(stepText)).trim(), 'Step 3 / 4');
    assert.deepEqual(await page.eval(`[...document.querySelectorAll('.svh-slot b')].map(b => b.textContent)`), ['a', 'b']);
    assert.match(await page.text('#svh-events'), /copies the value 5/);
    assert.equal(await page.eval(`document.querySelector('.svh-gutter-in .on').textContent`), '3');
    assert.equal(await page.eval(`document.querySelector('.svh-band').hidden`), false);
    await page.click('#svh-next');
    assert.equal(await page.eval(`document.querySelector('.svh-slot[data-name="a"] .svh-val').textContent`), '10');
    assert.equal(await page.eval(`document.querySelector('.svh-slot[data-name="b"] .svh-val').textContent`), '5');
    assert.ok(await page.eval(`document.querySelector('.svh-slot[data-name="a"] .svh-val').classList.contains('jb-anim-pop')`));
    assert.equal(await page.eval(`document.querySelector('#svh-next').disabled`), true);
    await page.click('#svh-prev');
    assert.equal(await page.eval(idx), 2);
  });

  await step('keyboard: arrows, n / p, Home / End step the timeline', async () => {
    await t.key('Home'); assert.equal(await page.eval(idx), 0);
    await t.key('ArrowRight'); assert.equal(await page.eval(idx), 1);
    await t.key('n'); assert.equal(await page.eval(idx), 2);
    await t.key('p'); assert.equal(await page.eval(idx), 1);
    await t.key('ArrowLeft'); assert.equal(await page.eval(idx), 0);
    await t.key('End'); assert.equal(await page.eval(idx), 3);
  });

  await step('scrubber seeks and the speed slider updates its readout', async () => {
    await page.eval(`(() => { const r = document.querySelector('#svh-scrub'); r.value = '1'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.equal(await page.eval(idx), 1);
    assert.match(await page.eval(`document.querySelector('#svh-scrub').style.getPropertyValue('--fill')`), /33\.3/);
    await page.eval(`(() => { const r = document.querySelector('#svh-speed'); r.value = '4'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.equal(await page.text('#svh-speed-out'), '4×');
    assert.equal(await page.eval(`localStorage.getItem('jb.stack-vs-heap:speed')`), '4');
  });

  await step('autoplay (button and Space) runs to the end and stops', async () => {
    await page.click('#svh-play');
    assert.equal(await page.eval(`document.querySelector('#svh-play').getAttribute('aria-pressed')`), 'true');
    await page.waitFor(`${APP}.timeline.atEnd && !${APP}.transport.playing`, 6000);
    await t.key('Home');
    await t.key('Space');
    await page.waitFor(`${APP}.transport.playing`, 2000);
    await t.key('Space');
    assert.equal(await page.eval(`${APP}.transport.playing`), false);
  });
}
