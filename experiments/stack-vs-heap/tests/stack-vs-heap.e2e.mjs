/**
 * E2E: Stack vs Heap Arena. Drives every feature in the README inventory.
 *   node tests/e2e/run.mjs stack-vs-heap --shots
 */
const APP = 'JB.pg.stackVsHeap.app';
const blur = `document.activeElement && document.activeElement.blur && document.activeElement.blur()`;
const stepText = `document.querySelector('#svh-step').textContent`;
const lastToast = `(document.querySelector('.jb-toasts .jb-toast:last-child') || {}).textContent || ''`;
const idx = `${APP}.timeline.index`;

export default async function (t) {
  const { page, assert, step, shot } = t;
  const url = (q) => t.url('stack-vs-heap/index.html' + (q || ''));
  const key = async (k, mods) => { await page.eval(blur); await page.press(k, mods); };

  await step('boots on the default example with editor, presets, legend and the start step', async () => {
    await page.goto(url(), { waitFor: 'jb' });
    await page.eval(`localStorage.removeItem('jb.stack-vs-heap:code'); localStorage.removeItem('jb.stack-vs-heap:preset'); localStorage.removeItem('jb.stack-vs-heap:autoGC')`);
    await page.goto(url(), { waitFor: 'jb' });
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
    await key('Home'); assert.equal(await page.eval(idx), 0);
    await key('ArrowRight'); assert.equal(await page.eval(idx), 1);
    await key('n'); assert.equal(await page.eval(idx), 2);
    await key('p'); assert.equal(await page.eval(idx), 1);
    await key('ArrowLeft'); assert.equal(await page.eval(idx), 0);
    await key('End'); assert.equal(await page.eval(idx), 3);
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
    await key('Home');
    await key('Space');
    await page.waitFor(`${APP}.transport.playing`, 2000);
    await key('Space');
    assert.equal(await page.eval(`${APP}.transport.playing`), false);
  });

  await step('preset select loads an example, allocates heap objects and draws pointers', async () => {
    await page.eval(`(() => { const s = document.querySelector('#svh-preset'); s.value = 'references'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await page.waitFor(`document.querySelector('#svh-lesson-title').textContent === 'Array references'`, 2000);
    assert.match(await page.eval('location.search'), /preset=references/);
    await key('End');
    await page.waitFor(`document.querySelectorAll('.svh-obj').length === 1 && document.querySelectorAll('.svh-ptr').length === 2`, 3000);
    assert.equal(await page.text('.svh-obj .svh-obj-label'), 'Array(4)');
    assert.equal(await page.count('.svh-obj .svh-fields li'), 4);
    assert.match(await page.text('#svh-events'), /mutated in place/);
    await page.waitFor(`document.querySelector('#svh-stat-heap').textContent === '48 B'`, 2000);
    const d = await page.eval(`document.querySelector('.svh-ptr-line').getAttribute('d')`);
    assert.match(d, /^M[\d.]+ [\d.]+ C/);
    await shot('references');
  });

  await step('hovering a heap block shows the popover and highlights its pointers; clicking selects it', async () => {
    await page.hover('.svh-obj[data-id="1"] .svh-obj-head');
    await page.waitFor(`document.querySelector('#svh-pop').classList.contains('is-open')`, 2000);
    assert.match(await page.text('#svh-pop'), /Referenced by\s*x\s*y/);
    assert.equal(await page.count('.svh-ptr.is-hl'), 2);
    await page.hover('#svh-headline');
    await page.click('.svh-obj[data-id="1"] .svh-obj-label');
    await page.waitFor(`!document.querySelector('#svh-object-panel').hidden`, 2000);
    assert.ok(await page.exists('.svh-obj.is-selected'));
    assert.match(await page.text('#svh-object'), /0x60000000/);
    await key('Escape');
    await page.waitFor(`document.querySelector('#svh-object-panel').hidden`, 2000);
    await page.click('.svh-obj[data-id="1"] .svh-obj-label');
    await page.click('#svh-object-close');
    assert.equal(await page.eval(`document.querySelector('#svh-object-panel').hidden`), true);
  });

  await step('hovering a reference slot highlights the object it points to', async () => {
    await page.hover('.svh-slot[data-name="y"]');
    assert.ok(await page.exists('.svh-obj.is-hl[data-id="1"]'));
    assert.ok(await page.exists('.svh-slot.is-hl[data-name="x"]'), 'every slot with the same address lights up');
    await page.hover('#svh-headline');
  });

  await step('blocks can be dragged (pointer) and nudged (Shift+Arrow); L tidies the layout', async () => {
    const pos = `document.querySelector('.svh-obj[data-id="1"]').style.transform`;
    const before = await page.eval(pos);
    await page.drag('.svh-obj[data-id="1"] .svh-obj-head', 90, 70);
    await page.sleep(150);
    const after = await page.eval(pos);
    assert.notEqual(after, before);
    await page.waitFor(`${lastToast}.includes('Pinned #1')`, 2000);
    await page.eval(`document.querySelector('.svh-obj[data-id="1"]').focus()`);
    await page.press('ArrowRight', { shift: true });
    assert.notEqual(await page.eval(pos), after);
    assert.equal(await page.eval(idx), 3, 'Shift+Arrow moves the block, not the timeline');
    await key('l');
    await page.waitFor(`${lastToast}.includes('Layout tidied')`, 2000);
    assert.equal(await page.eval(pos), before);
  });

  await step('digit shortcut loads an example; auto GC shows then reclaims garbage', async () => {
    await key('6');
    await page.waitFor(`document.querySelector('#svh-preset').value === 'gc'`, 2000);
    await key('End');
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
    await key('g');
    await page.waitFor(`${lastToast}.includes('Nothing to collect')`, 2000);
    await key('ArrowLeft');
    assert.equal(await page.count('.svh-obj'), 1, 'scrubbing back is time travel');
  });

  await step('auto GC switch (click and A) controls when garbage is reclaimed, and persists', async () => {
    await page.goto(url('?preset=circular'), { waitFor: 'jb' });
    await page.click('.svh-switch .jb-switch');
    assert.equal(await page.eval(`${APP}.timeline.autoGC`), false);
    assert.equal(await page.eval(`localStorage.getItem('jb.stack-vs-heap:autoGC')`), 'false');
    await key('End');
    await page.waitFor(`document.querySelectorAll('.svh-obj.is-garbage').length === 2`, 3000);
    assert.equal(await page.count('.svh-ptr.k-dead'), 2, 'the cycle is drawn with dead pointers');
    await key('g');
    await page.waitFor(`document.querySelectorAll('.svh-obj').length === 0`, 3000);
    await key('a');
    assert.equal(await page.eval(`document.querySelector('#svh-autogc').checked`), true);
  });

  await step('call frames are pushed and popped (function example)', async () => {
    await page.goto(url('?preset=frames'), { waitFor: 'jb' });
    await key('ArrowRight');
    await page.waitFor(`document.querySelectorAll('.svh-frame').length === 2`, 2000);
    assert.ok(await page.exists('.svh-frame.is-top'));
    assert.match(await page.text('#svh-headline'), /Call `?makePoint\(x, y\)/);
    await key('ArrowRight'); await key('ArrowRight'); await key('ArrowRight');
    assert.ok(await page.exists('.svh-frame.is-top .svh-ret:not([hidden])'), 'return value chip');
    await key('ArrowRight');
    await page.waitFor(`document.querySelectorAll('.svh-frame').length === 1`, 2000);
    assert.match(await page.text('#svh-events'), /popped/);
    await shot('frames');
  });

  await step('recursion deep link stacks one frame per call', async () => {
    await page.goto(url('?preset=recursion'), { waitFor: 'jb' });
    await page.eval(`${APP}.timeline.go(4)`);
    await page.waitFor(`document.querySelectorAll('.svh-frame:not(.is-leaving)').length === 5`, 2000);
  });

  await step('editing marks the code as edited; mod+Enter re-visualizes; console output is captured', async () => {
    await page.type('#svh-editor textarea', 'let list = [1, 2];\nlet copy = list;\nconsole.log("len", list.length);\nlet n = 1;');
    assert.equal(await page.eval(`document.querySelector('#svh-dirty').hidden`), false);
    assert.equal(await page.eval(`document.querySelector('#svh-reset').hidden`), false);
    assert.ok(await page.exists('#svh-run.svh-attn'));
    await page.press('Enter', { meta: true });
    await page.waitFor(`${APP}.timeline.size === 5`, 3000);
    assert.match(await page.eval(lastToast), /Traced 5 steps/);
    await key('End');
    assert.match(await page.text('#svh-console'), /len 2/);
    assert.equal(await page.text('#svh-console-count'), '1');
    await page.waitFor(`(localStorage.getItem('jb.stack-vs-heap:code') || '').includes('console.log')`, 2000);
  });

  await step('editor: Tab indents, Enter keeps indentation, Esc then Tab leaves the editor', async () => {
    await page.type('#svh-editor textarea', 'if (true) {');
    await page.press('Enter');
    assert.match(await page.eval(`document.querySelector('#svh-editor textarea').value`), /\{\n  $/);
    await page.press('Tab');
    assert.match(await page.eval(`document.querySelector('#svh-editor textarea').value`), /\{\n    $/);
    await page.press('Escape');
    await page.press('Tab');
    assert.notEqual(await page.eval(`document.activeElement.tagName`), 'TEXTAREA');
  });

  await step('syntax errors are shown with the line, a toast and an error band', async () => {
    await page.type('#svh-editor textarea', 'let a = 1;\nlet b = ;');
    await page.click('#svh-run');
    await page.waitFor(`document.querySelector('#svh-headline').classList.contains('tone-error')`, 2000);
    assert.match(await page.text('#svh-headline'), /SyntaxError/);
    assert.ok(await page.exists('.svh-band.is-error'));
    assert.equal(await page.eval(`document.querySelector('.svh-gutter-in .err').textContent`), '2');
    assert.match(await page.eval(lastToast), /SyntaxError on line 2/);
    assert.equal((await page.eval(stepText)).trim(), 'Step 0 / 0');
  });

  await step('runtime errors keep the steps before the throw', async () => {
    await page.type('#svh-editor textarea', 'let a = null;\nlet b = a.x;');
    await page.click('#svh-run');
    await page.waitFor(`${lastToast}.includes('TypeError on line 2')`, 2000);
    await key('End');
    assert.match(await page.text('#svh-headline'), /TypeError/);
    assert.equal(await page.text('#svh-kind'), 'error');
  });

  await step('R restores the example code; E focuses the editor', async () => {
    await key('r');
    await page.waitFor(`document.querySelector('#svh-dirty').hidden`, 2000);
    assert.match(await page.eval(`document.querySelector('#svh-editor textarea').value`), /factorial/);
    await key('e');
    assert.equal(await page.eval(`document.activeElement.classList.contains('svh-ta')`), true);
  });

  await step('shortcuts sheet lists this playground\'s keys', async () => {
    await key('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, 2000);
    const sheet = await page.text('.jb-dialog');
    ['Visualize memory', 'Next step', 'Run garbage collector', 'Toggle auto GC', 'Tidy heap layout', 'Load example 1–9'].forEach((l) => assert.ok(sheet.includes(l), l));
    await page.press('Escape');
  });

  await step('pointers re-route on theme change and take their colour from tokens', async () => {
    await page.goto(url('?preset=sharing'), { waitFor: 'jb' });
    await key('End');
    await page.waitFor(`document.querySelectorAll('.svh-ptr:not(.is-leaving)').length === 3 && !document.querySelector('.svh-ptr.is-drawing')`, 6000);
    await page.sleep(400);
    const colour = `getComputedStyle(document.querySelector('.svh-ptr.k-stack .svh-ptr-line')).stroke`;
    const before = await page.eval(colour);
    await page.click('[data-theme-toggle]');
    await page.waitFor(`document.documentElement.classList.contains('dark') && ${colour} !== ${JSON.stringify(before)}`, 6000);
    await page.waitFor(`document.querySelectorAll('.svh-ptr:not(.is-leaving)').length === 3`, 3000);
    await shot('sharing-theme');
    await page.click('[data-theme-toggle]');
  });

  await step('reduced motion: everything still works instantly', async () => {
    await page.viewport({ width: 1440, height: 900, reducedMotion: true });
    await page.goto(url('?preset=gc'), { waitFor: 'jb' });
    await key('End');
    assert.equal(await page.count('.svh-obj.is-garbage'), 1);
    await key('g');
    assert.equal(await page.count('.svh-obj'), 0);
    await page.viewport({ width: 1440, height: 900, reducedMotion: false });
  });
}
