/**
 * E2E: JS-Visualizer Pro. Run via `node tests/e2e/run.mjs js-visualize --shots`.
 * Drives every feature in the README inventory: presets, mode dialog (auto /
 * manual / cancel), stepping, scrubber, speed, language, editing + stale
 * badge, syntax errors, heap references, event-loop wheel, shortcuts,
 * persistence and the reset button.
 */
const app = 'JB.pg.jsVisualize.app';
const logs = `[...document.querySelectorAll('#console .jsv-log:not([data-leaving]) .jsv-log-text')].map(n => n.textContent)`;
const live = (sel) => `document.querySelectorAll('${sel} > :not([data-leaving]):not(.jsv-empty-slot)').length`;

export default async function ({ page, url, assert, shot, step }) {
  const go = async () => {
    await page.goto(url('js-visualize/index.html'), { waitFor: 'jb' });
    await page.waitFor(`window.${app}`, 5000);
  };

  await step('starts idle: 9 examples, highlighted editor, empty runtime panels', async () => {
    await page.eval(`localStorage.removeItem('jb.js-visualize:lang'); localStorage.removeItem('jb.js-visualize:preset'); localStorage.removeItem('jb.js-visualize:code'); localStorage.removeItem('jb.js-visualize:speed')`);
    await go();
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

  await step('scrubber seeks the timeline', async () => {
    await page.eval(`(() => { const r = document.querySelector('#scrub'); r.value = 2; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await page.waitFor(`${app}.session.index === 2`, 2000);
    assert.equal((await page.text('[data-step-now]')).trim().length > 0, true);
  });

  await step('automated walkthrough plays, shows the auto badge and pauses', async () => {
    await page.click('[data-speed] [data-value="4"]');
    await page.waitFor(`${app}.player.speed === 4`, 2000);
    await page.click('#visualize');
    await page.waitFor(`document.querySelector('#mode-dialog.open')`, 3000);
    await page.click('#mode-dialog [data-mode="auto"]');
    await page.waitFor(`${app}.player.playing && !document.querySelector('#auto-badge').hidden`, 3000);
    await page.waitFor(`${app}.session.index >= 2`, 4000);
    await page.click('#play-btn');
    await page.waitFor(`!${app}.player.playing && document.querySelector('#auto-badge').hidden`, 2000);
    assert.equal(await page.eval(`document.querySelector('#play-btn').getAttribute('aria-pressed')`), 'false');
  });

  await step('keyboard: arrows, Home/End, space, s (speed), numbers (examples), mod+Enter', async () => {
    await page.eval('document.activeElement.blur()');
    await page.press('Home');
    await page.waitFor(`${app}.session.index === 0`, 2000);
    await page.press('ArrowRight'); await page.press('ArrowRight');
    await page.waitFor(`${app}.session.index === 2`, 2000);
    await page.press('ArrowLeft');
    await page.waitFor(`${app}.session.index === 1`, 2000);
    await page.press('End');
    await page.waitFor(`!${app}.session.canNext`, 2000);
    await page.press(' ');
    await page.waitFor(`${app}.player.playing`, 2000);
    await page.press(' ');
    await page.waitFor(`!${app}.player.playing`, 2000);
    await page.press('s');
    await page.waitFor(`${app}.player.speed === 0.5`, 2000);
    await page.press('2');
    await page.waitFor(`document.querySelector('#preset').value === 'loops'`, 2000);
    await page.press('Enter', { meta: true });
    await page.waitFor(`document.querySelector('#mode-dialog.open')`, 3000);
    await page.press('m');
    await page.waitFor(`!document.querySelector('#mode-dialog') && ${app}.session.total > 0`, 3000);
    await page.press('End');
    await page.waitFor(`${logs}.length === 2`, 2000);
    assert.deepEqual(await page.eval(logs), ['Executing: 🔮 Charge', 'Executing: 🛡️ Defend']);
  });

  await step('heap: arrays are drawn as objects; reference chips link to them', async () => {
    await page.press('3');
    await page.press('m');
    await page.waitFor(`${app}.session.total > 0`, 3000);
    await page.press('End');
    await page.waitFor(`/Sword/.test((document.querySelector('.jsv-obj[data-kind="array"]:not([data-leaving])') || {}).textContent)`, 2000);
    assert.match(await page.text('.jsv-obj[data-kind="array"]:not([data-leaving])'), /Elixir/);
    await page.hover('.jsv-scope:not([data-leaving]) .jsv-var:not([data-leaving]) .jsv-ref');
    await page.waitFor(`document.querySelector('.jsv-obj.is-linked')`, 2000);
    await page.click('.jsv-scope:not([data-leaving]) .jsv-var:not([data-leaving]) .jsv-ref');
  });

  await step('closures example: var shares one binding, let gets one per iteration', async () => {
    await page.press('7');
    await page.press('m');
    await page.waitFor(`${app}.session.total > 0`, 3000);
    await page.press('End');
    await page.waitFor(`${logs}.length === 6`, 2000);
    assert.deepEqual(await page.eval(logs), ['var i = 3', 'var i = 3', 'var i = 3', 'let j = 0', 'let j = 1', 'let j = 2']);
  });

  await step('language: Tamil labels, narration and example names; back to English', async () => {
    await page.click('#lang [data-value="ta"]');
    await page.waitFor(`document.querySelector('#stack-h').textContent === 'அழைப்பு அடுக்கு'`, 2000);
    assert.match(await page.text('#action-desc'), /நிரல் முடிந்தது/);
    assert.match(await page.text('#preset option[value="loops"]'), /மடக்கு/);
    assert.equal(await page.eval(`document.querySelector('#main').getAttribute('lang')`), 'ta');
    await shot('tamil');
    await page.eval('document.activeElement.blur()');
    await page.press('l');
    await page.waitFor(`document.querySelector('#stack-h').textContent === 'Call stack'`, 2000);
  });

  await step('editing marks the run stale; Tab indents; reset restores the example', async () => {
    await page.click('.jsv-ed-input');
    await page.eval(`(() => { const t = document.querySelector('.jsv-ed-input'); t.setSelectionRange(0, 0); })()`);
    await page.press('Tab');
    assert.ok(await page.eval(`document.querySelector('.jsv-ed-input').value.startsWith('  //')`), 'Tab inserts two spaces');
    await page.waitFor(`!document.querySelector('#stale').hidden`, 2000);
    await page.press('Escape');
    await page.click('#reset-code');
    await page.waitFor(`document.querySelector('.jsv-ed-input').value.startsWith('// 7.') && document.querySelector('#stale').hidden`, 2000);
  });

  await step('syntax errors are reported with the line, in the editor and the console', async () => {
    await page.type('.jsv-ed-input', 'let a = 1;\nlet b = ;');
    await page.eval(`document.querySelector('.jsv-ed-input').dispatchEvent(new Event('input'))`);
    await page.eval('document.activeElement.blur()');
    await page.press('m');
    await page.waitFor(`document.querySelector('.jsv-ed-band.is-error:not([hidden])')`, 3000);
    assert.match(await page.text('#console'), /SyntaxError: Unexpected token ';' \(line 2/);
    assert.match(await page.text('#action-desc'), /SyntaxError on line 2/);
    assert.equal(await page.eval(`document.querySelector('.jsv-ed-gutter .is-error').textContent`), '2');
  });

  await step('runtime errors and infinite loops are contained', async () => {
    await page.type('.jsv-ed-input', 'function f() {\n  return missing + 1;\n}\nf();\nwhile (true) {}');
    await page.eval(`document.querySelector('.jsv-ed-input').dispatchEvent(new Event('input'))`);
    await page.eval('document.activeElement.blur()');
    await page.press('m');
    await page.press('End');
    await page.waitFor(`/Uncaught ReferenceError: missing is not defined/.test(document.querySelector('#console').textContent)`, 3000);
    await page.type('.jsv-ed-input', 'let n = 0;\nwhile (true) { n++; }');
    await page.eval(`document.querySelector('.jsv-ed-input').dispatchEvent(new Event('input'))`);
    await page.eval('document.activeElement.blur()');
    await page.press('m');
    await page.press('End');
    await page.waitFor(`/infinite loop/.test(document.querySelector('#action-desc').textContent)`, 5000);
  });

  await step('preferences persist across reloads (example, language, speed)', async () => {
    await page.press('9');
    await page.click('#lang [data-value="ta"]');
    await go();
    assert.equal(await page.eval(`document.querySelector('#preset').value`), 'errors');
    assert.equal(await page.eval(`${app}.lang`), 'ta');
    assert.equal(await page.eval(`${app}.player.speed`), 0.5);
    await page.click('#lang [data-value="en"]');
    await page.press('1');
  });
}
