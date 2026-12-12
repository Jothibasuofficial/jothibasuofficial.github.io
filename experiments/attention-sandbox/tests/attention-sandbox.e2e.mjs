/**
 * E2E: Transformer Attention Map. Drives every feature in the README inventory.
 *   node tests/e2e/run.mjs attention-sandbox --shots
 */
const APP = 'JB.pg.attentionSandbox.app';
const state = (k) => `${APP}.model.state.${k}`;
const blur = `document.activeElement && document.activeElement.blur && document.activeElement.blur()`;
const logHas = (s) => `[...document.querySelectorAll('#as-log .msg')].some(m => m.textContent.includes(${JSON.stringify(s)}))`;
const toastHas = (s) => `[...document.querySelectorAll('.jb-toast')].some(t => t.textContent.includes(${JSON.stringify(s)}))`;

export default async function ({ page, url, assert, shot, step }) {
  const fresh = async (opts) => {
    await page.eval(`localStorage.removeItem('jb.attention-sandbox:state'); localStorage.removeItem('jb.attention-sandbox:speed')`);
    await page.goto(url('attention-sandbox/index.html'), { waitFor: 'jb' });
    await page.waitFor(`!document.querySelector('.is-pending') && document.querySelector('#as-progress').getAttribute('aria-valuenow') === '100'`, 5000);
    if (opts && opts.blur) await page.eval(blur);
  };

  await step('boots with the default sentence and plays the staged pipeline (tokens → map → arcs → matrix)', async () => {
    await fresh();
    assert.equal(await page.eval(`document.querySelector('#as-input').value`), 'The heavy keys opened the dark lock');
    assert.equal(await page.count('#as-tokens .as-token'), 7);
    assert.equal(await page.count('.as-arcs path'), 49);
    assert.equal(await page.count('#as-heat .as-cell'), 49);
    assert.ok(await page.eval(logHas('Streaming sentence vectors')));
    assert.ok(await page.eval(logHas('Matrix stabilised')));
    assert.equal((await page.text('#as-status')).trim(), 'Attention kernel live');
    assert.equal(await page.eval(`document.querySelector('#as-analogy-title').textContent.trim()`), 'Grammar rules analogy');
    assert.match(await page.text('#as-intro'), /cocktail party/);
    assert.equal(await page.eval(`getComputedStyle(document.querySelector('.as-cell')).getPropertyValue('--w').trim() !== ''`), true);
  });

  await step('tokens pop in live while typing; counters update', async () => {
    await page.type('#as-input', 'The cat sat');
    await page.waitFor(`document.querySelectorAll('#as-tokens .as-token').length === 3`, 2000);
    await page.type(null, ' down quietly');
    await page.waitFor(`document.querySelectorAll('#as-tokens .as-token').length === 5`, 2000);
    assert.equal((await page.text('#as-chars')).trim(), '24/160');
    assert.equal((await page.text('#as-count')).trim(), '5 tokens');
    assert.equal(await page.count('.as-arcs path'), 25);
  });

  await step('Enter runs the pipeline: progress, log lines and a success toast', async () => {
    await page.press('Enter');
    await page.waitFor(`document.querySelector('#as-status').textContent.includes('Computing')`, 1500);
    await page.waitFor(toastHas('Attention computed for 5 tokens'), 4000);
    await page.waitFor(`document.querySelector('#as-progress').getAttribute('aria-valuenow') === '100'`, 3000);
    assert.ok(await page.eval(logHas('Tokenizer (Words) produced 5 tokens')));
  });

  await step('empty input: Run shakes the field, warns in the log and shows an error toast', async () => {
    await page.type('#as-input', '');
    await page.eval(`document.querySelector('#as-input').dispatchEvent(new Event('input'))`);
    await page.click('#as-run');
    await page.waitFor(toastHas('Type a sentence first'), 2000);
    assert.ok(await page.eval(logHas('Nothing to tokenize')));
    assert.ok(await page.exists('#as-tokens .as-tokens-empty'));
    assert.equal(await page.count('.as-arcs path'), 0);
  });

  await step('preset chips load a sentence, mark the chip active and toast the tip', async () => {
    await page.click('[data-preset="cat"]');
    await page.waitFor(`document.querySelector('#as-input').value === 'The cat sat on the mat because it was tired'`, 2000);
    await page.waitFor(`document.querySelectorAll('#as-tokens .as-token').length === 10`, 2000);
    assert.equal(await page.eval(`document.querySelector('[data-preset="cat"]').getAttribute('aria-pressed')`), 'true');
    await page.waitFor(toastHas('Pronoun'), 2000);
    await page.waitFor(`!document.querySelector('.is-pending')`, 4000);
  });

  await step('head picker: click, analogy swaps, log re-indexes, number keys 1–5 switch heads', async () => {
    await page.click('[data-head="semantic"]');
    assert.equal(await page.eval(state('head')), 'semantic');
    assert.equal(await page.eval(`document.querySelector('[data-head="semantic"]').getAttribute('aria-checked')`), 'true');
    assert.equal(await page.eval(`document.querySelector('#as-analogy-title').textContent.trim()`), 'Concept matching analogy');
    assert.match(await page.text('#as-how'), /2\.4/);
    assert.equal((await page.text('#as-heat-head')).trim(), 'Conceptual logic');
    assert.ok(await page.eval(logHas('Lens view re-indexed: [SEMANTIC]')));
    await page.eval(blur);
    for (const [k, id] of [['4', 'random'], ['5', 'mean'], ['3', 'positional'], ['1', 'syntactic'], ['2', 'semantic']]) {
      await page.press(k);
      assert.equal(await page.eval(state('head')), id, 'key ' + k);
    }
    await page.waitFor(toastHas('Head 2'), 2000);
  });

  await step('hovering a token highlights its arcs, matrix row/column, chips and inspector ("it" → "cat")', async () => {
    await page.hover('#as-tokens .as-token[data-i="7"]');
    await page.waitFor(`${APP}.current() === 7`, 2000);
    assert.equal(await page.count('.as-arcs path.is-out'), 10);
    assert.equal(await page.count('.as-arcs path.is-in'), 9);
    assert.equal(await page.count('#as-heat .as-cell.in-row'), 10);
    assert.equal(await page.count('#as-heat .as-cell.in-col'), 10);
    assert.ok(await page.exists('.as-flow-svg.has-focus .as-node.is-focus[data-i="7"]'));
    assert.equal(await page.count('#as-inspector .as-top li'), 5);
    assert.equal(await page.eval(`document.querySelector('#as-inspector .as-top li .as-top-t').firstChild.textContent`), 'cat');
    assert.match(await page.text('#as-inspector [data-sum]'), /Σ = 1\.000/);
    assert.notEqual(await page.eval(`document.querySelector('.as-token[data-i="1"]').style.getPropertyValue('--w')`), '');
    await shot('focus');
    await page.mouse('mouseMoved', 5, 5);
    await page.waitFor(`${APP}.current() === -1`, 2000);
  });

  await step('heatmap cell hover shows a readout; clicking a row pins the focus', async () => {
    await page.hover('#as-heat .as-cell[data-i="7"][data-j="1"]');
    await page.waitFor(`document.querySelector('.as-heat-readout').textContent.includes('it → cat')`, 2000);
    assert.ok(await page.exists('#as-heat .as-cell.is-cell[data-i="7"][data-j="1"]'));
    await page.click('#as-heat .as-cell[data-i="2"][data-j="2"]');
    assert.equal(await page.eval(`${APP}.focus.pinned`), 2);
    await page.mouse('mouseMoved', 5, 5);
    await page.waitFor(`${APP}.current() === 2`, 2000);
    assert.equal(await page.eval(`document.querySelector('.as-token[data-i="2"]').getAttribute('aria-pressed')`), 'true');
  });

  await step('arrow keys step the pinned token; Escape clears it', async () => {
    await page.eval(blur);
    await page.press('ArrowRight');
    assert.equal(await page.eval(`${APP}.current()`), 3);
    await page.press('ArrowLeft');
    await page.press('ArrowLeft');
    assert.equal(await page.eval(`${APP}.current()`), 1);
    await page.press('Escape');
    assert.equal(await page.eval(`${APP}.current()`), -1);
    assert.ok(await page.exists('#as-inspector .as-focus-empty'));
  });

  await step('embedding map: hovering a canvas node focuses that token; theme change re-reads canvas colours', async () => {
    await page.eval(`document.querySelector('#as-map').scrollIntoView({ block: 'center', behavior: 'instant' })`);
    await page.sleep(200);
    const pt = await page.eval(`(() => { const m = ${APP}.views.map; m.opts.drift = false; m.dirty = true; return null; })()`);
    await page.sleep(400);
    const xy = await page.eval(`(() => { const m = ${APP}.views.map; const r = m.canvas.getBoundingClientRect(); const n = m.nodes[1]; return { x: r.left + n.px, y: r.top + n.py }; })()`);
    await page.mouse('mouseMoved', xy.x, xy.y);
    await page.waitFor(`${APP}.current() === 1`, 2000);
    await page.mouse('mouseMoved', 5, 5);
    assert.ok(await page.eval(`${APP}.views.map.edges.length > 0`));
    const before = await page.eval(`${APP}.views.map.colors.accent`);
    await page.click('[data-theme-toggle]');
    await page.sleep(150);
    assert.notEqual(await page.eval(`${APP}.views.map.colors.accent`), before);
    await page.click('[data-theme-toggle]');
    await page.eval(`${APP}.views.map.opts.drift = true`);
    void pt;
  });

  await step('temperature slider and -/= keys sharpen or flatten attention live', async () => {
    const H = `${APP}.model.meanEntropy()`;
    const h1 = await page.eval(H);
    await page.eval(`(() => { const r = document.querySelector('#as-temp'); r.value = '0.3'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.equal(await page.eval(state('temperature')), 0.3);
    assert.equal((await page.text('#as-temp-out')).trim(), '0.30');
    assert.ok(await page.eval(H) < h1, 'lower temperature must lower entropy');
    assert.match(await page.eval(`document.querySelector('#as-temp').style.getPropertyValue('--fill')`), /%$/);
    await page.eval(blur);
    await page.press('=');
    assert.equal(await page.eval(state('temperature')), 0.55);
    await page.press('-');
    await page.press('-');
    assert.equal(await page.eval(state('temperature')), 0.1);
    await page.waitFor(logHas('Temperature T = 0.10'), 2000);
  });

  await step('causal mask switch hides the future (hatched cells) and M toggles it', async () => {
    await page.click('#as-causal');
    assert.equal(await page.eval(state('causal')), true);
    assert.equal(await page.count('#as-heat .as-cell.is-masked'), 45);
    assert.ok(await page.eval(`${APP}.model.result.weights.every((row, i) => row.every((w, j) => j <= i || w === 0))`));
    assert.ok(await page.eval(logHas('Causal mask on')));
    await page.eval(blur);
    await page.press('m');
    assert.equal(await page.eval(state('causal')), false);
    assert.equal(await page.count('#as-heat .as-cell.is-masked'), 0);
  });

  await step('tokenizer segmented control (Words / Punct / Subword) and T to cycle', async () => {
    await page.click('[data-preset="subword"]');
    await page.waitFor(`!document.querySelector('.is-pending')`, 4000);
    assert.equal(await page.count('#as-tokens .as-token'), 5);
    await page.click('[data-tokenizer="subword"]');
    assert.equal(await page.eval(state('tokenizer')), 'subword');
    assert.ok(await page.eval(`[...document.querySelectorAll('#as-tokens .as-token')].some(c => c.textContent.includes('##believ'))`));
    assert.ok(await page.exists('#as-tokens .as-token.is-piece'));
    assert.match(await page.text('#as-tokenizer-hint'), /WordPiece/);
    assert.ok(await page.eval(`parseFloat(document.querySelector('#as-tokenizer .jb-seg-thumb').style.width) > 0`));
    await page.eval(blur);
    await page.press('t');
    assert.equal(await page.eval(state('tokenizer')), 'word');
    await page.press('t');
    assert.equal(await page.eval(state('tokenizer')), 'punct');
    assert.equal(await page.count('#as-tokens .as-token'), 7);
  });

  await step('copy CSV (button and C key) exports the matrix and toasts', async () => {
    await page.click('#as-copy');
    await page.waitFor(`(${APP}.lastCopy || '').startsWith('query \\\\ key,')`, 3000);
    assert.equal(await page.eval(`${APP}.lastCopy.split('\\n').length`), 8);
    await page.waitFor(`${toastHas('matrix as CSV')} || ${toastHas('Clipboard blocked')}`, 2000);
    await page.eval(`${APP}.lastCopy = null`);
    await page.eval(blur);
    await page.press('c');
    await page.waitFor(`!!${APP}.lastCopy`, 3000);
  });

  await step('Next preset button and P key cycle presets', async () => {
    await page.click('#as-next-preset');
    await page.waitFor(`document.querySelector('#as-input').value === 'The heavy keys opened the dark lock'`, 2000);
    await page.waitFor(`!document.querySelector('.is-pending')`, 4000);
    await page.eval(blur);
    await page.press('p');
    await page.waitFor(`document.querySelector('#as-input').value.startsWith('The cat sat')`, 2000);
    await page.waitFor(`!document.querySelector('.is-pending')`, 4000);
  });

  await step('speed slider persists; "/" focuses the input; R re-runs', async () => {
    await page.eval(`(() => { const r = document.querySelector('#as-speed'); r.value = '2'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.equal((await page.text('#as-speed-out')).trim(), '2.0×');
    assert.equal(await page.eval(`localStorage.getItem('jb.attention-sandbox:speed')`), '2');
    await page.eval(blur);
    await page.press('/');
    assert.equal(await page.eval(`document.activeElement.id`), 'as-input');
    await page.press('Escape');
    assert.notEqual(await page.eval(`document.activeElement.id`), 'as-input');
    await page.eval(`${APP}.log.clear()`);
    await page.press('r');
    await page.waitFor(logHas('Streaming sentence vectors'), 2000);
    await page.waitFor(logHas('Matrix stabilised'), 3000);
  });

  await step('settings persist across reload; Reset (button and 0 key) restores defaults', async () => {
    await page.eval(blur);
    await page.press('4');
    await page.goto(url('attention-sandbox/index.html'), { waitFor: 'jb' });
    await page.waitFor(`!document.querySelector('.is-pending')`, 5000);
    assert.equal(await page.eval(state('head')), 'random');
    assert.equal(await page.eval(state('tokenizer')), 'punct');
    assert.equal((await page.text('#as-speed-out')).trim(), '2.0×');
    await page.click('#as-reset');
    assert.equal(await page.eval(`JSON.stringify(${APP}.model.state)`), JSON.stringify({ text: 'The heavy keys opened the dark lock', tokenizer: 'word', head: 'syntactic', temperature: 1, causal: false }));
    assert.equal((await page.text('#as-speed-out')).trim(), '1.0×');
    await page.waitFor(toastHas('Reset to defaults'), 2000);
    await page.eval(blur);
    await page.press('2');
    await page.press('0');
    assert.equal(await page.eval(state('head')), 'syntactic');
  });

  await step('log: lines are tagged, capped at 40, and the clear button empties it', async () => {
    assert.ok(await page.exists('#as-log .tag'));
    await page.eval(`for (let i = 0; i < 60; i++) ${APP}.log.add('INFO', 'spam ' + i)`);
    assert.equal(await page.count('#as-log > div'), 40);
    await page.click('#as-log-clear');
    assert.equal(await page.count('#as-log > div'), 0);
  });

  await step('shortcuts sheet lists the playground keys', async () => {
    await page.eval(blur);
    await page.press('?', { shift: true });
    await page.waitFor(`document.querySelector('.jb-dialog[aria-label="Keyboard shortcuts"]')`, 2000);
    const labels = await page.eval(`[...document.querySelectorAll('.jb-keys div span:first-child')].map(s => s.textContent)`);
    ['Run the pipeline', 'Toggle causal mask', 'Cycle tokenizer', 'Copy matrix as CSV', 'Head: All heads', 'Inspect next token'].forEach((l) => assert.ok(labels.includes(l), l));
    await shot('shortcuts');
    await page.press('Escape');
    await page.waitFor(`!document.querySelector('.jb-dialog')`, 2000);
  });

  await step('reduced motion: renders fully with drift paused and no errors', async () => {
    await page.viewport({ width: 1280, height: 800, reducedMotion: true });
    await fresh();
    assert.equal(await page.eval(`matchMedia('(prefers-reduced-motion: reduce)').matches`), true);
    assert.equal(await page.count('#as-tokens .as-token'), 7);
    const p1 = await page.eval(`${APP}.views.map.nodes.map(n => n.px).join()`);
    await page.sleep(300);
    assert.equal(await page.eval(`${APP}.views.map.nodes.map(n => n.px).join()`), p1, 'nodes must not drift');
    assert.deepEqual(page.errors, []);
    await page.viewport({ width: 1440, height: 900 });
    await fresh();
  });
}
